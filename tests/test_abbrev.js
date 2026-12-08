// node tests/test_abbrev.js
const fs = require('fs');
const path = require('path');
const RTAbbrev = require('../addon/abbrev.js');

const dataDir = path.join(__dirname, '..', 'addon', 'data');
RTAbbrev.init({
  journals: JSON.parse(fs.readFileSync(path.join(dataDir, 'journals.json'), 'utf8')),
  ltwa: JSON.parse(fs.readFileSync(path.join(dataDir, 'ltwa.json'), 'utf8')),
  overrides: JSON.parse(fs.readFileSync(path.join(dataDir, 'overrides.json'), 'utf8')),
});

const requiredCases = [
  ['Advanced Materials', 'Adv. Mater.'],
  ['Advanced Functional Materials', 'Adv. Funct. Mater.'],
  ['Advanced Energy Materials', 'Adv. Energy Mater.'],
  ['Angewandte Chemie International Edition', 'Angew. Chem. Int. Ed.'],
  ['Applied Catalysis B: Environment and Energy', 'Appl. Catal. B Environ. Energy'],
  ['Applied Surface Science', 'Appl. Surf. Sci.'],
  ['Biochemical Journal', 'Biochem. J.'],
  ['Catalysis Today', 'Catal. Today'],
  ['Chemical Engineering Journal', 'Chem. Eng. J.'],
  ['Chemical Reviews', 'Chem. Rev.'],
  ['Chemical Science', 'Chem. Sci.'],
  ['Chemical Society Reviews', 'Chem. Soc. Rev.'],
  ['Chinese Chemical Letters', 'Chin. Chem. Lett.'],
  ['Computational Materials Science', 'Comput. Mater. Sci.'],
  ['Environmental Science & Technology', 'Environ. Sci. Technol.'],
  ['Green Chemistry', 'Green Chem.'],
  ['Industrial & Engineering Chemistry Research', 'Ind. Eng. Chem. Res.'],
  ['Journal of Alloys and Compounds', 'J. Alloys Compd.'],
  ['Journal of Applied Crystallography', 'J. Appl. Crystallogr.'],
  ['Journal of Computational Chemistry', 'J. Comput. Chem.'],
  ['Journal of Environmental Management', 'J. Environ. Manage.'],
  ['Journal of Environmental Sciences', 'J. Environ. Sci.'],
  ['Journal of Hazardous Materials', 'J. Hazard. Mater.'],
  ['Journal of Materials Chemistry A', 'J. Mater. Chem. A'],
  ['Journal of Power Sources', 'J. Power Sources'],
  ['Journal of the American Chemical Society', 'J. Am. Chem. Soc.'],
  ['Nanoscale', 'Nanoscale'],
  ['Nature Communications', 'Nat. Commun.'],
  ['Nature Energy', 'Nat. Energy'],
  ['Physical Review B', 'Phys. Rev. B'],
  ['Physical Review Letters', 'Phys. Rev. Lett.'],
  ['Pure and Applied Chemistry', 'Pure Appl. Chem.'],
  ['RSC Advances', 'RSC Adv.'],
  ['The Journal of Chemical Physics', 'J. Chem. Phys.'],
  ['The Journal of Physical Chemistry B', 'J. Phys. Chem. B'],
  ['ACS Energy Letters', 'ACS Energy Lett.'],
];

