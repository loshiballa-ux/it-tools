#!/usr/bin/env python3
"""Merge many free iptv-org playlists into one short playlist: iptv/my-tv.m3u.

Settings (which lists, which groups, favourites, how many per group) are in
iptv/config.json. For every group the script:
  - puts your favourites first (taken from any of the lists),
  - fills up with the best other channels of that category, your countries first,
  - tests every stream and keeps only ones that work (best resolution first),
  - never shows the same channel twice.

Paid TV and streams marked [Not 24/7] / [Geo-blocked] are dropped.

    python3 iptv/build_playlist.py
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from filter_playlist import BAD_TAGS, Entry, check, fetch, norm, parse_m3u  # noqa: E402

HERE = Path(__file__).resolve().parent


def country(e: Entry) -> str:
    m = re.search(r"\.([a-z]{2,3})(?:@|$)", e.attrs.get("tvg-id", "").lower())
    return m.group(1) if m else e.attrs.get("tvg-country", "").lower()[:2]


def categories(e: Entry) -> set[str]:
    return {c.strip().lower() for c in e.attrs.get("group-title", "").split(";") if c.strip()}


def load(config: dict) -> list[Entry]:
    entries: list[Entry] = []
    for src in config["sources"]:
        try:
            part = parse_m3u(fetch(src, 60, limit=50_000_000)[2])
            for e in part:
                e.source = src
            entries += part
            print(f"loaded {len(part):5} streams from {src}")
        except Exception as exc:
            print(f"could not load {src}: {exc}", file=sys.stderr)
    return entries


def first_working(streams: list[Entry], timeout: float, allow_blocked: bool) -> Entry | None:
    """Try a channel's streams, best resolution first; return the first one that plays."""
    blocked = None
    for s in streams:
        r = check(s, timeout)
        if r.ok:
            return r
        if r.blocked and blocked is None:
            blocked = r
    # A favourite that refuses only our test server (403) is kept: it is often a
    # country block, and it may well play where you are (e.g. in Europe).
    return blocked if allow_blocked else None


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--config", default=str(HERE / "config.json"))
    ap.add_argument("--out", default=str(HERE / "my-tv.m3u"))
    ap.add_argument("--timeout", type=float, default=10)
    ap.add_argument("--workers", type=int, default=30)
    ap.add_argument("--no-check", action="store_true", help="Skip the online test")
    args = ap.parse_args()

    config = json.loads(Path(args.config).read_text(encoding="utf-8"))
    exclude = [re.compile(x, re.I) for x in config.get("exclude", [])]

    entries = load(config)
    if not entries:
        print("no streams loaded, nothing written", file=sys.stderr)
        return 1

    # Clean up: no part-time, geo-tagged, paid or duplicate streams.
    seen: set[str] = set()
    pool: dict[str, list[Entry]] = {}
    for e in entries:
        if BAD_TAGS.search(e.name) or any(x.search(e.clean_name) for x in exclude):
            continue
        if e.url in seen:
            continue
        seen.add(e.url)
        pool.setdefault(e.key, []).append(e)
    for streams in pool.values():
        streams.sort(key=lambda s: -s.height)
    print(f"{len(entries)} streams loaded, {len(pool)} different channels after cleanup")

    by_name: dict[str, list[str]] = {}
    for key, streams in pool.items():
        for s in streams:
            n = norm(s.clean_name)
            for variant in {n, re.sub(r"hd$", "", n)}:
                if key not in by_name.setdefault(variant, []):
                    by_name[variant].append(key)
        base = key.split(".")[0] if "@" not in key else ""
        if key not in by_name.setdefault(base, []):
            by_name[base].append(key)

    used: set[str] = set()
    output: list[tuple[str, Entry]] = []

    for group in config["groups"]:
        name, limit = group["name"], group.get("max", 20)
        cats = {c.lower() for c in group.get("categories", [])}
        prefer = group.get("countries", [])
        only = group.get("only_countries", False)
        srcs = set(group.get("sources", []))

        # (streams, is_favourite) in the order we want them
        candidates: list[tuple[list[Entry], bool]] = []
        taken: set[str] = set(used)
        for fav in group.get("favorites", []):
            keys = [k for k in by_name.get(norm(fav), []) if k not in taken]
            # Same name in several countries (e.g. "Nova"): keep your countries' one.
            local = [k for k in keys if country(pool[k][0]) in prefer]
            if local or only:
                keys = local
            if not keys:
                continue
            taken.update(keys)
            streams = sorted((s for k in keys for s in pool[k]), key=lambda s: -s.height)
            candidates.append((streams, True))

        def rank(key: str):
            s = pool[key][0]
            c = country(s)
            return (prefer.index(c) if c in prefer else len(prefer), -s.height, s.clean_name.lower())

        rest = []
        for key, streams in pool.items():
            if key in taken:
                continue
            s = streams[0]
            if only and country(s) not in prefer:
                continue
            if (cats and any(categories(x) & cats for x in streams)) or any(
                getattr(x, "source", "") in srcs for x in streams
            ):
                rest.append(key)
        candidates += [(pool[k], False) for k in sorted(rest, key=rank)]

        # Test in batches until the group is full, keeping the order above.
        chosen: list[Entry] = []
        with ThreadPoolExecutor(max_workers=args.workers) as ex:
            for i in range(0, len(candidates), args.workers):
                batch = candidates[i : i + args.workers]
                if args.no_check:
                    results = [streams[0] for streams, _ in batch]
                else:
                    results = list(ex.map(lambda c: first_working(c[0], args.timeout, c[1]), batch))
                for r in results:
                    if r is not None and len(chosen) < limit and r.key not in used:
                        chosen.append(r)
                        used.add(r.key)
                if len(chosen) >= limit:
                    break

        print(f"\n[{name}] {len(chosen)} channels (from {len(candidates)} candidates)")
        for e in chosen:
            note = " (refused our test server - may be country-locked)" if e.blocked else ""
            print(f"  {e.clean_name:40} {country(e) or '--':3} {e.height or '?':>5}p{note}")
        output += [(name, e) for e in chosen]

    lines = ["#EXTM3U"]
    for group_name, e in output:
        head = re.sub(r'\s*group-title="[^"]*"', "", e.extinf.rsplit(",", 1)[0])
        label = e.clean_name + (f" ({e.height}p)" if e.height else "")
        lines.append(f'{head} group-title="{group_name}",{label}')
        lines += e.extra
        lines.append(e.url)
    Path(args.out).write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"\nwrote {len(output)} channels to {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
