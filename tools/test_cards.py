"""Exercise card updates without changing real reviews or contacting TMDB."""
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from PIL import Image

generator = Path(__file__).with_name("make_cards.py").resolve()
with TemporaryDirectory() as tmp:
    root = Path(tmp)
    post = root / "_posts/2026-01-01-example.md"
    poster = root / "poster.jpg"
    card = root / "assets/img/cards/example.jpg"
    post.parent.mkdir()
    post.write_text("---\ntitle: Example\nrating: 2\nposter: /poster.jpg\n---\nReview.\n")
    Image.new("RGB", (200, 300), "red").save(poster)

    def generate():
        subprocess.run([sys.executable, generator], cwd=root, check=True)
        return card.read_bytes()

    first = generate()
    assert "image: /assets/img/cards/example.jpg" in post.read_text()
    before = card.stat().st_mtime_ns
    assert generate() == first and card.stat().st_mtime_ns == before
    post.write_text(post.read_text().replace("rating: 2", "rating: 4"))
    second = generate()
    assert second != first, "Stale rating"
    Image.new("RGB", (200, 300), "blue").save(poster)
    assert generate() != second, "Stale poster"
    print("PASS: card creation, unchanged inputs, rating and poster updates")
