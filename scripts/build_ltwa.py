"""Convert ISSN LTWA CSV (semicolon-delimited, UTF-8 with BOM) into compact addon/data/ltwa.json.
Usage: python scripts/build_ltwa.py <path-to-ltwa_20210702.csv> [output.json]"""
import csv
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DEFAULT_OUT = os.path.join(ROOT, 'addon', 'data', 'ltwa.json')
SOURCE = 'LTWA 2021-07-02 (ISSN International Centre, via github.com/JabRef/ltwa)'
PAREN_RE = re.compile(r'\s*\([^)]*\)')

# Patterns indicating broken encoding: replacement char, C1 controls, UTF-8-as-GBK CJK, UTF-8-as-Latin-1 mojibake
# English entries that this LTWA copy only carries under another language's spelling
# (e.g. only "atmosphér-" fre / "Atmosphaer-" ger). Added with the lowest priority: never override a real entry.
PATCHES = {
    'atmospher-': 'atmos.',
}

MOJIBAKE_RE = re.compile(r'[\ufffd\x80-\x9f\u3400-\u4dbf\u4e00-\u9fff]|(?:Ã[\x80-\xbf]|Â[\x80-\xbf]|â€)')


def lang_priority(lang_field):
    langs = {p.strip().lower() for p in lang_field.split(',') if p.strip()}
    if 'eng' in langs:
        return 3
    if 'mul' in langs:
        return 2
    return 1


def check_encoding_sanity(payload):
    m = MOJIBAKE_RE.search(payload)
    if m:
        pos = m.start()
        snippet = payload[max(0, pos - 20):pos + 20]
        raise ValueError(
            f'Encoding sanity check failed: found suspicious char/mojibake {m.group(0)!r} '
            f'(U+{ord(m.group(0)[0]):04X}) near {snippet!r}'
        )


def fold(text):
    """Strip diacritics: 'bìolog' -> 'biolog', 'medicīn' -> 'medicin'."""
    return ''.join(c for c in unicodedata.normalize('NFD', text) if not unicodedata.combining(c))


def build(csv_path, out_path):
    exact = {}
    stems = {}
    phrases = {}
    # Always read explicitly as UTF-8 (with BOM), never the platform default code page.
    with open(csv_path, encoding='utf-8-sig', newline='') as f:
        reader = csv.reader(f, delimiter=';')
        next(reader, None)  # skip header: "WORDS";"ABBREVIATIONS";"LANGUAGES"
        for row in reader:
            if len(row) < 3:
                continue
            word = unicodedata.normalize('NFC', row[0].strip())
            abbr_raw = unicodedata.normalize('NFC', row[1].strip())
            langs = row[2].strip()

            if not word or word.startswith('-'):
                continue  # skip compound-suffix rules
            word = PAREN_RE.sub('', word).strip()
            if not any(ch.isalpha() for ch in word):
                continue

            key = re.sub(r'\s+', ' ', word.lower())
            abbr = None if (not abbr_raw or abbr_raw.lower() == 'n.a.') else abbr_raw
            # This LTWA copy merges languages on one row (e.g. "medical";"méd.";"eng, ukr, fre",
            # "zoolog-";"zoöl."), so a plain-ASCII (English) key can carry a French/Russian form.
            # For ASCII keys keep the ASCII form of the abbreviation: méd. -> med., zoöl. -> zool.
            if abbr and key.isascii() and not abbr.isascii():
                abbr = ''.join(c for c in unicodedata.normalize('NFD', abbr) if not unicodedata.combining(c))
            prio = lang_priority(langs)

            if ' ' in key:
                # multi-word phrase (mostly place names: "New Zealand" -> "N. Z.", "South Africa-" -> "S. Afr.");
                # a trailing '-' means the last word is a stem ("South African")
                prev = phrases.get(key)
                if prev is None or prio > prev[1]:
                    phrases[key] = (abbr, prio)
                continue

            if key.endswith('-'):
                stem = key[:-1]
                if not any(ch.isalpha() for ch in stem):
                    continue
                prev = stems.get(stem)
                if prev is None or prio > prev[1]:
                    stems[stem] = (abbr, prio)
            else:
                prev = exact.get(key)
                if prev is None or prio > prev[1]:
                    exact[key] = (abbr, prio)

    # This LTWA copy merges rows across languages, so some English entries survive only with a diacritic:
    # "biolog-" appears as "bìolog-" (ukr, mul), "medicin-" as "medicīn-" (lav, mul). For English/multi-language
    # rows add the ASCII-folded key as well, but only to fill a gap. Folding other languages' rows is not safe
    # (it would turn "Materiomics" into "Mater.").
    for table in (exact, stems):
        for k, (a, p) in list(table.items()):
            fk = fold(k)
            if p >= 2 and fk != k and fk.isascii() and fk not in table:
                table[fk] = (fold(a) if a else a, 0)
    for k, a in PATCHES.items():
        table = stems if k.endswith('-') else exact
        key = k.rstrip('-')
        if key not in table:
            table[key] = (a, 0)

    data = {
        'source': SOURCE,
        'exact': {k: exact[k][0] for k in sorted(exact)},
        'stems': {k: stems[k][0] for k in sorted(stems)},
        'phrases': {k: phrases[k][0] for k in sorted(phrases)},
    }
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
    check_encoding_sanity(payload)

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(payload)

    total = len(exact) + len(stems) + len(phrases)
    size = os.path.getsize(out_path)
    print(f'{out_path}: {total} entries ({len(exact)} exact, {len(stems)} stems, {len(phrases)} phrases), {size:,} bytes')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit('Usage: python scripts/build_ltwa.py <ltwa.csv> [output.json]')
    build(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else DEFAULT_OUT)
