// Dekrozo's own page counter. No cookies, no IP, no user agent and no personal data are stored:
// only "how many page views per day, per page, by members or by visitors" and the site a visit came from.
// The admin page reads it (GET /api/admin/traffic).

const PAGE = /^\/[a-z0-9-]{0,40}(?:\/[a-z0-9-]{0,40})?$/;
const BOT = /bot|crawl|spider|slurp|preview|monitor|headless|lighthouse|curl|wget|python|httpclient/i;

let ready = false;
async function ensureStats(env) {
  if (ready) {
    return;
  }
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS page_views (day TEXT NOT NULL, path TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, path, kind))').bind().run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS page_refs (day TEXT NOT NULL, host TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, host))').bind().run();
  ready = true;
}

const today = () => new Date().toISOString().slice(0, 10);

// the site a visit came from: only the host name, and only when it is another site
function refHost(ref) {
  try {
    const h = new URL(ref).hostname.replace(/^www\./, '').toLowerCase();
    return h && !h.endsWith('dekrozo.com') ? h.slice(0, 60) : '';
  }
  catch {
    return '';
  }
}

// count one page view; kind is 'member' or 'visitor'
export async function countView(env, request, path, kind, ref = '') {
  try {
    if (BOT.test(request.headers.get('user-agent') || '')) {
      return;
    }
    const p = String(path || '/').toLowerCase().replace(/\/+$/, '') || '/';
    if (!PAGE.test(p)) {
      return;
    }
    await ensureStats(env);
    const day = today();
    await env.DB.prepare('INSERT INTO page_views (day, path, kind, n) VALUES (?, ?, ?, 1) ON CONFLICT (day, path, kind) DO UPDATE SET n = n + 1').bind(day, p, kind === 'member' ? 'member' : 'visitor').run();
    const host = refHost(ref);
    if (host) {
      await env.DB.prepare('INSERT INTO page_refs (day, host, n) VALUES (?, ?, 1) ON CONFLICT (day, host) DO UPDATE SET n = n + 1').bind(day, host).run();
    }
  }
  catch {}
}

// POST /api/hit { p, r } from the app on every page change (the app itself is one page, so the worker cannot see these)
export async function handleHit(request, env, ctx, session, json) {
  let body = {};
  try {
    body = await request.json();
  }
  catch {}
  ctx.waitUntil(countView(env, request, body.p, session ? 'member' : 'visitor', body.r));
  return json({ ok: true });
}

// last 30 days, for the admin page
export async function trafficReport(env) {
  await ensureStats(env);
  const since = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const all = q => env.DB.prepare(q).bind(since).all().then(r => r.results || []);
  const [days, pages, refs] = await Promise.all([
    all('SELECT day, SUM(CASE WHEN kind = \'member\' THEN n ELSE 0 END) AS member, SUM(CASE WHEN kind = \'visitor\' THEN n ELSE 0 END) AS visitor FROM page_views WHERE day >= ? GROUP BY day ORDER BY day'),
    all('SELECT path, SUM(n) AS n, SUM(CASE WHEN kind = \'visitor\' THEN n ELSE 0 END) AS visitor FROM page_views WHERE day >= ? GROUP BY path ORDER BY n DESC LIMIT 25'),
    all('SELECT host, SUM(n) AS n FROM page_refs WHERE day >= ? GROUP BY host ORDER BY n DESC LIMIT 15'),
  ]);
  return { days, pages, refs, since };
}
