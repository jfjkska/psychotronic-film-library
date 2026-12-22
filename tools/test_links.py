"""Check local links and fragment targets in a built Jekyll site."""
from html.parser import HTMLParser
from pathlib import Path
import sys
from urllib.parse import unquote, urljoin, urlsplit

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else "_site").resolve()
ORIGIN = "https://psychotronicfilmlibrary.com/"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.links = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id"):
            self.ids.add(attrs["id"])
        if tag == "a" and attrs.get("name"):
            self.ids.add(attrs["name"])
        for key in ("href", "src", "data-src", "poster"):
            if attrs.get(key):
                self.links.append((self.getpos()[0], attrs[key]))


pages = {path: Page(path) for path in ROOT.rglob("*.html")}
if ROOT / "index.html" not in pages:
    sys.exit("Missing homepage")
errors = []
for path, page in pages.items():
    source = path.relative_to(ROOT)
    for line, href in page.links:
        url = urlsplit(urljoin(ORIGIN + str(source), href))
        if url.hostname != urlsplit(ORIGIN).hostname:
            continue
        target = ROOT / unquote(url.path).lstrip("/")
        if target.is_dir():
            target /= "index.html"
        fragment = unquote(url.fragment)
        if not target.is_file() or (fragment and target in pages and fragment not in pages[target].ids):
            errors.append(f"{source}:{line}: broken link {href}")
if errors:
    sys.exit("\n".join(errors))
print(f"PASS: local files and fragments across {len(pages)} pages")
