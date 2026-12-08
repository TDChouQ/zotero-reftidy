"""Render the RefTidy icon (design A: a serif "J." with a lowered "2" - abbreviation dot + subscript).
The shapes are fixed SVG path data (letters were converted to outlines from DejaVu Serif Bold), so the SVG
files look the same on every computer and this script only needs Pillow - no font, no SVG renderer.
Full design for >= 48 px; simplified design (bigger "J." without the "2") for <= 32 px.
Usage: python scripts/make_icons.py"""
import os
import re
from PIL import Image, ImageChops, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'addon', 'icons')
CYAN, AMBER = '#0891b2', '#f59e0b'
SS = 8  # supersampling factor

J_FULL = 'M8 67.8V60.21H12.2Q12.39 63.25 13.64 64.67Q14.88 66.09 17.34 66.09Q20.47 66.09 21.71 63.68Q22.96 61.28 22.96 54.65V11.91H15.95V8H41.63V11.91H35.46V54.91Q35.46 62.76 31.5 66.38Q27.55 70 18.92 70Q16.24 70 13.52 69.45Q10.81 68.9 8 67.8Z'
TWO_FULL = 'M72.62 69.82H70.26V63.46Q72.66 62.73 75.02 62.37Q77.38 62 79.79 62Q85.41 62 88.56 64.3Q91.71 66.6 91.71 70.7Q91.71 73.62 89.97 75.94Q88.24 78.26 83.34 81.44L75.13 86.83H89.09V83.36H91.79V92H70V87.18L74.36 84.16Q79.95 80.32 81.8 77.61Q83.66 74.91 83.66 71.3Q83.66 67.88 82.25 66.1Q80.84 64.31 78.13 64.31Q75.8 64.31 74.4 65.72Q73 67.13 72.62 69.82Z'
DOT_FULL = (51.63, 63, 8)
J_SMALL = 'M4 86.95V76.42H9.83Q10.09 80.63 11.82 82.61Q13.55 84.58 16.95 84.58Q21.3 84.58 23.02 81.24Q24.75 77.9 24.75 68.71V9.42H15.02V4H50.65V9.42H42.09V69.07Q42.09 79.96 36.6 84.98Q31.11 90 19.15 90Q15.43 90 11.66 89.24Q7.9 88.48 4 86.95Z'
DOT_SMALL = (64.65, 78, 13)


def svg(parts, size):
    body = []
    for kind, data, color in parts:
        if kind == 'path':
            body.append(f'<path d="{data}" fill="{color}"/>')
        else:
            cx, cy, r = data
            body.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{color}"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="{size}" height="{size}">\n'
            + '\n'.join(body) + '\n</svg>\n')


FULL = [('path', J_FULL, CYAN), ('circle', DOT_FULL, AMBER), ('path', TWO_FULL, CYAN)]
SMALL = [('path', J_SMALL, CYAN), ('circle', DOT_SMALL, AMBER)]


def subpaths(d):
    """Flatten an SVG path (M/L/H/V/Q/C/Z, absolute) into polygons."""
    toks = re.findall(r'[MLHVQCZ]|-?\d+(?:\.\d+)?', d)
    polys, cur, i, cmd = [], [], 0, None
    x = y = 0.0
    def num():
        nonlocal i
        i += 1
        return float(toks[i - 1])
    while i < len(toks):
        if re.match(r'[A-Z]', toks[i]):
            cmd = toks[i]; i += 1
        if cmd == 'M':
            if cur: polys.append(cur)
            x, y = num(), num(); cur = [(x, y)]; cmd = 'L'
        elif cmd == 'L':
            x, y = num(), num(); cur.append((x, y))
        elif cmd == 'H':
            x = num(); cur.append((x, y))
        elif cmd == 'V':
            y = num(); cur.append((x, y))
        elif cmd == 'Q':
            x1, y1, x2, y2 = num(), num(), num(), num()
            for k in range(1, 9):
                t = k / 8
                cur.append(((1-t)**2*x + 2*(1-t)*t*x1 + t*t*x2, (1-t)**2*y + 2*(1-t)*t*y1 + t*t*y2))
            x, y = x2, y2
        elif cmd == 'C':
            x1, y1, x2, y2, x3, y3 = (num() for _ in range(6))
            for k in range(1, 13):
                t = k / 12
                cur.append(((1-t)**3*x + 3*(1-t)**2*t*x1 + 3*(1-t)*t*t*x2 + t**3*x3,
                            (1-t)**3*y + 3*(1-t)**2*t*y1 + 3*(1-t)*t*t*y2 + t**3*y3))
            x, y = x3, y3
        elif cmd == 'Z':
            if cur: polys.append(cur)
            cur = []
    if cur: polys.append(cur)
    return polys


def render(parts, size):
    big = size * SS
    k = big / 96.0
    im = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    for kind, data, color in parts:
        mask = Image.new('L', (big, big), 0)
        if kind == 'path':
            for poly in subpaths(data):                 # even-odd fill, so letter counters stay open
                layer = Image.new('L', (big, big), 0)
                ImageDraw.Draw(layer).polygon([(px * k, py * k) for px, py in poly], fill=255)
                mask = ImageChops.logical_xor(mask.convert('1'), layer.convert('1')).convert('L')
        else:
            cx, cy, r = data
            ImageDraw.Draw(mask).ellipse([(cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k], fill=255)
        im.paste(Image.new('RGBA', (big, big), color), (0, 0), mask)
    return im.resize((size, size), Image.LANCZOS)


if __name__ == '__main__':
    for size in (16, 32, 48, 96, 256):
        render(SMALL if size <= 32 else FULL, size).save(os.path.join(OUT, f'icon{size}.png'))
    with open(os.path.join(OUT, 'icon.svg'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(svg(FULL, 96))
    with open(os.path.join(OUT, 'icon-small.svg'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(svg(SMALL, 16))

    # preview sheet: light and dark backgrounds
    sheet = Image.new('RGBA', (2 * 300, 140), (0, 0, 0, 0))
    for col, bg in enumerate([(244, 244, 242, 255), (38, 38, 38, 255)]):
        panel = Image.new('RGBA', (300, 140), bg)
        x = 12
        for n in ('icon16.png', 'icon32.png', 'icon48.png', 'icon96.png'):
            ic = Image.open(os.path.join(OUT, n))
            panel.alpha_composite(ic, (x, 120 - ic.height))
            x += ic.width + 18
        sheet.alpha_composite(panel, (col * 300, 0))
    sheet.save(os.path.join(ROOT, 'docs', 'icon-preview.png'))
    print(sorted(os.listdir(OUT)))
