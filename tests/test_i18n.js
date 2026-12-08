// node tests/test_i18n.js — both interface languages have the same keys and the same {placeholders}
const RTI18n = require('../addon/i18n.js');
const { zh, en } = RTI18n.S;
let fail = 0;
const ph = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
for (const k of new Set([...Object.keys(zh), ...Object.keys(en)])) {
  if (!(k in zh) || !(k in en)) { console.log(`FAIL  missing in ${k in zh ? 'en' : 'zh'}: ${k}`); fail++; continue; }
  if (ph(zh[k]) !== ph(en[k])) { console.log(`FAIL  placeholders differ: ${k}  zh{${ph(zh[k])}} en{${ph(en[k])}}`); fail++; }
}
// default is Chinese; t() fills placeholders
RTI18n.setLang(null);
const zhOut = RTI18n.t('auto.abbr', { n: 3 });
if (zhOut !== '已为 3 条新条目补全期刊缩写') { console.log('FAIL  default language is not Chinese: ' + zhOut); fail++; }
RTI18n.setLang('en');
const enOut = RTI18n.t('auto.abbr', { n: 3 });
if (enOut !== 'Journal abbreviations filled in for 3 new items') { console.log('FAIL  English: ' + enOut); fail++; }
// every t('...') key used in the add-on exists
const fs = require('fs');
for (const f of ['addon/plugin.js']) {
  const src = fs.readFileSync(require('path').join(__dirname, '..', f), 'utf8');
  for (const m of src.matchAll(/\bt\('([\w.-]+)'(?! \+)/g)) if (!(m[1] in zh)) { console.log(`FAIL  ${f} uses unknown key ${m[1]}`); fail++; }
}
console.log(fail ? `${fail} failed` : `all ${Object.keys(zh).length} keys ok in zh and en`);
process.exit(fail ? 1 : 0);
