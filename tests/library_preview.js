// Usage: node tests/library_preview.js <csv>
// Input CSV columns: publicationTitle,journalAbbreviation,count (UTF-8 with BOM)
// Output: <csv-dir>/library_preview.csv
const fs = require('fs');
const path = require('path');
const RTAbbrev = require('../addon/abbrev.js');

function parseCSV(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter(r => !(r.length === 1 && r[0] === ''));
}

function csvEscape(v) {
  const s = v == null ? '' : String(v);
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

const csvArg = process.argv[2];
if (!csvArg) {
  console.error('Usage: node tests/library_preview.js <csv>');
  process.exit(1);
}

const dataDir = path.join(__dirname, '..', 'addon', 'data');
RTAbbrev.init({
  journals: JSON.parse(fs.readFileSync(path.join(dataDir, 'journals.json'), 'utf8')),
  ltwa: JSON.parse(fs.readFileSync(path.join(dataDir, 'ltwa.json'), 'utf8')),
  overrides: JSON.parse(fs.readFileSync(path.join(dataDir, 'overrides.json'), 'utf8')),
});

const inputPath = path.resolve(csvArg);
const outPath = path.join(path.dirname(inputPath), 'library_preview.csv');
const rows = parseCSV(fs.readFileSync(inputPath, 'utf8'));
if (!rows.length) {
  console.error('Empty CSV:', inputPath);
  process.exit(1);
}

const header = rows[0].map(h => h.trim());
const idxTitle = header.indexOf('publicationTitle');
const idxAbbr = header.indexOf('journalAbbreviation');
const idxCount = header.indexOf('count');
if (idxTitle < 0 || idxAbbr < 0 || idxCount < 0) {
  console.error('Expected columns publicationTitle,journalAbbreviation,count; got:', header.join(','));
  process.exit(1);
}

const outLines = ['publicationTitle,journalAbbreviation,count,action,newValue,source,reason'];
let totalRows = 0;
let totalItems = 0;
const setBySource = { table: { items: 0, rows: 0 }, ltwa: { items: 0, rows: 0 } };
const skipByReason = new Map();

for (let i = 1; i < rows.length; i++) {
  const r = rows[i];
  const publicationTitle = r[idxTitle] || '';
  const journalAbbreviation = r[idxAbbr] || '';
  const count = parseInt(r[idxCount], 10) || 0;

  const dec = RTAbbrev.decide({
    itemType: 'journalArticle',
    publicationTitle,
    journalAbbreviation,
  });

  totalRows++;
  totalItems += count;
  if (dec.action === 'set') {
    const bucket = setBySource[dec.source] || (setBySource[dec.source] = { items: 0, rows: 0 });
    bucket.items += count;
    bucket.rows++;
  } else {
    const reason = dec.reason || 'unknown';
    const cur = skipByReason.get(reason) || { items: 0, rows: 0 };
    cur.items += count;
    cur.rows++;
    skipByReason.set(reason, cur);
  }

  outLines.push([
    publicationTitle,
    journalAbbreviation,
    count,
    dec.action,
    dec.value || '',
    dec.source || '',
    dec.reason || '',
  ].map(csvEscape).join(','));
}

fs.writeFileSync(outPath, '\uFEFF' + outLines.join('\n') + '\n', 'utf8');

const setTotalItems = setBySource.table.items + setBySource.ltwa.items;
const setTotalRows = setBySource.table.rows + setBySource.ltwa.rows;
let skipTotalItems = 0;
let skipTotalRows = 0;
for (const v of skipByReason.values()) {
  skipTotalItems += v.items;
  skipTotalRows += v.rows;
}

console.log(`Preview written: ${outPath}`);
console.log(`Total: ${totalItems} items (${totalRows} rows)`);
console.log(`Set:   ${setTotalItems} items (${setTotalRows} rows)`);
console.log(`  - table: ${setBySource.table.items} items (${setBySource.table.rows} rows)`);
console.log(`  - ltwa:  ${setBySource.ltwa.items} items (${setBySource.ltwa.rows} rows)`);
console.log(`Skip:  ${skipTotalItems} items (${skipTotalRows} rows)`);
for (const [reason, v] of [...skipByReason.entries()].sort((a, b) => b[1].items - a[1].items)) {
  console.log(`  - ${reason}: ${v.items} items (${v.rows} rows)`);
}
