/* Build addon/data/journals.json:
     1. data/curated.json          author-curated entries, always win
     2. JabRef abbreviation lists  (CC0, github.com/JabRef/abbrv.jabref.org), chemistry / materials / energy /
                                   environment titles only, converted to the ISO 4 form our generator produces
     3. data/decisions.csv         the author's verdicts on JabRef entries that disagree with the generator
   ISSNs come from the Crossref title list (https://ftp.crossref.org/titlelist/titleFile.csv).

   Usage: node scripts/build_journals.js <jabref-dir> <crossref-titleFile.csv> [conflicts-out.csv]
   Writes addon/data/journals.json and, if given, a CSV of the open conflicts to review. */
const fs = require('fs');
const path = require('path');
const RTAbbrev = require('../addon/abbrev.js');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'addon', 'data');
const [jabrefDir, crossrefCsv, conflictsOut] = process.argv.slice(2);
if (!jabrefDir || !crossrefCsv) {
  console.error('Usage: node scripts/build_journals.js <jabref-dir> <crossref-titleFile.csv> [conflicts-out.csv]');
  process.exit(1);
}

// pure ISO 4 generator: no table, so we can compare JabRef against it
const LTWA = JSON.parse(fs.readFileSync(path.join(DATA, 'ltwa.json'), 'utf8'));
RTAbbrev.init({
  journals: { entries: [] },
  ltwa: LTWA,
  overrides: JSON.parse(fs.readFileSync(path.join(DATA, 'overrides.json'), 'utf8')),
});
const norm = RTAbbrev.norm;

/* ---------- CSV helpers ---------- */
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}
const csvCell = s => (/[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s);

/* ---------- 1. curated ---------- */
const curated = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'curated.json'), 'utf8')).entries;
const out = new Map();                                // norm(full) -> { full, abbr, src }
for (const [full, abbr] of curated) out.set(norm(full), { full, abbr, src: 'curated' });

/* ---------- 2. decisions ---------- */
const decisions = new Map();                          // norm(full) -> 'g' | 'j' | custom abbreviation | 'skip'
const decPath = path.join(ROOT, 'data', 'decisions.csv');
if (fs.existsSync(decPath)) {
  const rows = parseCsv(fs.readFileSync(decPath, 'utf8').replace(/^﻿/, ''));
  const head = rows.shift().map(h => h.trim());
  const iFull = head.indexOf('full'), iDec = head.indexOf('decision');
  for (const r of rows) {
    const d = (r[iDec] || '').trim();
    if (r[iFull] && d) decisions.set(norm(r[iFull]), d);
  }
}

/* ---------- 3. JabRef ---------- */
const FILES = ['acs', 'ubc', 'general', 'geology_physics', 'mechanical'];
const KEEP = /chem|material|energ|environ|catal|electro|batter|power|fuel|sustain|green|nano|polym|metal|alloy|mineral|crystal|surface|hazard|waste|water|clean|recycl|resour|separat|membran|interface|ceramic|corros|carbon|inorg|organ|molecul|spectro|hydrogen|solar|thermo|thermal|colloid|adsorp|solid state|ionic|physical|mining|geochem|hydrometall|combust|pollut|ecotox|toxic|sorption|photo/i;
const DROP = /medic|clinic|pharm|nurs|surg|cancer|oncol|neuro|psych|veterin|dental|dentist|cardio|hepat|immun|patho|genet|genom|cell biol|physiol|pediatr|obstet|radiol|ortho|ophthal|derma|urol|nephro|gastro|respir|anesth|plant|agric|food|nutri|economic|business|manag|law|educat|social|politic|history|linguist|music|art\b|religio|philosoph/i;

