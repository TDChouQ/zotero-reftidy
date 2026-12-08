/* RefTidy abbreviation core: journal-table lookup + ISO 4 (LTWA) generator + decision rules.
   Pure logic, no Zotero dependency (also runs under Node for testing). */
var RTAbbrev = (function () {
  const TAG = 'reftidy:abbr-auto';
  const ENTITIES = { amp: '&', lt: '<', gt: '>', '#39': "'", quot: '"' };
  const STOPWORDS = new Set([
    'the', 'of', 'and', '&', 'for', 'in', 'on', 'at', 'to', 'by', 'with', 'from', 'an', 'a',
    'und', 'für', 'der', 'die', 'das', 'des', 'de', 'du', 'la', 'le', 'les', 'et', 'di', 'del', 'y',
  ]);
  const SECTION_HEADS = new Set(['section', 'part', 'series']);
  // Combining prefixes for compound words that the LTWA does not list (Bioorganic, Nanostructures, Sonochemistry):
  // ISO 4 practice keeps the prefix and abbreviates the rest -> Bioorg., Nanostruct., Sonochem.
  const PREFIXES = [
    'electro', 'magneto', 'immuno', 'mechano', 'thermo', 'micro', 'macro', 'photo', 'hydro', 'petro', 'astro',
    'neuro', 'multi', 'piezo', 'ferro', 'chemo', 'radio', 'tribo', 'nano', 'sono', 'agro', 'meta', 'poly',
    'cryo', 'aero', 'opto', 'cyto', 'bio', 'geo', 'eco',
  ];

  let fullMap = new Map();
  let revMap = new Map();
  let overrideMap = new Map();
  let exactMap = new Map();
  let stemMap = new Map();
  let phraseMap = new Map();   // first word -> [{ words, stem, abbr }], longest first

  function fold(s) {
    return s.normalize('NFD').replace(/\p{M}/gu, '');
  }

  function clean(s) {
    if (s == null) return '';
    return String(s)
      .replace(/<[^>]*>/g, '')
      .replace(/&(amp|lt|gt|#39|quot);/gi, (_, e) => ENTITIES[e.toLowerCase()])
      .normalize('NFKC')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function norm(s) {
    let t = clean(s).toLowerCase();
    t = t.replace(/&/g, ' and ');
    t = t.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (t.startsWith('the ')) t = t.slice(4);
    return t;
  }

  function dotless(s) {
    return norm(s);
  }

  function init({ journals, ltwa, overrides } = {}) {
    fullMap = new Map();
    revMap = new Map();
    overrideMap = new Map();
    exactMap = new Map();
    stemMap = new Map();
    phraseMap = new Map();

    if (journals && Array.isArray(journals.entries)) {
      for (const [full, abbr] of journals.entries) {
        if (!full || !abbr) continue;
        const fk = norm(full);
        if (fk && !fullMap.has(fk)) fullMap.set(fk, abbr);
        const rk = dotless(abbr);
        if (rk && !revMap.has(rk)) revMap.set(rk, abbr);
      }
    }
    if (overrides && overrides.words) {
      for (const [k, v] of Object.entries(overrides.words)) {
        overrideMap.set(k.toLowerCase(), v);
      }
    }
    if (ltwa) {
      if (ltwa.exact) {
        for (const [k, v] of Object.entries(ltwa.exact)) exactMap.set(k, v);
      }
      if (ltwa.stems) {
        for (const [k, v] of Object.entries(ltwa.stems)) stemMap.set(k, v);
      }
      if (ltwa.phrases) {
        for (const [k, v] of Object.entries(ltwa.phrases)) {
          const stem = k.endsWith('-');
          const words = fold(stem ? k.slice(0, -1) : k).split(' ');
          if (words.length < 2 || words.some(w => !w)) continue;
          if (!phraseMap.has(words[0])) phraseMap.set(words[0], []);
          phraseMap.get(words[0]).push({ words, stem, abbr: v });
        }
        for (const list of phraseMap.values()) list.sort((a, b) => b.words.length - a.words.length);
      }
    }
  }

  function lookup(fullTitle) {
    const k = norm(fullTitle);
    return k ? (fullMap.get(k) || null) : null;
  }

  function capFirst(s) {
    return s ? s[0].toUpperCase() + s.slice(1) : s;
  }

  function singulars(w) {
    const out = [];
    if (w.length > 4 && w.endsWith('ies')) out.push(w.slice(0, -3) + 'y');
    if (w.length > 3 && w.endsWith('es')) out.push(w.slice(0, -2));
    if (w.length > 2 && w.endsWith('s') && !w.endsWith('ss')) out.push(w.slice(0, -1));
    return out;
  }

  function finishLtwa(word, w, val) {
    if (val == null) return word;
    // ISO 4: do not abbreviate when it would save fewer than two letters
    if (val.replace(/\.$/, '').length >= w.length - 1) return word;
    return capFirst(val);
  }

  function abbrevSimpleWord(word) {
    if (!word) return word;
    // Keep as-is: single letter, all-caps acronym (>=2), words with digits, or internal capital (e.g. ChemSusChem, WIREs, eScience)
    if (word.length === 1) return word;
    if (/^\p{Lu}{2,}$/u.test(word)) return word;
    if (/\d/.test(word)) return word;
    if (/\p{Lu}/u.test(word.slice(1))) return word;

    const w = word.toLowerCase();
    if (overrideMap.has(w)) {
      const v = overrideMap.get(w);
      return v == null ? word : capFirst(v);
    }
    const hit = ltwaLookup(w);
    if (hit) return finishLtwa(word, w, hit.val);

    // Compound word missing from the LTWA: prefix + abbreviated remainder
    for (const p of PREFIXES) {
      if (!w.startsWith(p) || w.length - p.length < 4) continue;
      const rest = ltwaLookup(w.slice(p.length));
      if (!rest || rest.val == null) continue;
      return finishLtwa(word, w, p + rest.val.toLowerCase());
    }
    return word;
  }

  /* LTWA entry for a lower-case word: exact form, then singular, then longest stem. val null = "n.a." */
  function ltwaLookup(w) {
    if (exactMap.has(w)) return { val: exactMap.get(w) };
    for (const s of singulars(w)) {
      if (exactMap.has(s)) return { val: exactMap.get(s) };
    }
    for (let len = w.length; len >= 3; len--) {
      const sub = w.slice(0, len);
      if (stemMap.has(sub)) return { val: stemMap.get(sub) };
    }
    return null;
  }

  /* Multi-word LTWA phrase starting at tokens[i] ("New Zealand", "South African"), or null */
  function matchPhrase(tokens, i) {
    const list = phraseMap.get(fold(tokens[i].word.toLowerCase()));
    if (!list) return null;
    for (const ph of list) {
      const n = ph.words.length;
      if (i + n > tokens.length) continue;
      let ok = true;
      for (let j = 0; j < n && ok; j++) {
        const t = fold(tokens[i + j].word.toLowerCase());
        const last = j === n - 1;
        ok = (last && ph.stem) ? t.startsWith(ph.words[j]) : t === ph.words[j];
        if (ok && !last && tokens[i + j].sepAfter) ok = false;   // a phrase does not span a separator
      }
      if (ok) return ph;
    }
    return null;
  }

  function abbrevWord(word) {
    if (word.includes('-')) {
      return word.split('-').map(p => (p ? abbrevSimpleWord(p) : '')).join('-');
    }
    return abbrevSimpleWord(word);
  }

  function generate(fullTitle) {
    let text = clean(fullTitle);
    if (!text) return null;

    // Require at least one letter, and reject CJK or any other non-Latin script
    const letters = text.match(/\p{L}/gu);
    if (!letters || letters.some(ch => !/\p{Script=Latin}/u.test(ch))) return null;

    // All-uppercase multi-word titles -> Title Case first
    const allUpper = text === text.toUpperCase() && text !== text.toLowerCase();
    if (allUpper) {
      const multiLetterWords = text.match(/\p{L}{2,}/gu) || [];
      if (multiLetterWords.length >= 2) {
        text = text.replace(/\p{L}+/gu, w => w[0].toUpperCase() + w.slice(1).toLowerCase());
      }
    }

    // Ensure embedded colons/commas/semicolons separate tokens cleanly, then tokenize on whitespace
    const rawTokens = text.replace(/([,:;])(?=\S)/g, '$1 ').split(/\s+/).filter(Boolean);
    const tokens = [];
    for (const raw of rawTokens) {
      if (/^[-–—:,;.]+$/.test(raw)) {
        if (tokens.length) tokens[tokens.length - 1].sepAfter = true;
        continue;
      }
      const sepAfter = /[-–—:,;.]+$/.test(raw);
      const word = raw.replace(/^[-–—:,;.]+|[-–—:,;.]+$/g, '');   // "Sinica-" -> "Sinica" (+ separator)
      if (!word) {
        if (tokens.length) tokens[tokens.length - 1].sepAfter = true;
        continue;
      }
      tokens.push({ word, sepAfter });
    }

    if (tokens.length <= 1) return tokens.length === 1 ? tokens[0].word : null;

    // Filter stopwords while preserving section letters (B-Z always; A when terminal, followed by sep, or after Section/Part/Series).
    // LTWA phrases ("New Zealand" -> "N. Z.") are matched first and kept as one unit.
    const kept = [];   // { word, fixed }
    for (let i = 0; i < tokens.length; i++) {
      const ph = matchPhrase(tokens, i);
      if (ph) {
        const n = ph.words.length;
        const orig = tokens.slice(i, i + n).map(t => t.word).join(' ');
        kept.push({ word: ph.abbr == null ? orig : ph.abbr, orig, fixed: true });
        i += n - 1;
        continue;
      }
      const { word, sepAfter } = tokens[i];
      if (/^[B-Z]$/.test(word)) {
        kept.push({ word });
        continue;
      }
      if (word === 'A') {
        const isLast = i === tokens.length - 1;
        const prev = kept.length ? kept[kept.length - 1].word.toLowerCase() : '';
        if (isLast || sepAfter || SECTION_HEADS.has(prev)) kept.push({ word });
        continue;
      }
      if (STOPWORDS.has(word.toLowerCase())) continue;
      kept.push({ word });
    }

    if (kept.length === 0) return null;
    if (kept.length === 1) return kept[0].fixed ? kept[0].orig : kept[0].word;

    return kept.map(k => (k.fixed ? k.word : abbrevWord(k.word))).join(' ');
  }

  function decide({ itemType, publicationTitle, journalAbbreviation } = {}) {
    if (itemType !== 'journalArticle') {
      return { action: 'skip', value: null, source: null, reason: 'not-journal' };
    }
    const full = clean(publicationTitle);
    const cur = clean(journalAbbreviation);

    // No full title: try reverse map only when current abbreviation has no dots
    if (!full) {
      if (cur && !cur.includes('.')) {
        const rev = revMap.get(dotless(cur)) || null;
        if (rev) {
          if (rev === cur) return { action: 'skip', value: null, source: null, reason: 'already-ok' };
          return { action: 'set', value: rev, source: 'table', reason: 'reverse-table' };
        }
      }
      return { action: 'skip', value: null, source: null, reason: 'no-title' };
    }

    let target = lookup(full);
    let source = target ? 'table' : null;
    if (!target) {
      target = generate(full);
      if (target) source = 'ltwa';
    }
    if (!target) {
      return { action: 'skip', value: null, source: null, reason: 'cannot-generate' };
    }

    if (!cur || norm(cur) === norm(full)) {
      if (cur === target) return { action: 'skip', value: null, source: null, reason: 'already-ok' };
      return { action: 'set', value: target, source, reason: cur ? 'was-full' : 'empty' };
    }

    if (cur.includes('.')) {
      return { action: 'skip', value: null, source: null, reason: 'user-dotted' };
    }

    if (dotless(cur) === dotless(target)) {
      if (cur === target) return { action: 'skip', value: null, source: null, reason: 'already-ok' };
      return { action: 'set', value: target, source, reason: 'add-dots' };
    }

    if (source === 'table') {
      if (cur === target) return { action: 'skip', value: null, source: null, reason: 'already-ok' };
      return { action: 'set', value: target, source: 'table', reason: 'table-override' };
    }

    return { action: 'skip', value: null, source: null, reason: 'unconfirmed' };
  }

  return { TAG, init, norm, dotless, lookup, generate, decide };
})();
if (typeof module !== 'undefined') module.exports = RTAbbrev;