const decisionCases = [
  {
    label: 'dotless match -> add dots (Nat Energy)',
    input: { itemType: 'journalArticle', publicationTitle: 'Nature Energy', journalAbbreviation: 'Nat Energy' },
    expect: { action: 'set', value: 'Nat. Energy', source: 'table' },
  },
  {
    label: 'dotless match -> add dots (J Chem Phys)',
    input: { itemType: 'journalArticle', publicationTitle: 'The Journal of Chemical Physics', journalAbbreviation: 'J Chem Phys' },
    expect: { action: 'set', value: 'J. Chem. Phys.', source: 'table' },
  },
  {
    label: 'cur equals full title -> replace with abbr',
    input: { itemType: 'journalArticle', publicationTitle: 'Chemical Engineering Journal', journalAbbreviation: 'Chemical Engineering Journal' },
    expect: { action: 'set', value: 'Chem. Eng. J.', source: 'table' },
  },
  {
    label: 'dotted cur -> skip user-dotted (Adv. Mater.)',
    input: { itemType: 'journalArticle', publicationTitle: 'Advanced Materials', journalAbbreviation: 'Adv. Mater.' },
    expect: { action: 'skip', value: null, source: null, reason: 'user-dotted' },
  },
  {
    label: 'dotted cur -> skip user-dotted (J. Phys.: Condens. Matter)',
    input: { itemType: 'journalArticle', publicationTitle: 'Journal of Physics: Condensed Matter', journalAbbreviation: 'J. Phys.: Condens. Matter' },
    expect: { action: 'skip', value: null, source: null, reason: 'user-dotted' },
  },
  {
    label: 'unchanged short title -> skip already-ok (ACS Nano)',
    input: { itemType: 'journalArticle', publicationTitle: 'ACS Nano', journalAbbreviation: 'ACS Nano' },
    expect: { action: 'skip', value: null, source: null, reason: 'already-ok' },
  },
  {
    label: 'unchanged single-word title -> skip already-ok (Joule)',
    input: { itemType: 'journalArticle', publicationTitle: 'Joule', journalAbbreviation: 'Joule' },
    expect: { action: 'skip', value: null, source: null, reason: 'already-ok' },
  },
  {
    label: 'non-journal item -> skip not-journal (book)',
    input: { itemType: 'book', publicationTitle: 'Advanced Materials', journalAbbreviation: '' },
    expect: { action: 'skip', value: null, source: null, reason: 'not-journal' },
  },
  {
    label: 'CJK title -> skip cannot-generate',
    input: { itemType: 'journalArticle', publicationTitle: '电池工业', journalAbbreviation: '' },
    expect: { action: 'skip', value: null, source: null, reason: 'cannot-generate' },
  },
  {
    label: 'empty title + dotless cur in reverse map -> set from table',
    input: { itemType: 'journalArticle', publicationTitle: '', journalAbbreviation: 'Nat Commun' },
    expect: { action: 'set', value: 'Nat. Commun.', source: 'table' },
  },
  {
    label: 'empty title + empty cur -> skip no-title',
    input: { itemType: 'journalArticle', publicationTitle: '', journalAbbreviation: '' },
    expect: { action: 'skip', value: null, source: null, reason: 'no-title' },
  },
  {
    label: 'table mismatch dotless cur -> table wins (Adv Funct Materials)',
    input: { itemType: 'journalArticle', publicationTitle: 'Advanced Functional Materials', journalAbbreviation: 'Adv Funct Materials' },
    expect: { action: 'set', value: 'Adv. Funct. Mater.', source: 'table' },
  },
  {
    label: 'table mismatch with HTML entity -> table wins (Environ Sci)',
    input: { itemType: 'journalArticle', publicationTitle: 'Environmental Science &amp; Technology', journalAbbreviation: 'Environ &amp; Sci Tech' },
    expect: { action: 'set', value: 'Environ. Sci. Technol.', source: 'table' },
  },
  {
    label: 'ltwa-sourced set reports source ltwa',
    input: { itemType: 'journalArticle', publicationTitle: 'Journal of Synthetic Catalysis Research', journalAbbreviation: '' },
    expect: { action: 'set', value: 'J. Synth. Catal. Res.', source: 'ltwa' },
  },
  {
    label: 'ltwa-sourced mismatched dotless cur -> skip unconfirmed',
    input: { itemType: 'journalArticle', publicationTitle: 'Journal of Synthetic Catalysis Research', journalAbbreviation: 'JSCR Unrelated' },
    expect: { action: 'skip', value: null, source: null, reason: 'unconfirmed' },
  },
  // v2.1.0: ISSN and title variants
  {
    label: 'ISSN only (no journal title) -> table via ISSN',
    input: { itemType: 'journalArticle', publicationTitle: '', journalAbbreviation: '', issn: '2058-7546' },
    expect: { action: 'set', value: 'Nat. Energy', source: 'table', via: 'issn' },
  },
  {
    label: 'ISSN field with two ISSNs and no hyphen',
    input: { itemType: 'journalArticle', publicationTitle: '', journalAbbreviation: '', issn: '20507488, 2050 7496' },
    expect: { action: 'set', value: 'J. Mater. Chem. A', source: 'table', via: 'issn' },
  },
  {
    label: 'ISSN shared by two editions -> title decides (Angewandte, PubMed-style title)',
    input: { itemType: 'journalArticle', publicationTitle: 'Angewandte Chemie (International ed. in English)', journalAbbreviation: '', issn: '1433-7851' },
    expect: { action: 'set', value: 'Angew. Chem. Int. Ed.', source: 'table', via: 'issn' },
  },
  {
    label: 'renamed journal: old title wins over the shared ISSN',
    input: { itemType: 'journalArticle', publicationTitle: 'Applied Catalysis B: Environmental', journalAbbreviation: '', issn: '0926-3373' },
    expect: { action: 'set', value: 'Appl. Catal. B Environ.', source: 'table', via: 'title' },
  },
  {
    label: 'ISSN of an unrelated journal is ignored when the title clearly differs',
    input: { itemType: 'journalArticle', publicationTitle: 'Journal of Synthetic Catalysis Research', journalAbbreviation: '', issn: '2058-7546' },
    expect: { action: 'set', value: 'J. Synth. Catal. Res.', source: 'ltwa' },
  },
  {
    label: 'title variant with subtitle -> table via variant',
    input: { itemType: 'journalArticle', publicationTitle: 'Journal of Materials Chemistry A: Some Future Subtitle', journalAbbreviation: '' },
    expect: { action: 'set', value: 'J. Mater. Chem. A', source: 'table', via: 'variant' },
  },
  {
    label: 'PubMed-style variant with "(Online)" -> table via variant',
    input: { itemType: 'journalArticle', publicationTitle: 'Journal of materials chemistry. A, Materials for energy and sustainability (Online)', journalAbbreviation: '' },
    expect: { action: 'set', value: 'J. Mater. Chem. A', source: 'table', via: 'variant' },
  },
  {
    label: 'series head is not a variant match (Journal of Physics: X stays generated)',
    input: { itemType: 'journalArticle', publicationTitle: 'Journal of Physics: Imaginary Materials', journalAbbreviation: '' },
    expect: { action: 'set', value: 'J. Phys. Imaginary Mater.', source: 'ltwa' },
  },
  {
    label: 'table hit reports source table',
    input: { itemType: 'journalArticle', publicationTitle: 'Nature Energy', journalAbbreviation: '' },
    expect: { action: 'set', value: 'Nat. Energy', source: 'table' },
  },
];