const jab = new Map();                                // norm(full) -> { full, abbr }
for (const f of FILES) {
  const file = path.join(jabrefDir, `journal_abbreviations_${f}.csv`);
  if (!fs.existsSync(file)) continue;
  for (const r of parseCsv(fs.readFileSync(file, 'utf8'))) {
    const [full, abbr] = r;
    if (!full || !abbr || !/[A-Za-z]/.test(full)) continue;
    if (/[([]/.test(full)) continue;                  // CASSI place qualifiers "(Washington, DC, ...)", "[translation of ...]"
    const k = norm(full);
    if (!k || jab.has(k)) continue;                   // first list wins: ACS > UBC > general > ...
    jab.set(k, { full: full.trim(), abbr: abbr.trim(), list: f });
  }
}

/* word-level comparison of a JabRef abbreviation with the generated ISO 4 form */
const words = s => s.replace(/[,:;()]/g, ' ').replace(/\s+-\s+/g, ' ').split(/\s+/).filter(Boolean);
const bare = w => w.replace(/\.$/, '').toLowerCase();
function classify(full, ref, gen) {
  const dl = s => s.replace(/[.,:;()\-–]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (dl(ref) === dl(gen)) return { kind: 'same' };
  const rw = words(ref), gw = words(gen);
  if (rw.length !== gw.length) return { kind: 'conflict', why: '词数不同' };
  const why = [];
  for (let i = 0; i < rw.length; i++) {
    const r = rw[i], g = gw[i];
    if (r === g || bare(r) === bare(g)) continue;
    const rDot = r.endsWith('.'), gDot = g.endsWith('.');
    if (!rDot && gDot && r.toLowerCase().startsWith(bare(g))) continue;          // JabRef keeps the word (older LTWA): use ISO 4
    if (rDot && gDot && bare(r)[0] === bare(g)[0]) continue;                     // different LTWA edition of the same word
    if (rDot && !gDot) { why.push(`JabRef 缩写了 ${g}→${r}，现行 LTWA 不缩写`); continue; }
    why.push(`${g} vs ${r}`);
  }
  return why.length ? { kind: 'conflict', why: why.join('；') } : { kind: 'iso4' };
}

/* Is a word explicitly "not abbreviated" in the LTWA (n.a.), abbreviated, or missing? */
function ltwaStatus(word) {
  const w = word.toLowerCase();
  if (w in LTWA.exact) return LTWA.exact[w] == null ? 'na' : 'abbr';
  for (let n = w.length; n >= 3; n--) {
    const st = w.slice(0, n);
    if (st in LTWA.stems) return LTWA.stems[st] == null ? 'na' : 'abbr';
  }
  return 'missing';
}
const isoPunct = s => s.replace(/[,:]/g, '').replace(/\.{2,}/g, '.').replace(/\s+-\s+/g, ' ').replace(/\/$/, '').replace(/\s+/g, ' ').trim();

/* Pre-judge a conflict so the author only has to skim: returns [suggested abbreviation, reason] */
function suggest(full, ref, gen) {
  const j = isoPunct(ref);
  const rw = words(j), gw = words(gen);
  if (rw.length < gw.length && rw.every((w, i) => bare(w) === bare(gw[i]) || (w.endsWith('.') && bare(gw[i]).startsWith(bare(w))))) {
    return [gw.slice(0, rw.length).join(' '), 'JabRef 省略了副标题，期刊通常这样缩写'];
  }
  if (rw.length === gw.length) {
    let useJ = true, useG = false;
    const notes = [];
    for (let i = 0; i < rw.length; i++) {
      const r = rw[i], g = gw[i];
      if (bare(r) === bare(g)) continue;
      if (r.endsWith('.') && !g.endsWith('.')) {
        if (ltwaStatus(g) === 'na') { useG = true; notes.push(`LTWA 规定 ${g} 不缩写`); }
        else notes.push(`LTWA 未收录 ${g}，采用 JabRef 的 ${r}`);
      } else { useJ = false; notes.push(`${g} / ${r} 写法不同`); }
    }
    if (useG) return [gen, notes.join('；')];
    if (useJ) return [j, notes.join('；')];
    return [gen, notes.join('；') + '；默认按现行 ISO 4'];
  }
  return [gen, '词数不同，默认按现行 ISO 4 生成'];
}

const stats = { curated: out.size, same: 0, iso4: 0, decided: 0, conflict: 0, cannot: 0, outOfScope: 0 };
const conflicts = [];
for (const [k, { full, abbr, list }] of jab) {
  if (out.has(k)) continue;
  if (!(list === 'acs' || KEEP.test(full)) || DROP.test(full)) { stats.outOfScope++; continue; }
  const gen = RTAbbrev.generate(full);
  if (!gen) { stats.cannot++; continue; }
  const d = decisions.get(k);
  if (d) {
    if (d === 'skip') continue;
    out.set(k, { full, abbr: d === 'g' ? gen : d === 'j' ? abbr : d, src: 'decided' });
    stats.decided++;
    continue;
  }
  const c = classify(full, abbr, gen);
  if (c.kind === 'conflict') {
    stats.conflict++;
    const [sug, note] = suggest(full, abbr, gen);
    conflicts.push({ full, jabref: abbr, iso4: gen, suggestion: sug, note });
    continue;                                         // undecided: leave it to the generator at runtime
  }
  out.set(k, { full, abbr: gen, src: c.kind });
  stats[c.kind]++;
}

/* ---------- 4. ISSNs from Crossref ---------- */
const issnFmt = s => (s && /^\d{7}[\dX]$/i.test(s.trim()) ? s.trim().slice(0, 4) + '-' + s.trim().slice(4).toUpperCase() : null);
const byTitle = new Map();                            // norm(title) -> Set of ISSN sets (as strings)
{
  const rows = parseCsv(fs.readFileSync(crossrefCsv, 'utf8'));
  const head = rows.shift();
  const iT = head.indexOf('JournalTitle'), iP = head.indexOf('pissn'), iE = head.indexOf('eissn'), iA = head.indexOf('additionalIssns');
  for (const r of rows) {
    const t = (r[iT] || '').replace(/[‎‏]/g, '').trim();
    if (!t) continue;
    const k = norm(t);
    if (!out.has(k)) continue;
    const set = [r[iP], r[iE], ...((r[iA] || '').split(/[;,\s]+/))].map(issnFmt).filter(Boolean);
    if (!set.length) continue;
    if (!byTitle.has(k)) byTitle.set(k, []);
    byTitle.get(k).push([...new Set(set)].sort());
  }
}
let withIssn = 0, ambiguous = 0;
for (const [k, e] of out) {
  const recs = byTitle.get(k);
  if (!recs) continue;
  const distinct = [...new Set(recs.map(s => s.join(' ')))];
  if (distinct.length === 1) { e.issn = recs[0]; withIssn++; }
  else {
    // several Crossref records with this title: keep them only if they share an ISSN (same journal, extra ISSNs)
    const shared = recs.reduce((a, s) => a.filter(x => s.includes(x)));
    if (shared.length) { e.issn = [...new Set(recs.flat())].sort(); withIssn++; } else ambiguous++;
  }
}

/* ---------- write ---------- */
const entries = [...out.values()]
  .sort((a, b) => a.full.localeCompare(b.full, 'en', { sensitivity: 'base' }))
  .map(e => (e.issn ? [e.full, e.abbr, e.issn] : [e.full, e.abbr]));
const json = {
  _note: 'Built by scripts/build_journals.js. Entries: [full title, ISO 4 abbreviation, ISSNs?]. Sources: data/curated.json (author), ' +
    'JabRef abbreviation lists (CC0, github.com/JabRef/abbrv.jabref.org) converted to ISO 4, data/decisions.csv; ISSNs from the Crossref title list.',
  entries,
};
fs.writeFileSync(path.join(DATA, 'journals.json'), JSON.stringify(json) + '\n');
console.log(`journals.json: ${entries.length} entries (${withIssn} with ISSN, ${ambiguous} ambiguous titles without ISSN)`);
console.log(JSON.stringify(stats));

if (conflictsOut) {
  const lines = ['﻿full,jabref,iso4,suggestion,note,decision'];
  for (const c of conflicts.sort((a, b) => a.full.localeCompare(b.full))) {
    lines.push([c.full, c.jabref, c.iso4, c.suggestion, c.note, ''].map(csvCell).join(','));
  }
  fs.writeFileSync(conflictsOut, lines.join('\n') + '\n');
  console.log(`conflicts: ${conflicts.length} -> ${conflictsOut}`);
}
