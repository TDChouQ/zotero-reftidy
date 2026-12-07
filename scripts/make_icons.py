"""Render the RefTidy (formerly ChemSub) icon (option C: X with lowered 2) to PNG at all sizes, plus SVG sources.
Full design for >=48 px; simplified design (no dashed baseline / arrow, bigger glyphs) for <=32 px."""
import os
from PIL import Image, ImageDraw, ImageFont
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'addon', 'icons')
FONT = r'C:\Windows\Fonts\segoeuib.ttf'  # Segoe UI Bold (Windows); change the path on other systems
TEAL, AMBER, GRAY = (26, 154, 154, 255), (245, 158, 11, 255), (156, 163, 175, 255)
SS = 8  # supersampling

def render(size, simple):
    k = size * SS / 96.0
    im = Image.new('RGBA', (size * SS, size * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    P = lambda x, y: (x * k, y * k)
    if simple:
        d.text(P(38, 76), 'X', font=ImageFont.truetype(FONT, int(84 * k)), fill=TEAL, anchor='ms')
        d.text(P(80, 94), '2', font=ImageFont.truetype(FONT, int(50 * k)), fill=AMBER, anchor='ms')
    else:
        x = 8
        while x < 88:                                     # dashed baseline
            d.line([P(x, 70), P(min(x + 6, 88), 70)], fill=GRAY, width=max(1, int(3 * k)))
            x += 11
        d.text(P(36, 70), 'X', font=ImageFont.truetype(FONT, int(70 * k)), fill=TEAL, anchor='ms')
        d.text(P(76, 90), '2', font=ImageFont.truetype(FONT, int(38 * k)), fill=AMBER, anchor='ms')
        w = int(5 * k)
        d.line([P(76, 14), P(76, 36)], fill=AMBER, width=w)
        d.line([P(68, 28), P(76, 37), P(84, 28)], fill=AMBER, width=w, joint='curve')
        for c in (P(76, 14), P(68, 28), P(84, 28)):       # round caps
            d.ellipse([c[0] - w / 2, c[1] - w / 2, c[0] + w / 2, c[1] + w / 2], fill=AMBER)
    return im.resize((size, size), Image.LANCZOS)

for size, name, simple in [(16, 'icon16.png', True), (32, 'icon32.png', True),
                           (48, 'icon48.png', False), (96, 'icon96.png', False), (256, 'icon256.png', False)]:
    render(size, simple).save(os.path.join(OUT, name))

SVG_FULL = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
<line x1="8" y1="70" x2="88" y2="70" stroke="#9ca3af" stroke-width="3" stroke-dasharray="6 5"/>
<text x="36" y="70" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="70" fill="#1a9a9a">X</text>
<text x="76" y="90" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="38" fill="#f59e0b">2</text>
<path d="M76 14 L76 36 M68 28 L76 37 L84 28" fill="none" stroke="#f59e0b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
'''
SVG_SMALL = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="16" height="16">
<text x="38" y="76" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="84" fill="#1a9a9a">X</text>
<text x="80" y="94" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="50" fill="#f59e0b">2</text>
</svg>
'''
open(os.path.join(OUT, 'icon.svg'), 'w', encoding='utf-8').write(SVG_FULL)
open(os.path.join(OUT, 'icon-small.svg'), 'w', encoding='utf-8').write(SVG_SMALL)

# preview sheet on light and dark backgrounds
sheet = Image.new('RGBA', (2 * 300, 140), (0, 0, 0, 0))
for col, bg in enumerate([(244, 244, 242, 255), (38, 38, 38, 255)]):
    panel = Image.new('RGBA', (300, 140), bg)
    x = 12
    for n in ('icon16.png', 'icon32.png', 'icon48.png', 'icon96.png'):
        ic = Image.open(os.path.join(OUT, n)); panel.alpha_composite(ic, (x, 120 - ic.height)); x += ic.width + 18
    sheet.alpha_composite(panel, (col * 300, 0))
sheet.save(os.path.join(OUT, '..', '..', 'docs', 'icon-preview.png'))
print(sorted(os.listdir(OUT)))
