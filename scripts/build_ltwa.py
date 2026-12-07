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


def build(csv_path, out_path):
    exact = {}
    stems = {}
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

            key = word.lower()
            if ' ' in key:
                continue  # ignore multi-word phrases in v1

            abbr = None if (not abbr_raw or abbr_raw.lower() == 'n.a.') else abbr_raw
            # This LTWA copy merges languages on one row (e.g. "medical";"méd.";"eng, ukr, fre",
            # "zoolog-";"zoöl."), so a plain-ASCII (English) key can carry a French/Russian form.
            # For ASCII keys keep the ASCII form of the abbreviation: méd. -> med., zoöl. -> zool.
            if abbr and key.isascii() and not abbr.isascii():
                abbr = ''.join(c for c in unicodedata.normalize('NFD', abbr) if not unicodedata.combining(c))
            prio = lang_priority(langs)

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

    data = {
        'source': SOURCE,
        'exact': {k: exact[k][0] for k in sorted(exact)},
        'stems': {k: stems[k][0] for k in sorted(stems)},
    }
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
    check_encoding_sanity(payload)

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(payload)

    total = len(exact) + len(stems)
    size = os.path.getsize(out_path)
    print(f'{out_path}: {total} entries ({len(exact)} exact, {len(stems)} stems), {size:,} bytes')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit('Usage: python scripts/build_ltwa.py <ltwa.csv> [output.json]')
    build(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else DEFAULT_OUT)