const extraGenCases = [
  ['Journal of Mining and Metallurgy, Section B: Metallurgy', 'J. Min. Metall. Sect. B Metall.'],
  ['Chemistry – A European Journal', 'Chem. Eur. J.'],
  ['Proceedings of the IEEE', 'Proc. IEEE'],
  ['ACS Applied Materials & Interfaces', 'ACS Appl. Mater. Interfaces'],
  ['Separation and Purification Technology', 'Sep. Purif. Technol.'],
  ['Resources, Conservation and Recycling', 'Resour. Conserv. Recycl.'],
  ['Journal of Cleaner Production', 'J. Clean. Prod.'],
  ['ENERGY & ENVIRONMENTAL MATERIALS', 'Energy Environ. Mater.'],
  ['Nature', 'Nature'],
  ['Journal of Water Process Engineering', 'J. Water Process Eng.'],
  ['Industrial Crops and Products', 'Ind. Crops Prod.'],
  ['Science of the Total Environment', 'Sci. Total Environ.'],
  ['Process Safety and Environmental Protection', 'Process Saf. Environ. Prot.'],
  // English words must not pick up French/Russian accented forms from merged LTWA rows
  ['Journal of the American Medical Informatics Association', 'J. Am. Med. Inform. Assoc.'],
  ['African Zoology', 'Afr. Zool.'],
  ['Annual Review of Entomology', 'Annu. Rev. Entomol.'],
  ['Medieval Archaeology', 'Mediev. Archaeol.'],
  // trailing hyphen on a word is a separator
  ['Acta Metallurgica Sinica- English Letters', 'Acta Metall. Sin. Engl. Lett.'],
  // v2.0.1: English LTWA entries that only exist with a diacritic in the merged CSV (bìolog-, medicīn-)
  ['Electrochimica Acta', 'Electrochim. Acta'],
  ['Journal of Biological Chemistry', 'J. Biol. Chem.'],
  ['Bioorganic & Medicinal Chemistry', 'Bioorg. Med. Chem.'],
  ['Atmospheric Environment', 'Atmos. Environ.'],
  ['Environmental Science: Atmospheres', 'Environ. Sci. Atmos.'],
  ['Journal of Central South University', 'J. Cent. South Univ.'],
  // ... but other languages' rows are not folded onto English words
  ['Journal of Materiomics', 'J. Materiomics'],
  // v2.0.1: compound words missing from the LTWA keep the prefix and abbreviate the rest
  ['Ultrasonics Sonochemistry', 'Ultrason. Sonochem.'],
  ['Journal of Nanobiotechnology', 'J. Nanobiotechnol.'],
  ['Journal of Micromechanics and Microengineering', 'J. Micromech. Microeng.'],
  ['Nanoscale Research Letters', 'Nanoscale Res. Lett.'],
  ['Nano Energy', 'Nano Energy'],
  // v2.0.1: multi-word LTWA phrases
  ['New Zealand Journal of Marine and Freshwater Research', 'N. Z. J. Mar. Freshw. Res.'],
  ['South African Journal of Chemistry', 'S. Afr. J. Chem.'],
  ['New Journal of Chemistry', 'New J. Chem.'],
  ['Hong Kong Medical Journal', 'Hong Kong Med. J.'],
  // word override: publishers (Elsevier, CASSI, NLM) keep Hydrogen in full; current LTWA would give Hydrog.
  ['International Journal of Hydrogen Energy', 'Int. J. Hydrogen Energy'],
];

