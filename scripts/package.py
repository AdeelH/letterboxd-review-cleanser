"""Bundle the extension into dist/letterboxd-review-cleanser-<version>.zip for the Chrome Web Store.

Usage: python scripts/package.py
"""

import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = ['manifest.json', *sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / 'src').rglob('*') if p.is_file()),
         *sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / 'icons').glob('*.png'))]


def referenced_files(manifest):
    refs = set(manifest.get('icons', {}).values())
    refs |= set(manifest.get('action', {}).get('default_icon', {}).values())
    refs.add(manifest.get('action', {}).get('default_popup'))
    for cs in manifest.get('content_scripts', []):
        refs |= set(cs.get('js', [])) | set(cs.get('css', []))
    return {r for r in refs if r}


def main():
    manifest = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))
    missing = referenced_files(manifest) - set(FILES)
    if missing:
        raise SystemExit(f'Files referenced in manifest.json are missing: {sorted(missing)}')

    out = ROOT / 'dist' / f"letterboxd-review-cleanser-{manifest['version']}.zip"
    out.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
        for name in FILES:
            zf.write(ROOT / name, name)
    print(f'Wrote {out.relative_to(ROOT)} ({len(FILES)} files, {out.stat().st_size / 1024:.1f} KB)')
    for name in FILES:
        print(f'  {name}')


if __name__ == '__main__':
    main()
