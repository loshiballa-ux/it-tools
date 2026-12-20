# Prompt to continue this IPTV project with another AI

Copy everything below the line into the other AI.

---

I have an IPTV playlist project on GitHub and I want you to continue it and improve it.

## The project as it is now

- Repo: `https://github.com/loshiballa-ux/it-tools` (public), branch `claude/intelligent-pasteur-3u4qmo`, folder `iptv/`.
- I watch it on my TV through **iptv.app** (I put the playlist link in the **URL** field on https://iptv.app/mylist/ with my TV's MAC address and press Send). The TV app plays `http://` and `https://` streams.
- My playlist link (what I give iptv.app):
  `https://raw.githubusercontent.com/loshiballa-ux/it-tools/claude/intelligent-pasteur-3u4qmo/iptv/my-tv.m3u`

Files in `iptv/`:
- `build_playlist.py`: the main script (Python standard library only). It downloads several M3U lists, removes duplicates, streams tagged `[Not 24/7]` or `[Geo-blocked]`, and channels matching the `exclude` list. It then tests every stream: the playlist must load and contain video segments, and for master playlists it reads the real resolution of the best variant. For each group it puts my `favorites` first and fills up with the best other working channels (my countries first, then highest resolution). No channel appears twice. Favourites that answer HTTP 403/451 are kept, because the test server is in the US and they may only be blocked outside their own country. The output is `my-tv.m3u` with `group-title` set to the group name.
- `config.json`: all the settings: `sources` (list URLs), `exclude` (regex), and `groups` (name, categories, countries, only_countries, favorites, max, sources).
- `filter_playlist.py`: the older Albanian-only filter (writes `albanian-tv.m3u` from `channels.txt`). `build_playlist.py` imports its helpers (`Entry`, `parse_m3u`, `check`, `fetch`, `norm`).
- `.github/workflows/iptv-playlist.yml`: GitHub Action. It runs daily at 04:17 UTC (only once the workflow is on the default branch), on manual dispatch, and on every push that changes these files. It runs both scripts and commits the updated `.m3u` files.

The current sources are all from iptv-org: `languages/sqi`, `countries/it`, `uk`, `de`, `cz`, and `categories/sports`, `news`, `movies`. That's about 3,500 streams, and the output is 88 working channels in 5 groups: "Free TV - Big Matches", "Sports", "News", "Movies", "Shqip".

## What I want now

1. **Better channel choice.** Pick only the well-known, highly rated channels, not obscure ones. In each group, rank by how famous the channel is, not only by resolution. Keep each group short (about 15-20).
2. **More Albanian channels:** add **Top Channel** and **TV Klan**, plus others such as RTSH 1/2/3, Vizion Plus, A2 CNN, News 24, Ora News, Report TV, Syri, Euronews Albania, ABC News Albania, RTK 1-4, Klan Kosova, Kanal 10, T7, Kohavision and RTV21. Search for working, free sources for them, such as the broadcaster's own website or app, or another public GitHub list.
3. **More free live TV from around the world:** add more public GitHub playlist sources besides iptv-org, for example Free-TV/IPTV and Pluto TV / Samsung TV Plus / Plex / Rakuten TV (FAST channel) lists. Merge them, remove duplicates across sources, and keep only the best working stream per channel.
4. **Live sports:** as many live sports channels as possible for Italy, the UK, Germany, the Czech Republic and Albania. Include free-to-air channels that show live football (Rai, Mediaset, BBC, ITV, ZDF, ARD, ČT, Nova, RTSH), plus official free sports channels and club channels.
5. **Keep everything automatic:** the daily GitHub Action must keep testing streams, dropping dead ones and updating the same playlist link, so I never have to send the link to iptv.app again.
6. **Optional:** a Cloudflare Worker that gives me a short link redirecting to the playlist file.
7. When you're done, tell me the final link, the channel list per group, and how to change favourites in `config.json`.

Note from the previous assistant: it only added free, legal sources and excluded paid channels (Sky Sport, DAZN, beIN, ESPN, Eurosport, HBO, Sky Cinema, etc.) with the `exclude` list in `config.json`. Top Channel and TV Klan were not added because it found no free, official stream for them in the free lists.
