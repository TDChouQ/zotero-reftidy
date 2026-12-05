"""Package addon/ into dist/ChemSub-<version>.xpi and refresh update.json (Zotero auto-update manifest).
Release steps: bump version in addon/manifest.json -> python scripts/build.py -> commit + push update.json
-> gh release create v<version> dist/ChemSub-<version>.xpi"""
import json, os, zipfile

REPO = 'TDChouQ/zotero-chemsub'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ADDON = os.path.join(ROOT, 'addon')
manifest = json.load(open(os.path.join(ADDON, 'manifest.json'), encoding='utf-8'))
version = manifest['version']
addon_id = manifest['applications']['zotero']['id']

os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
out = os.path.join(ROOT, 'dist', f'ChemSub-{version}.xpi')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for base, _, files in os.walk(ADDON):
        for f in sorted(files):
            full = os.path.join(base, f)
            z.write(full, os.path.relpath(full, ADDON).replace(os.sep, '/'))
print(out, os.path.getsize(out), 'bytes')

update = {'addons': {addon_id: {'updates': [{
    'version': version,
    'update_link': f'https://github.com/{REPO}/releases/download/v{version}/ChemSub-{version}.xpi',
    'applications': {'zotero': {'strict_min_version': manifest['applications']['zotero']['strict_min_version'],
                                'strict_max_version': manifest['applications']['zotero']['strict_max_version']}},
}]}}}
with open(os.path.join(ROOT, 'update.json'), 'w', encoding='utf-8', newline='\n') as f:
    json.dump(update, f, ensure_ascii=False, indent=2); f.write('\n')
print('update.json ->', version)
