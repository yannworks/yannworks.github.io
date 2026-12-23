"""Makes the sharing picture and the icon's PNG files again from the real page.

    npm run build && npm run share

Writes public/og.png (1200 x 630: the built page at rest under scripts/share.css), and
public/favicon-32.png and public/apple-touch-icon.png (180 x 180) from public/favicon.svg,
the only icon drawn by hand. Run it whenever the drawing, the colors or the words change,
then commit the files. Needs Playwright for Python and its headless Chromium.
"""
import functools
import http.server
import re
import threading
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    handler = functools.partial(Quiet, directory=str(ROOT / "dist"))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    icon = (PUBLIC / "favicon.svg").read_text()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        # Less motion: no opening, the page is at rest from the first frame.
        page = browser.new_page(viewport={"width": 1200, "height": 630}, reduced_motion="reduce")
        # The globe shows where it's night right now: early afternoon in France, always.
        page.clock.set_fixed_time(datetime(2026, 12, 23, 13, 0, tzinfo=timezone.utc))
        page.goto(f"http://127.0.0.1:{server.server_address[1]}/")
        page.add_style_tag(path=str(ROOT / "scripts/share.css"))
        page.evaluate("document.fonts.ready.then(() => 1)")
        page.wait_for_timeout(500)
        page.screenshot(path=str(PUBLIC / "og.png"))
        # A phone rounds the corners itself: its icon fills the square.
        square = re.sub(r'(<rect[^>]*?) rx="[\d.]+"', r"\1", icon, count=1)
        for size, name, svg in [(32, "favicon-32.png", icon), (180, "apple-touch-icon.png", square)]:
            page.set_viewport_size({"width": size, "height": size})
            page.set_content(f"<style>html,body{{margin:0;background:transparent}}svg{{display:block;width:{size}px;height:{size}px}}</style>{svg}")
            page.screenshot(path=str(PUBLIC / name), omit_background=True)
        browser.close()
    server.shutdown()
    print("wrote og.png, favicon-32.png, apple-touch-icon.png")


main()
