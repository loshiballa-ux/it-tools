// Prediction markets (Polymarket + Kalshi): public market data, read-only, shown with the source and the time it was read.
// Dekrozo never places orders or links accounts; this is a window on what those markets price, for learning.
const PM = 'https://gamma-api.polymarket.com';
const PM_DATA = 'https://data-api.polymarket.com';
const KS = 'https://api.elections.kalshi.com/trade-api/v2';
const TTL = 5 * 60e3;
const mem = new Map(); // key -> { t, v }
const inflight = new Map(); // key -> refresh already running
const lastErr = {}; // source -> last error text (for /api/markets/health)

async function getJson(url) {
  const r = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'Dekrozo/1.0 (+https://dekrozo.com)' } });
  if (!r.ok) {
    throw new Error(`HTTP ${r.status}`);
  }
  return r.json();
}
// fresh for 5 minutes; if the source fails (rate limit, outage) serve the last good copy for up to a day
async function cached(key, ctx, producer, ttl = TTL) {
  const hit = mem.get(key);
  if (hit && Date.now() - hit.t < ttl) {
    return hit.v;
  }
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const req = new Request(`https://dekrozo.com/__pm/${encodeURIComponent(key)}`);
  let stored = null;
  if (cache) {
    try {
      const r = await cache.match(req);
      stored = r ? await r.json() : null;
    }
    catch {}
    if (stored && Date.now() - stored.t < ttl) {
      mem.set(key, stored);
      return stored.v;
    }
  }
  const stale = hit || stored;
  const refresh = async () => {
    const v = await producer();
    const rec = { t: Date.now(), v };
    mem.set(key, rec);
    if (cache) {
      await cache.put(req, new Response(JSON.stringify(rec), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400' } }));
    }
    return v;
  };
  // A copy under a day old is served at once and refreshed in the background, so a slow source never blanks the page
  if (stale && Date.now() - stale.t < 86400e3) {
    if (!inflight.has(key)) {
      inflight.set(key, true);
      ctx.waitUntil(refresh().catch(() => {}).finally(() => inflight.delete(key)));
    }
    return stale.v;
  }
  try {
    const v = await producer();
    const rec = { t: Date.now(), v };
    mem.set(key, rec);
    if (cache) {
      ctx.waitUntil(cache.put(req, new Response(JSON.stringify(rec), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400' } })));
    }
    return v;
  }
  catch (e) {
    const old = hit || stored;
    if (old && Date.now() - old.t < 86400e3) {
      return old.v;
    }
    throw e;
  }
}

const CATS = [
  ['sport', /sport|nba|nfl|nhl|mlb|soccer|football|tennis|golf|ufc|f1|esport|cricket|baseball|basketball|hockey|cfb|ncaa|boxing|games/i],
  ['crypto', /crypto|bitcoin|ethereum|btc|eth|solana|token|defi/i],
  ['economy', /econom|financ|fed\b|fomc|interest rate|inflation|cpi|stock|nasdaq|s&p|companies|business|earnings|ipo|commodit/i],
  ['politics', /politic|election|trump|congress|senate|president|government|mayor|vote/i],
  ['tech', /tech|science|ai\b|artificial|openai|space|spacex|elon|apple|google/i],
  ['culture', /culture|entertain|movie|music|award|oscar|grammy|celebrit|tv|netflix|marvel|avengers|youtube|tiktok/i],
  ['world', /world|geopolit|war|ukraine|russia|israel|china|iran|middle east|europe/i],
  ['weather', /climate|weather|temperature|hurricane|snow/i],
];
export const catOf = (...labels) => {
  const s = labels.filter(Boolean).join(' ');
  return (CATS.find(([, re]) => re.test(s)) || ['other'])[0];
};
const num = v => (v === null || v === undefined || v === '' ? null : Number(v));
const arr = v => {
  try {
    return Array.isArray(v) ? v : JSON.parse(v || '[]');
  }
  catch {
    return [];
  }
};
const r3 = x => Math.round(x * 1000) / 1000;

// ---- Polymarket
export function normPoly(e) {
  const open = (e.markets || []).filter(m => !m.closed && m.active !== false && arr(m.outcomePrices).length);
  if (!open.length) {
    return null;
  }
  const labels = (e.tags || []).map(t => t.label);
  const main = open.find(m => !m.groupItemTitle) || (open.length === 1 ? open[0] : null);
  let outcomes;
  let change = null;
  let hist = '';
  if (main) {
    const names = arr(main.outcomes);
    const prices = arr(main.outcomePrices).map(Number);
    const toks = arr(main.clobTokenIds);
    outcomes = names.map((n, i) => ({ name: String(n), p: r3(prices[i] || 0), h: toks[i] || '' }));
    change = num(main.oneDayPriceChange);
    hist = toks[0] || '';
  }
  else {
    outcomes = open.map((m) => {
      const p = Number(arr(m.outcomePrices)[0] || 0);
      return { name: String(m.groupItemTitle || m.question || ''), p: r3(p), h: arr(m.clobTokenIds)[0] || '', ch: num(m.oneDayPriceChange) };
    }).filter(o => o.p >= 0.003).sort((a, b) => b.p - a.p);
    if (!outcomes.length) {
      return null;
    }
    change = outcomes[0].ch ?? null;
    hist = outcomes[0].h;
  }
  if (!outcomes.length || outcomes[0].p >= 0.998 || (main && Math.max(...outcomes.map(o => o.p)) >= 0.998)) {
    return null; // already decided, waiting for settlement
  }
  return {
    src: 'polymarket',
    id: `pm_${e.id}`,
    title: String(e.title || main?.question || ''),
    desc: String(e.description || '').slice(0, 900),
    cat: catOf(...labels, e.title),
    tags: labels.slice(0, 4),
    image: e.icon || e.image || '',
    outcomes: outcomes.slice(0, 12),
    more: Math.max(0, outcomes.length - 12),
    multi: !main,
    vol24: Math.round(num(e.volume24hr) || 0),
    vol: Math.round(num(e.volume) || 0),
    liq: Math.round(num(e.liquidity) || 0),
    unit: 'usd',
    end: e.endDate || null,
    start: e.startDate || null,
    change: change === null ? null : r3(change),
    hist,
    url: `https://polymarket.com/event/${e.slug}`,
  };
}
// The /events feed nests every market of an event (a single NBA game can carry 500+ props, ~17 MB for 150 events),
// which is too heavy for a Worker. The flat /markets feed (100 per page, ~0.8 MB) is grouped back into events here.
export function groupPolyMarkets(markets) {
  const byEvent = new Map();
  for (const m of markets) {
    const e = (m.events || [])[0];
    if (!e || !e.id) {
      continue;
    }
    if (!byEvent.has(e.id)) {
      const series = (e.series || [])[0];
      const tags = [series?.title, e.seriesSlug, (e.gameId || m.sportsMarketType || m.gameStartTime) ? 'Sports' : ''].filter(Boolean).map(label => ({ label: String(label) }));
      byEvent.set(e.id, { ...e, icon: e.icon || m.icon, image: e.image || m.image, tags, markets: [] });
    }
    byEvent.get(e.id).markets.push(m);
  }
  // A "who wins" event (one winner among many) is only shown when its outcomes here cover most of the probability:
  // a partial list would put minor candidates on top.
  return [...byEvent.values()].filter((e) => {
    if (!(e.negRisk || e.enableNegRisk) || e.markets.length < 2) {
      return true;
    }
    const sum = e.markets.reduce((t, m) => t + (Number(arr(m.outcomePrices)[0]) || 0), 0);
    return sum >= 0.85;
  });
}
async function polyList(ctx) {
  return cached('pm/list', ctx, async () => {
    const pages = await Promise.all([0, 100, 200].map(off => getJson(`${PM}/markets?active=true&closed=false&archived=false&order=volume24hr&ascending=false&limit=100&offset=${off}`).catch(() => [])));
    const flat = pages.flatMap(d => (Array.isArray(d) ? d : []));
    if (!flat.length) {
      throw new Error('polymarket empty');
    }
    return groupPolyMarkets(flat).map(normPoly).filter(Boolean).sort((a, b) => b.vol24 - a.vol24);
  });
}

// ---- Kalshi
const kPrice = (m) => {
  const last = num(m.last_price_dollars);
  const bid = num(m.yes_bid_dollars);
  const ask = num(m.yes_ask_dollars);
  if (bid !== null && ask !== null && ask > 0 && ask - bid <= 0.1) {
    return (bid + ask) / 2;
  }
  return last || (bid !== null && ask ? (bid + ask) / 2 : 0);
};
export function normKalshi(e) {
  const open = (e.markets || []).filter(m => m.status === 'active' || m.status === 'open');
  if (!open.length) {
    return null;
  }
  let outcomes;
  let change = null;
  let hist = '';
  if (open.length === 1 && !e.mutually_exclusive) {
    const m = open[0];
    const p = kPrice(m);
    outcomes = [{ name: 'Yes', p: r3(p), h: `${e.series_ticker}|${m.ticker}` }, { name: 'No', p: r3(1 - p), h: '' }];
    const prev = num(m.previous_price_dollars);
    change = prev ? p - prev : null;
    hist = `${e.series_ticker}|${m.ticker}`;
  }
  else {
    outcomes = open.map((m) => {
      const p = kPrice(m);
      const prev = num(m.previous_price_dollars);
      return { name: String(m.yes_sub_title || m.title || m.ticker), p: r3(p), h: `${e.series_ticker}|${m.ticker}`, ch: prev ? p - prev : null };
    }).filter(o => o.p >= 0.003).sort((a, b) => b.p - a.p);
    if (!outcomes.length) {
      return null;
    }
    change = outcomes[0].ch ?? null;
    hist = outcomes[0].h;
  }
  if (Math.max(...outcomes.map(o => o.p)) >= 0.998) {
    return null; // already decided
  }
  const vol24 = open.reduce((s, m) => s + (num(m.volume_24h_fp) || 0), 0);
  const vol = open.reduce((s, m) => s + (num(m.volume_fp) || 0), 0);
  const close = open.map(m => m.close_time).filter(Boolean).sort()[0] || null;
  return {
    src: 'kalshi',
    id: `ks_${e.event_ticker}`,
    title: String(e.title || open[0].title || ''),
    desc: String(open[0].rules_primary || '').slice(0, 900),
    cat: catOf(e.category, e.title),
    tags: [e.category].filter(Boolean),
    image: '',
    outcomes: outcomes.slice(0, 12),
    more: Math.max(0, outcomes.length - 12),
    multi: outcomes.length > 2 || !!e.mutually_exclusive,
    vol24: Math.round(vol24),
    vol: Math.round(vol),
    liq: 0,
    unit: 'contracts',
    end: close,
    start: null,
    change: change === null ? null : r3(change),
    hist,
    url: `https://kalshi.com/markets/${String(e.series_ticker || '').toLowerCase()}`,
  };
}
async function kalshiList(ctx) {
  return cached('ks/list', ctx, async () => {
    const out = [];
    let cursor = '';
    for (let i = 0; i < 2; i++) {
      const d = await getJson(`${KS}/events?status=open&with_nested_markets=true&limit=200${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
      out.push(...(d.events || []));
      cursor = d.cursor || '';
      if (!cursor) {
        break;
      }
    }
    return out.map(normKalshi).filter(Boolean).sort((a, b) => b.vol24 - a.vol24).slice(0, 200);
  });
}

// ---- price history of one outcome (7 days)
async function history(ctx, src, h) {
  if (src === 'polymarket' && /^\d{10,90}$/.test(h)) {
    return cached(`pm/h/${h}`, ctx, async () => {
      const d = await getJson(`${PM_DATA}/v2/prices-history?token_id=${h}&interval=1w&bucket_seconds=10800`);
      return (d.data || []).map(x => [Number(x.timestamp) * 1000, r3(Number(x.price))]).filter(x => Number.isFinite(x[1]));
    }, 15 * 60e3);
  }
  const m = /^([A-Z0-9._-]{1,60})\|([A-Z0-9._-]{1,90})$/i.exec(h);
  if (src === 'kalshi' && m) {
    return cached(`ks/h/${h}`, ctx, async () => {
      const now = Math.floor(Date.now() / 1000);
      const d = await getJson(`${KS}/series/${encodeURIComponent(m[1])}/markets/${encodeURIComponent(m[2])}/candlesticks?start_ts=${now - 7 * 86400}&end_ts=${now}&period_interval=60`);
      return (d.candlesticks || []).map((c) => {
        const close = num(c.price?.close_dollars);
        const b = num(c.yes_bid?.close_dollars);
        const a = num(c.yes_ask?.close_dollars);
        const p = close ?? (b !== null && a !== null ? (b + a) / 2 : null);
        return [Number(c.end_period_ts) * 1000, p === null ? null : r3(p)];
      }).filter(x => x[1] !== null);
    }, 15 * 60e3);
  }
  return null;
}

// Health of both market sources, for the public status page
export async function marketsHealth(ctx) {
  const [pm, ks] = await Promise.allSettled([polyList(ctx), kalshiList(ctx)]);
  const st = (r, k) => (r.status === 'fulfilled' ? { ok: true, n: r.value.length } : { ok: false, error: String(r.reason?.message || r.reason || lastErr[k] || 'error').slice(0, 100) });
  return { polymarket: st(pm, 'pm'), kalshi: st(ks, 'ks') };
}

export async function handleMarkets(request, env, ctx, session, json, pathname) {
  // public status check (no market data): can the worker reach both sources?
  if (pathname === '/api/markets/health') {
    const [pm, ks] = await Promise.allSettled([polyList(ctx), kalshiList(ctx)]);
    const st = (r, k) => (r.status === 'fulfilled' ? { ok: true, n: r.value.length } : { ok: false, error: String(r.reason?.message || r.reason || lastErr[k] || 'error').slice(0, 120) });
    return json({ polymarket: st(pm, 'pm'), kalshi: st(ks, 'ks'), at: Date.now() });
  }
  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  const sp = new URL(request.url).searchParams;
  if (pathname === '/api/markets/history') {
    const src = sp.get('src') === 'kalshi' ? 'kalshi' : 'polymarket';
    try {
      const pts = await history(ctx, src, String(sp.get('h') || ''));
      return pts ? json({ points: pts }) : json({ error: 'invalid_input' }, 400);
    }
    catch {
      return json({ error: 'upstream' }, 502);
    }
  }
  const [pm, ks] = await Promise.allSettled([polyList(ctx), kalshiList(ctx)]);
  const errors = {};
  if (pm.status === 'rejected') {
    errors.polymarket = String(pm.reason?.message || pm.reason).slice(0, 120);
  }
  if (ks.status === 'rejected') {
    errors.kalshi = String(ks.reason?.message || ks.reason).slice(0, 120);
  }
  const all = [...(pm.status === 'fulfilled' ? pm.value : []), ...(ks.status === 'fulfilled' ? ks.value : [])];
  if (!all.length) {
    return json({ error: 'upstream', errors }, 502);
  }
  const counts = {};
  for (const m of all) {
    counts[m.cat] = (counts[m.cat] || 0) + 1;
  }
  return json({
    markets: all,
    counts,
    sources: { polymarket: pm.status === 'fulfilled' ? pm.value.length : null, kalshi: ks.status === 'fulfilled' ? ks.value.length : null },
    errors,
    at: Date.now(),
  });
}
