/* RefTidy subscript core: add <sub> markup to chemical formulas in a title string.
   Pure function, no Zotero dependency (also runs under Node for testing). */
var RTSubscript = (function () {
  const ELEM = new Set(('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr ' +
    'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os ' +
    'Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am').split(' '));
  const NUM = String.raw`\d+(?:\.\d+)?(?:\/\d+)?`;                       // 2, 0.54, 1/3
  const STO = String.raw`(?:${NUM}(?:[-−–‐‑+][xyzδ])?|[xyzδ](?![a-z]))`;  // ... 1-x, 1+x, x, δ (‐ is Wiley's hyphen)
  const STO_RE = new RegExp('^' + STO);
  const EL = String.raw`[A-Z][a-z]?${STO}?`;
  const UNIT = String.raw`(?:${EL}|[(\[](?:${EL})+[)\]]${STO}?)`;
  const TOK = new RegExp(String.raw`(?<![A-Za-z0-9.])((?:${UNIT})+)(?![A-Za-z0-9])`, 'g');
  const STOP = new Set(['CP2K']);                                           // software names etc.
  const LONE_OK = new Set(['H2', 'O2', 'N2', 'C60', 'C70', 'S8', 'I2', 'P4', 'F2']);

  // split a candidate into element / bracket units with their stoichiometry; null if it is not a formula.
  // Two-letter symbols win when valid (Co, Mn); otherwise one letter plus a variable (Ox -> O + x).
  function parse(tok) {
    const units = []; let i = 0, depth = 0;
    while (i < tok.length) {
      const c = tok[i];
      let head;
      if (c === '(' || c === '[') { depth++; units.push({ head: c, sto: '' }); i++; continue; }
      if (c === ')' || c === ']') { if (!depth--) return null; head = c; i++; }
      else if (/[A-Z]/.test(c)) {
        const two = tok.slice(i, i + 2);
        if (/^[A-Z][a-z]$/.test(two) && ELEM.has(two)) { head = two; i += 2; }
        else if (ELEM.has(c)) { head = c; i += 1; }
        else return null;
      } else return null;
      const m = tok.slice(i).match(STO_RE);
      const sto = m ? m[0] : '';
      i += sto.length;
      units.push({ head, sto });
    }
    return depth === 0 ? units : null;
  }

  /* Some databases mark subscripts up separately; when a translator drops that markup it leaves spaces behind:
     "LixMn1–yCoyO2" arrives as "Li x Mn 1- y Co y O 2", "Na3V2(PO4)3" as "Na 3 V 2 (PO 4 ) 3".
     Find runs that alternate element groups and subscript pieces, and close them up when the result is a formula
     that formula() accepts as a whole. Two element groups are never adjacent in such a run (they would have been
     one word), which keeps ordinary words such as "In 2 steps" out. */
  const SP_EL = /^[)\]]?[(\[]?(?:[A-Z][a-z]?)+[)\]]?$/;          // Li, Mn, CO, (PO, [Mn, ]O
  const SP_SUB = /^[)\]]?[0-9xyzδ.\/\-−–‐‑+]*[)\]]?$/;              // 2, 0.8, 1-, y, 1/3, ), 1-y
  const SP_PUNCT = /(?:[,;:.!?]+|-[a-z]{2,}[\w-]*)$/;              // "LiFePO 4:", "Li 2 S-based"
  const SP_UNIT = new Set(['V', 'W', 'K']);                          // "Li 5 V cells": a voltage, not Li5V

  function despace(title) {
    const parts = title.split(/(\s+)/);                               // words at even indexes, spaces at odd
    const nW = Math.ceil(parts.length / 2);
    const W = k => parts[2 * k];
    const kind = w => (SP_EL.test(w) ? 'E' : (w && SP_SUB.test(w) && /[0-9xyzδ)\]]/.test(w) ? 'S' : null));
    let res = '', changed = false, i = 0;
    while (i < nW) {
      let best = null;
      if (kind(W(i)) === 'E') {
        let prev = 'E';
        for (let j = i + 1; j < nW; j++) {
          let w = W(j), punct = '';
          const pm = w.match(SP_PUNCT);
          if (pm) { punct = pm[0]; w = w.slice(0, -punct.length); }
          const k = kind(w);
          if (!k || (k === 'E' && prev === 'E')) break;
          prev = k;
          // a run ends on a subscript (Li 2 CO 3) or on a bare element group after one (Li 2 S, Fe 3 C)
          if ((k === 'S' && /[0-9xyzδ]/.test(w)) || (k === 'E' && j > i + 1 && !SP_UNIT.has(w))) {
            let joined = W(i);
            for (let q = i + 1; q < j; q++) joined += W(q);
            joined += w;
            if (formula(joined)) best = { end: j, text: joined + punct };
            // "LiMn 2 O 4– LiCoO 2": a dash at the end may join two materials rather than start "1- y"
            const dm = !punct && joined.match(/^(.*[0-9xyzδ])([-−–‐‑])$/);
            if (dm && formula(dm[1])) best = { end: j, text: dm[1] + dm[2] };
          }
          if (punct) break;                                              // a comma or colon ends the formula
        }
      }
      // only part of the run became a formula ("LiMn x Fe" + "1‐ x PO 4"): leave the whole run alone
      if (best && best.end + 1 < nW && !SP_PUNCT.test(best.text) && !/[-−–‐‑]$/.test(best.text) &&
          /^[)\]]?[0-9xyzδ]/.test(W(best.end + 1)) && kind(W(best.end + 1).replace(SP_PUNCT, '')) === 'S') best = null;
      if (best) { res += best.text; i = best.end + 1; changed = true; }
      else { res += W(i); i++; }
      if (i < nW) res += parts[2 * i - 1];                               // the original space before word i
    }
    return changed ? res : title;
  }

  /* the whole string is one formula that convert() would mark up; returns its marked-up form or null */
  function formula(str) {
    const r = markup(str, str);
    return r.found.length === 1 && r.found[0] === str ? r.title : null;
  }

  function convert(title) {
    if (!title || /<\/?su[bp]>/.test(title)) return { title, found: [] };   // already formatted by hand
    return markup(despace(title), null);
  }

  function markup(title) {
    const found = [];
    const out = title.replace(TOK, (m, span, offset) => {
      let tok = span, tx = '';
      if (STOP.has(tok)) return m;
      if (/[A-Z0-9)\]]Tx$/.test(tok)) { tok = tok.slice(0, -2); tx = 'Tx'; }   // MXenes: Ti3C2Tx
      const after = title.slice(offset + m.length, offset + m.length + 6);
      const units = parse(tok);
      if (!units) return m;
      const elems = units.filter(u => /^[A-Z]/.test(u.head));
      const hasNum = units.some(u => /\d/.test(u.sto));
      const hasVar = units.some(u => /[xyzδ]/.test(u.sto)) || !!tx;
      if (!hasNum && !hasVar) return m;
      if (!hasNum && elems.length < 2) return m;                             // Sex, Nix ...
      if (/^[+−]/.test(after)) return m;                                     // ions: Fe3+, S2−
      if (units.length === 1 && !tx && /^\d+$/.test(units[0].sto) && !LONE_OK.has(tok)) return m;   // P2-type, O3, B3 ...
      found.push(m);
      return units.map(u => u.head + (u.sto ? `<sub>${u.sto}</sub>` : '')).join('') + (tx ? 'T<sub>x</sub>' : '');
    });
    return { title: out, found };
  }
  return { convert };
})();
if (typeof module !== 'undefined') module.exports = RTSubscript;
