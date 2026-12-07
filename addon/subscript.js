/* RefTidy subscript core: add <sub> markup to chemical formulas in a title string.
   Pure function, no Zotero dependency (also runs under Node for testing). */
var RTSubscript = (function () {
  const ELEM = new Set(('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr ' +
    'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os ' +
    'Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am').split(' '));
  const NUM = String.raw`\d+(?:\.\d+)?(?:\/\d+)?`;                       // 2, 0.54, 1/3
  const STO = String.raw`(?:${NUM}(?:[-−–][xyzδ])?|[xyzδ](?![a-z]))`;     // ... 1-x, x, δ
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

  function convert(title) {
    if (!title || /<\/?su[bp]>/.test(title)) return { title, found: [] };   // already formatted by hand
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
