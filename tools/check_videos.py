#!/usr/bin/env python3
"""Find trailers and score tracks that YouTube has taken down.

    python tools/check_videos.py                 # print a report
    python tools/check_videos.py --report r.md   # also write dead videos to r.md

YouTube serves a thumbnail for every video that exists and a 404 once a video is
deleted or private. That works without a key and isn't rate limited the way the
main site is. It does not detect videos that only refuse to play when embedded.

Exit code: 0 checked (dead videos or not), 2 could not get a reliable answer.
Needs PyYAML.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re
import sys
import time
import urllib.error
import urllib.request
import yaml

ROOT = Path(__file__).resolve().parents[1]
ID_RE = re.compile(r"[A-Za-z0-9_-]{11}")


def videos():
    """Yield (review file name, film, what it is, video id)."""
    for path in sorted((ROOT / "_posts").glob("*.md")):
        match = re.match(r"^---\s*\n(.*?)\n---(?:\s*\n|$)", path.read_text(encoding="utf-8-sig"), re.S)
        if not match:
            continue
        fm = yaml.safe_load(match[1])
        if fm.get("trailer"):
            yield path.name, str(fm.get("title")), "Trailer", str(fm["trailer"])
        for track in fm.get("tracks") or []:
            if track.get("youtube"):
                yield path.name, str(fm.get("title")), str(track.get("title")), str(track["youtube"])


def status(video):
    """'ok', 'dead' or 'unknown'. A 404 is confirmed with a second request."""
    if not ID_RE.fullmatch(video):
        return "dead"
    misses = 0
    for attempt in range(3):
        try:
            with urllib.request.urlopen(f"https://i.ytimg.com/vi/{video}/mqdefault.jpg", timeout=15):
                return "ok"
        except urllib.error.HTTPError as error:
            if error.code == 404:
                misses += 1
                if misses == 2:
                    return "dead"
        except (urllib.error.URLError, OSError):
            pass
        time.sleep(1 + attempt)
    return "unknown"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    items = list(videos())
    ids = sorted({item[3] for item in items})
    with ThreadPoolExecutor(8) as pool:
        result = dict(zip(ids, pool.map(status, ids)))
    dead = [item for item in items if result[item[3]] == "dead"]
    unknown = [video for video in ids if result[video] == "unknown"]
    print(f"{len(ids)} videos: {len(ids) - len(unknown) - len({d[3] for d in dead})} ok, "
          f"{len({d[3] for d in dead})} dead, {len(unknown)} unknown")
    lines = [f"- **{film}** ({name}): {what} `{video}`" for name, film, what, video in dead]
    print("\n".join(lines))
    # Many failures at once means YouTube or the network, not the library.
    if len(unknown) > len(ids) * 0.05 or len(dead) > len(ids) * 0.25:
        print("Too many failures to trust this run.", file=sys.stderr)
        return 2
    if args.report:
        args.report.write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