let total = 0;
let fail = 0;

function report(ok, label, got, expected) {
  total++;
  if (!ok) fail++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${label}  |  got: ${got}  |  expected: ${expected}`);
}

console.log('=== A. Full pipeline decide() on required cases ===');
for (const [full, expected] of requiredCases) {
  const res = RTAbbrev.decide({ itemType: 'journalArticle', publicationTitle: full, journalAbbreviation: '' });
  const ok = res.action === 'set' && res.value === expected;
  report(ok, full, `${res.action}:${res.value} (${res.source})`, `set:${expected}`);
}

console.log('\n=== B. Generator generate() alone on required cases ===');
for (const [full, expected] of requiredCases) {
  const got = RTAbbrev.generate(full);
  report(got === expected, full, got, expected);
}

console.log('\n=== C. Decision logic ===');
for (const tc of decisionCases) {
  const res = RTAbbrev.decide(tc.input);
  let ok = res.action === tc.expect.action && res.value === tc.expect.value && res.source === tc.expect.source;
  if (tc.expect.reason !== undefined) ok = ok && res.reason === tc.expect.reason;
  if (tc.expect.via !== undefined) ok = ok && res.via === tc.expect.via;
  const gotStr = `${res.action}:${res.value} (${res.source}/${res.reason})`;
  const expStr = `${tc.expect.action}:${tc.expect.value} (${tc.expect.source}${tc.expect.reason ? '/' + tc.expect.reason : ''})`;
  report(ok, tc.label, gotStr, expStr);
}

const dotEq = RTAbbrev.dotless('Nat Commun') === RTAbbrev.dotless('Nat. Commun.');
report(dotEq, 'dotless(Nat Commun) == dotless(Nat. Commun.)', RTAbbrev.dotless('Nat Commun'), RTAbbrev.dotless('Nat. Commun.'));

console.log('\n=== D. Generator extras ===');
for (const [full, expected] of extraGenCases) {
  const got = RTAbbrev.generate(full);
  report(got === expected, full, got, expected);
}

console.log(`\nSummary: ${total - fail}/${total} passed` + (fail ? `, ${fail} failed` : ''));
process.exit(fail ? 1 : 0);
