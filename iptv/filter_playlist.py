#!/usr/bin/env python3
"""Build a smaller, cleaner IPTV playlist from iptv-org sources.

What it does:
  1. Downloads one or more M3U playlists (by default the Albanian-language list).
  2. Drops streams marked [Not 24/7] or [Geo-blocked], and anything in the blocklist.
  3. Tests every stream: it must answer, be a real HLS playlist, and have video segments.
  4. Keeps only ONE stream per channel: the highest resolution that works,
     and the fastest one if several have the same resolution.
  5. Optionally keeps only the channels you list in channels.txt, in your order.
  6. Writes the result to albanian-best.m3u (with --web: only streams a website
     player such as iptv.app can play, i.e. https and CORS allowed).

Only the Python standard library is used, so no install is needed:
    python3 iptv/filter_playlist.py
"""

from __future__ import annotations

import argparse
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import urljoin

HERE = Path(__file__).resolve().parent

DEFAULT_SOURCES = [
    "https://iptv-org.github.io/iptv/languages/sqi.m3u",
]
# Used only if every source above fails to download.
FALLBACK_SOURCES = [
    "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/al.m3u",
    "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/xk.m3u",
]

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0 Safari/537.36"
)
BAD_TAGS = re.compile(r"\[(not 24/7|geo-blocked)\]|Ⓖ", re.I)  # Ⓖ = geo-blocked in Free-TV lists
SYMBOLS = re.compile(r"[\u24b6-\u24cf]")  # Free-TV marks like Ⓢ Ⓣ Ⓨ
RES_RE = re.compile(r"\((\d{3,4})p\)")
ATTR_RE = re.compile(r'([\w-]+)="([^"]*)"')


@dataclass
class Entry:
    extinf: str
    url: str
    extra: list[str] = field(default_factory=list)  # e.g. #EXTVLCOPT lines
    name: str = ""
    attrs: dict[str, str] = field(default_factory=dict)
    height: int = 0
    ok: bool = False
    latency: float = 99.0
    web_ok: bool = False  # https + allowed to play inside a website (CORS)
    blocked: bool = False  # server refused us (403/451): often only a country block

    @property
    def key(self) -> str:
        """Same channel = same tvg-id (ignoring @SD/@HD) or same clean name.
        Other feeds (e.g. BBCNews.uk@Africa, DW.de@Russian) count as different channels."""
        base, _, feed = self.attrs.get("tvg-id", "").strip().lower().partition("@")
        if feed and not re.fullmatch(r"sd|hd|fhd|uhd|4k|\d+p", feed):
            base += "@" + feed
        return base or norm(self.name)

    @property
    def clean_name(self) -> str:
        n = RES_RE.sub("", self.name)
        n = re.sub(r"\[[^\]]*\]", "", n)
        n = SYMBOLS.sub("", n)
        return re.sub(r"\s+", " ", n).strip()


def norm(text: str) -> str:
    text = RES_RE.sub("", text)
    text = re.sub(r"\[[^\]]*\]", "", text)
    return re.sub(r"[^a-z0-9ë]+", "", text.lower())


def fetch(url: str, timeout: float, limit: int = 512_000, headers=None):
    """Return (status, final_url, body_text, response_headers)."""
    h = {"User-Agent": USER_AGENT}
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        body = resp.read(limit).decode("utf-8", "replace")
        return resp.status, resp.geturl(), body, resp.headers


def parse_m3u(text: str) -> list[Entry]:
    entries: list[Entry] = []
    extinf, extra = None, []
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#EXTM3U"):
            continue
        if line.startswith("#EXTINF"):
            extinf, extra = line, []
        elif line.startswith("#"):
            if extinf:
                extra.append(line)
        elif extinf:
            e = Entry(extinf=extinf, url=line, extra=extra)
            e.name = extinf.rsplit(",", 1)[-1].strip()
            e.attrs = dict(ATTR_RE.findall(extinf.split(",", 1)[0]))
            m = RES_RE.search(e.name)
            e.height = int(m.group(1)) if m else 0
            entries.append(e)
            extinf, extra = None, []
    return entries


def stream_headers(e: Entry) -> dict[str, str]:
    """Respect user-agent / referrer the playlist asks for."""
    h: dict[str, str] = {}
    for line in e.extra:
        if "http-user-agent=" in line:
            h["User-Agent"] = line.split("=", 1)[1]
        elif "http-referrer=" in line:
            h["Referer"] = line.split("=", 1)[1]
    if e.attrs.get("user-agent"):
        h["User-Agent"] = e.attrs["user-agent"]
    if e.attrs.get("http-referrer"):
        h["Referer"] = e.attrs["http-referrer"]
    return h


def check(e: Entry, timeout: float) -> Entry:
    """Test the stream; for http:// links, first try the same link over https://."""
    if e.url.startswith("http://"):
        secure = Entry(extinf=e.extinf, url="https://" + e.url[7:], extra=e.extra,
                       name=e.name, attrs=e.attrs, height=e.height)
        check_one(secure, timeout)
        if secure.ok:
            return secure
    return check_one(e, timeout)


def web_allowed(h) -> bool:
    return h.get("Access-Control-Allow-Origin", "").strip() in ("*", "https://iptv.app")


