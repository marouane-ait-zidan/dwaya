"""Draws the app icons from one shape. Run: python3 scripts/icons.py (needs playwright)."""
from playwright.sync_api import sync_playwright

PILL = '''<g transform="rotate(-40 512 512)">
<path d="M512 332h190a180 180 0 010 360H512z" fill="#fff" stroke="{line}" stroke-width="34"/>
<path d="M512 332H322a180 180 0 000 360h190z" fill="{fill}" stroke="{line}" stroke-width="34"/>
<path d="M330 420h96" stroke="#CFF3DD" stroke-width="44" stroke-linecap="round"/></g>'''
art = '<circle cx="512" cy="512" r="430" fill="#FFE9B5"/>' + PILL.format(fill="#1E9A5C", line="#07502D")
white = '''<g transform="rotate(-40 48 48)" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round">
<path d="M48 30h20a18 18 0 010 36H48z"/><path d="M48 30H28a18 18 0 000 36h20z" fill="#fff"/></g>'''
shots = [
    ("icon", 1024, f'<rect width="1024" height="1024" fill="#FFD97F"/>{art}', 1024),
    ("icon-foreground", 1024, f'<g transform="translate(174 174) scale(.66)">{art}</g>', 1024),
    ("notification", 96, white, 96),
    ("favicon", 48, art, 1024),
]
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    for name, px, body, box in shots:
        page = b.new_page(viewport={"width": px, "height": px})
        page.set_content(f'<style>*{{margin:0}}svg{{display:block}}</style><svg width="{px}" height="{px}" viewBox="0 0 {box} {box}">{body}</svg>')
        page.screenshot(path=f"assets/{name}.png", omit_background=True)
    b.close()
