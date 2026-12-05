"""Package addon/ into dist/ChemSub-<version>.xpi"""
import json, os, zipfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ADDON = os.path.join(ROOT, 'addon')
version = json.load(open(os.path.join(ADDON, 'manifest.json'), encoding='utf-8'))['version']
os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
out = os.path.join(ROOT, 'dist', f'ChemSub-{version}.xpi')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for base, _, files in os.walk(ADDON):
        for f in sorted(files):
            full = os.path.join(base, f)
            z.write(full, os.path.relpath(full, ADDON).replace(os.sep, '/'))
print(out, os.path.getsize(out), 'bytes')