def check_one(e: Entry, timeout: float) -> Entry:
    """A stream is OK if its playlist loads and contains (or leads to) media segments."""
    headers = dict(stream_headers(e), Origin="https://iptv.app")
    try:
        start = time.monotonic()
        status, final, body, rh = fetch(e.url, timeout, headers=headers)
        cors = web_allowed(rh)
        e.latency = time.monotonic() - start
        if status != 200 or "#EXTM3U" not in body[:200]:
            return e
        if "#EXT-X-STREAM-INF" in body:
            # Master playlist: read the best variant's real height, then test that variant.
            best_h, best_url, next_is_url, cur_h = 0, None, False, 0
            for line in body.splitlines():
                line = line.strip()
                if line.startswith("#EXT-X-STREAM-INF"):
                    m = re.search(r"RESOLUTION=\d+x(\d+)", line)
                    cur_h, next_is_url = (int(m.group(1)) if m else 0), True
                elif next_is_url and line and not line.startswith("#"):
                    if best_url is None or cur_h > best_h:
                        best_h, best_url = cur_h, urljoin(final, line)
                    next_is_url = False
            if not best_url:
                return e
            if best_h:
                e.height = best_h
            status, final, body, rh = fetch(best_url, timeout, headers=headers)
            cors = cors and web_allowed(rh)
            if status != 200:
                return e
        e.ok = "#EXTINF" in body or "#EXT-X-TARGETDURATION" in body
        e.web_ok = e.ok and cors and final.startswith("https://")
    except urllib.error.HTTPError as exc:
        e.ok = False
        e.blocked = exc.code in (401, 403, 451)
    except Exception:
        e.ok = False
    return e


def read_list(path: Path) -> list[str]:
    if not path.exists():
        return []
    return [
        line.strip()
        for line in path.read_text(encoding="utf-8").splitlines()
        if line.strip() and not line.strip().startswith("#")
    ]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--source", action="append", help="M3U URL (repeatable). Default: iptv-org Albanian list")
    ap.add_argument("--out", default=str(HERE / "albanian-best.m3u"))
    ap.add_argument("--channels", default=str(HERE / "channels.txt"),
                    help="Keep only these channels, in this order (empty/missing file = keep all working)")
    ap.add_argument("--blocklist", default=str(HERE / "blocklist.txt"))
    ap.add_argument("--min-height", type=int, default=0, help="Drop streams below this resolution, e.g. 480")
    ap.add_argument("--timeout", type=float, default=10)
    ap.add_argument("--workers", type=int, default=20)
    ap.add_argument("--keep-not-247", action="store_true", help="Keep [Not 24/7] / [Geo-blocked] streams")
    ap.add_argument("--no-check", action="store_true", help="Skip the online test (only dedupe/filter)")
    ap.add_argument("--web", action="store_true",
                    help="Keep only streams a website player (like iptv.app) can play: https + CORS")
    args = ap.parse_args()

    # 1. Download
    entries: list[Entry] = []
    for src in args.source or DEFAULT_SOURCES:
        try:
            text = fetch(src, 30, limit=20_000_000)[2]
            entries += parse_m3u(text)
            print(f"loaded {src}")
        except Exception as exc:
            print(f"could not load {src}: {exc}", file=sys.stderr)
    if not entries and not args.source:
        for src in FALLBACK_SOURCES:
            try:
                text = fetch(src, 30, limit=20_000_000)[2]
                entries += parse_m3u(text)
                print(f"loaded fallback {src}")
            except Exception as exc:
                print(f"could not load {src}: {exc}", file=sys.stderr)
    if not entries:
        print("no streams loaded, nothing written", file=sys.stderr)
        return 1
    print(f"{len(entries)} streams in source")

    # 2. Static filters
    blocked = {norm(b) for b in read_list(Path(args.blocklist))}
    entries = [e for e in entries if args.keep_not_247 or not BAD_TAGS.search(e.name)]
    entries = [e for e in entries if norm(e.name) not in blocked and e.key not in blocked]
    seen_urls: set[str] = set()
    entries = [e for e in entries if not (e.url in seen_urls or seen_urls.add(e.url))]

    wanted = read_list(Path(args.channels))
    wanted_keys = [norm(w) for w in wanted]
    if wanted_keys:
        entries = [e for e in entries if norm(e.name) in wanted_keys or e.key in wanted_keys]
    print(f"{len(entries)} streams after filters")

    # 3. Online test
    if args.no_check:
        for e in entries:
            e.ok = e.web_ok = True
    else:
        with ThreadPoolExecutor(max_workers=args.workers) as pool:
            entries = list(pool.map(lambda e: check(e, args.timeout), entries))
    working = [e for e in entries if e.ok and e.height >= args.min_height and (e.web_ok or not args.web)]
    print(f"{len(working)} streams working")

    # 4. One best stream per channel
    best: dict[str, Entry] = {}
    for e in working:
        cur = best.get(e.key)
        if cur is None or (e.height, -e.latency) > (cur.height, -cur.latency):
            best[e.key] = e

    # 5. Order: your channels.txt order first, otherwise by group then name
    def sort_key(e: Entry):
        for i, w in enumerate(wanted_keys):
            if w in (norm(e.name), e.key):
                return (i, "", "")
        return (len(wanted_keys), e.attrs.get("group-title", "zzz"), e.clean_name.lower())

    final = sorted(best.values(), key=sort_key)

    # 6. Write
    lines = ["#EXTM3U"]
    for e in final:
        label = e.clean_name + (f" ({e.height}p)" if e.height else "")
        lines.append(e.extinf.rsplit(",", 1)[0] + "," + label)
        lines += e.extra
        lines.append(e.url)
    Path(args.out).write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"wrote {len(final)} channels to {args.out}")
    for e in final:
        print(f"  {e.clean_name:35} {e.height or '?':>5}p  {e.latency:.1f}s  {'web-ok' if e.web_ok else 'apps only'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
