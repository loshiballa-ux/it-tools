// Dekrozo admin: live customer list, ticket history, activity feed, suspend / ban. Only e-mails listed in ADMIN_EMAILS get in.
import { ensure, parseLegs } from './bets.js';
import { statsOf } from './coach.js';
import { trafficReport } from './stats.js';

const adminList = env => String(env.ADMIN_EMAILS || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
export const isAdmin = (env, email) => !!email && adminList(env).includes(String(email).toLowerCase());

let ready = false;
async function ensureAdmin(env) {
  if (ready) {
    return;
  }
  await ensure(env);
  const q = s => env.DB.prepare(s).bind().run();
  await q('CREATE TABLE IF NOT EXISTS user_status (email TEXT PRIMARY KEY, status TEXT NOT NULL, reason TEXT NOT NULL DEFAULT \'\', until INTEGER NOT NULL DEFAULT 0, by TEXT NOT NULL DEFAULT \'\', at INTEGER NOT NULL DEFAULT 0)');
  await q('CREATE TABLE IF NOT EXISTS user_seen (email TEXT PRIMARY KEY, last_seen INTEGER NOT NULL, first_seen INTEGER NOT NULL, last_path TEXT NOT NULL DEFAULT \'\', country TEXT NOT NULL DEFAULT \'\', ua TEXT NOT NULL DEFAULT \'\', visits INTEGER NOT NULL DEFAULT 0)');
  await q('CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, ts INTEGER NOT NULL, kind TEXT NOT NULL, detail TEXT NOT NULL DEFAULT \'\')');
  await q('CREATE INDEX IF NOT EXISTS activity_user ON activity (email, id)');
  await q('CREATE TABLE IF NOT EXISTS admin_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, admin TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, detail TEXT NOT NULL DEFAULT \'\')');
  ready = true;
}

// ---- called from the main worker ----
const cache = new Map(); // email -> { t, v } (short-lived, per isolate)
export async function blockOf(env, email) {
  if (!email) {
    return null;
  }
  const hit = cache.get(email);
  if (hit && Date.now() - hit.t < 10000) {
    return hit.v;
  }
  let v = null;
  try {
    await ensureAdmin(env);
    const r = await env.DB.prepare('SELECT status, reason, until FROM user_status WHERE email = ?').bind(email).first();
    if (r && (r.status === 'banned' || (r.status === 'suspended' && (r.until === 0 || r.until > Date.now())))) {
      v = { status: r.status, reason: r.reason, until: r.until };
    }
  }
  catch {}
  cache.set(email, { t: Date.now(), v });
  return v;
}
const seenMem = new Map();
export async function logActivity(env, email, kind, detail = '') {
  try {
    await ensureAdmin(env);
    await env.DB.prepare('INSERT INTO activity (email, ts, kind, detail) VALUES (?, ?, ?, ?)').bind(email, Date.now(), kind, String(detail).slice(0, 200)).run();
  }
  catch {}
}
// remember when and where somebody was last seen (throttled; the page path comes from the Referer of API calls)
export async function touch(env, request, email, path) {
  const now = Date.now();
  const m = seenMem.get(email);
  if (m && m.path === path && now - m.t < 30000) {
    return;
  }
  seenMem.set(email, { t: now, path });
  try {
    await ensureAdmin(env);
    const country = String(request.headers.get('cf-ipcountry') || '').slice(0, 2);
    const ua = String(request.headers.get('user-agent') || '').slice(0, 160);
    await env.DB.prepare('INSERT INTO user_seen (email, last_seen, first_seen, last_path, country, ua, visits) VALUES (?1, ?2, ?2, ?3, ?4, ?5, 1) ON CONFLICT(email) DO UPDATE SET last_seen = ?2, last_path = ?3, country = ?4, ua = ?5, visits = visits + CASE WHEN ?2 - last_seen > 1800000 THEN 1 ELSE 0 END')
      .bind(email, now, path, country, ua).run();
    if (!m || m.path !== path) {
      await env.DB.prepare('INSERT INTO activity (email, ts, kind, detail) VALUES (?, ?, \'page\', ?)').bind(email, now, path).run();
    }
  }
  catch {}
}
export async function pruneActivity(env) {
  try {
    await ensureAdmin(env);
    await env.DB.prepare('DELETE FROM activity WHERE ts < ?').bind(Date.now() - 30 * 86400000).run();
  }
  catch {}
}
export const blockPage = (b, lang) => {
  const en = lang === 'en';
  const until = b.until ? new Date(b.until).toLocaleString(en ? 'en-GB' : 'sq-AL') : '';
  const title = b.status === 'banned' ? (en ? 'Account closed' : 'Llogaria u mbyll') : (en ? 'Account suspended' : 'Llogaria është pezulluar');
  const text = b.status === 'banned'
    ? (en ? 'This account can no longer use Dekrozo.' : 'Kjo llogari nuk mund ta përdorë më Dekrozo.')
    : (en ? `This account is suspended${until ? ` until ${until}` : ''}.` : `Kjo llogari është e pezulluar${until ? ` deri më ${until}` : ''}.`);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return `<!doctype html><html lang="${en ? 'en' : 'sq'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dekrozo</title><style>body{font-family:system-ui,sans-serif;background:#eef4f0;color:#1f2d26;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px}main{max-width:460px;background:#fff;border-radius:20px;padding:28px;box-shadow:0 8px 30px rgba(47,74,60,.15)}h1{margin:0 0 10px;font-size:22px}p{line-height:1.5}small{opacity:.7}</style></head><body><main><h1>${title}</h1><p>${text}</p>${b.reason ? `<p><b>${en ? 'Reason' : 'Arsyeja'}:</b> ${esc(b.reason)}</p>` : ''}<p><small>${en ? 'Questions? Write to' : 'Pyetje? Shkruaj te'} support@dekrozo.com</small></p></main></body></html>`;
};

// ---- admin API ----
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(Number(v)) ? Math.floor(Number(v)) : d));
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}$/;

export async function handleAdmin(request, env, ctx, session, json, pathname) {
  if (!session || !isAdmin(env, session.email)) {
    return json({ error: 'forbidden' }, 403);
  }
  await ensureAdmin(env);
  const url = new URL(request.url);
  const sp = url.searchParams;
  const db = env.DB;
  const ONLINE = Date.now() - 2 * 60000;

  if (request.method === 'GET') {
    if (pathname === '/api/admin/overview') {
      const one = async (s, ...b) => (await db.prepare(s).bind(...b).first()) || {};
      const nowS = Math.floor(Date.now() / 1000);
      const u = await one('SELECT COUNT(*) AS n, SUM(CASE WHEN created_at >= ?1 THEN 1 ELSE 0 END) AS d1, SUM(CASE WHEN created_at >= ?2 THEN 1 ELSE 0 END) AS d7 FROM users', nowS - 86400, nowS - 7 * 86400);
      const on = await one('SELECT SUM(CASE WHEN last_seen >= ?1 THEN 1 ELSE 0 END) AS online, SUM(CASE WHEN last_seen >= ?2 THEN 1 ELSE 0 END) AS m15, SUM(CASE WHEN last_seen >= ?3 THEN 1 ELSE 0 END) AS h24 FROM user_seen', ONLINE, Date.now() - 15 * 60000, Date.now() - 86400000);
      const st = await one('SELECT SUM(CASE WHEN status = \'banned\' THEN 1 ELSE 0 END) AS banned, SUM(CASE WHEN status = \'suspended\' AND (until = 0 OR until > ?1) THEN 1 ELSE 0 END) AS susp FROM user_status', Date.now());
      const t = await one('SELECT COUNT(*) AS n, SUM(CASE WHEN status = \'open\' THEN 1 ELSE 0 END) AS open, SUM(stake) AS staked, SUM(CASE WHEN status != \'open\' THEN payout ELSE 0 END) AS paid, SUM(CASE WHEN status != \'open\' THEN stake ELSE 0 END) AS closedStake, SUM(CASE WHEN created_at >= ?1 THEN 1 ELSE 0 END) AS d1 FROM bet_tickets', Date.now() - 86400000);
      return json({
        users: { total: u.n || 0, new24h: u.d1 || 0, new7d: u.d7 || 0, online: on.online || 0, active15m: on.m15 || 0, active24h: on.h24 || 0, banned: st.banned || 0, suspended: st.susp || 0 },
        tickets: { total: t.n || 0, open: t.open || 0, staked: t.staked || 0, last24h: t.d1 || 0, playersNet: (t.paid || 0) - (t.closedStake || 0) },
        now: Date.now(),
      });
    }
    if (pathname === '/api/admin/traffic') {
      return json(await trafficReport(env));
    }
    if (pathname === '/api/admin/users') {
      const q = String(sp.get('q') || '').trim().toLowerCase().slice(0, 60);
      const filter = sp.get('filter') || 'all';
      const sort = sp.get('sort') || 'seen';
      const limit = num(sp.get('limit'), 50, 1, 100);
      const offset = num(sp.get('offset'), 0, 0, 100000);
      const where = [];
      const bind = [];
      if (q) {
        where.push('(lower(u.email) LIKE ? OR lower(u.first_name) LIKE ? OR lower(u.last_name) LIKE ? OR lower(u.first_name || \' \' || u.last_name) LIKE ?)');
        const like = `%${q.replace(/[%_]/g, '')}%`;
        bind.push(like, like, like, like);
      }
      if (filter === 'online') {
        where.push('s.last_seen >= ?');
        bind.push(ONLINE);
      }
      else if (filter === 'banned') {
        where.push('st.status = \'banned\'');
      }
      else if (filter === 'suspended') {
        where.push('st.status = \'suspended\' AND (st.until = 0 OR st.until > ?)');
        bind.push(Date.now());
      }
      else if (filter === 'betting') {
        where.push('COALESCE(t.n, 0) > 0');
      }
      const order = { seen: 's.last_seen DESC', new: 'u.created_at DESC', net: 'net DESC', netasc: 'net ASC', tickets: 'COALESCE(t.n, 0) DESC', name: 'lower(u.first_name) ASC' }[sort] || 's.last_seen DESC';
      const base = `FROM users u LEFT JOIN user_seen s ON s.email = u.email LEFT JOIN user_status st ON st.email = u.email LEFT JOIN bet_wallet w ON w.email = u.email
        LEFT JOIN (SELECT email, COUNT(*) AS n, SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open, SUM(stake) AS staked, SUM(CASE WHEN status NOT IN ('open') THEN payout - stake ELSE 0 END) AS net FROM bet_tickets GROUP BY email) t ON t.email = u.email
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`;
      const total = (await db.prepare(`SELECT COUNT(*) AS n ${base}`).bind(...bind).first())?.n || 0;
      const rows = (await db.prepare(`SELECT u.email, u.first_name, u.last_name, u.created_at, s.last_seen, s.last_path, s.country, s.visits, st.status, st.until, st.reason, COALESCE(w.balance, 0) AS balance, COALESCE(t.n, 0) AS tickets, COALESCE(t.open, 0) AS open, COALESCE(t.staked, 0) AS staked, COALESCE(t.net, 0) AS net ${base} ORDER BY ${order} LIMIT ? OFFSET ?`).bind(...bind, limit, offset).all()).results || [];
      const now = Date.now();
      return json({
        total,
        users: rows.map(r => ({
          email: r.email, firstName: r.first_name, lastName: r.last_name, created: r.created_at * 1000, lastSeen: r.last_seen || 0, online: (r.last_seen || 0) >= ONLINE, path: r.last_path || '', country: r.country || '', visits: r.visits || 0,
          status: r.status === 'banned' ? 'banned' : (r.status === 'suspended' && (r.until === 0 || r.until > now) ? 'suspended' : 'active'), until: r.until || 0, reason: r.reason || '',
          balance: r.balance, tickets: r.tickets, open: r.open, staked: r.staked, net: r.net, admin: isAdmin(env, r.email),
        })),
      });
    }
    if (pathname === '/api/admin/user') {
      const email = String(sp.get('email') || '').toLowerCase();
      const u = await db.prepare('SELECT email, first_name, last_name, created_at FROM users WHERE email = ?').bind(email).first();
      if (!u) {
        return json({ error: 'not_found' }, 404);
      }
      const seen = await db.prepare('SELECT * FROM user_seen WHERE email = ?').bind(email).first();
      const st = await db.prepare('SELECT * FROM user_status WHERE email = ?').bind(email).first();
      const w = await db.prepare('SELECT balance, deposited FROM bet_wallet WHERE email = ?').bind(email).first();
      const prefs = await db.prepare('SELECT hidden, notify, lang, max_stake, daily_loss, pause_until FROM bet_prefs WHERE email = ?').bind(email).first();
      const rows = (await db.prepare('SELECT id, stake, odds, potential, status, payout, created_at, settled_at, legs FROM bet_tickets WHERE email = ? ORDER BY created_at DESC LIMIT 300').bind(email).all()).results || [];
      const tickets = rows.map(r => ({ id: r.id, stake: r.stake, odds: r.odds, potential: r.potential, status: r.status, payout: r.payout, created: r.created_at, settled: r.settled_at, legs: parseLegs(r.legs) }));
      const acts = (await db.prepare('SELECT id, ts, kind, detail FROM activity WHERE email = ? ORDER BY id DESC LIMIT 120').bind(email).all()).results || [];
      const audit = (await db.prepare('SELECT ts, admin, action, detail FROM admin_audit WHERE target = ? ORDER BY id DESC LIMIT 30').bind(email).all()).results || [];
      return json({
        user: { email: u.email, firstName: u.first_name, lastName: u.last_name, created: u.created_at * 1000, admin: isAdmin(env, u.email) },
        seen: seen ? { lastSeen: seen.last_seen, firstSeen: seen.first_seen, path: seen.last_path, country: seen.country, ua: seen.ua, visits: seen.visits, online: seen.last_seen >= ONLINE } : null,
        status: st ? { status: st.status, reason: st.reason, until: st.until, by: st.by, at: st.at } : { status: 'active' },
        wallet: { balance: w?.balance || 0, deposited: w?.deposited || 0 },
        prefs: prefs ? { hidden: !!prefs.hidden, notify: !!prefs.notify, maxStake: prefs.max_stake, dailyLoss: prefs.daily_loss, pauseUntil: prefs.pause_until } : null,
        stats: statsOf(tickets),
        tickets: tickets.slice(0, 100).map(t => ({ ...t, legs: t.legs.map(l => ({ home: l.home, away: l.away, league: l.league, date: l.date, pick: l.pick, line: l.line ?? null, odds: l.odds, lab: l.lab || null, res: l.res ?? null, score: l.score || '' })) })),
        activity: acts, audit,
      });
    }
    if (pathname === '/api/admin/feed') {
      const since = num(sp.get('since'), 0, 0, 1e15);
      const rows = (await db.prepare('SELECT a.id, a.email, a.ts, a.kind, a.detail, u.first_name, u.last_name FROM activity a LEFT JOIN users u ON u.email = a.email WHERE a.id > ? ORDER BY a.id DESC LIMIT 60').bind(since).all()).results || [];
      return json({ events: rows.map(r => ({ id: r.id, email: r.email, name: `${r.first_name || ''} ${r.last_name || ''}`.trim(), ts: r.ts, kind: r.kind, detail: r.detail })) });
    }
    if (pathname === '/api/admin/tickets') {
      const status = ['open', 'won', 'lost', 'void', 'cashed'].includes(sp.get('status')) ? sp.get('status') : '';
      const rows = (await db.prepare(`SELECT t.id, t.email, t.stake, t.odds, t.potential, t.status, t.payout, t.created_at, t.settled_at, t.legs, u.first_name, u.last_name FROM bet_tickets t LEFT JOIN users u ON u.email = t.email ${status ? 'WHERE t.status = ?' : ''} ORDER BY t.created_at DESC LIMIT 60`).bind(...(status ? [status] : [])).all()).results || [];
      return json({ tickets: rows.map(r => ({ id: r.id, email: r.email, name: `${r.first_name || ''} ${r.last_name || ''}`.trim(), stake: r.stake, odds: r.odds, potential: r.potential, status: r.status, payout: r.payout, created: r.created_at, settled: r.settled_at, legs: parseLegs(r.legs).map(l => ({ home: l.home, away: l.away, pick: l.pick, line: l.line ?? null, odds: l.odds, lab: l.lab || null, res: l.res ?? null, score: l.score || '' })) })) });
    }
    if (pathname === '/api/admin/audit') {
      const rows = (await db.prepare('SELECT ts, admin, action, target, detail FROM admin_audit ORDER BY id DESC LIMIT 100').bind().all()).results || [];
      return json({ audit: rows });
    }
    if (pathname === '/api/admin/export') {
      const rows = (await db.prepare('SELECT u.email, u.first_name, u.last_name, u.created_at, COALESCE(st.status, \'active\') AS status FROM users u LEFT JOIN user_status st ON st.email = u.email ORDER BY u.created_at DESC LIMIT 20000').bind().all()).results || [];
      const cell = v => `"${String(v ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, '\'$1')}"`;
      const csv = ['email,first_name,last_name,created,status', ...rows.map(r => [r.email, r.first_name, r.last_name, new Date(r.created_at * 1000).toISOString(), r.status].map(cell).join(','))].join('\n');
      await db.prepare('INSERT INTO admin_audit (ts, admin, action, target, detail) VALUES (?, ?, \'export\', \'*\', ?)').bind(Date.now(), session.email, `${rows.length} users`).run();
      return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="dekrozo-users.csv"', 'cache-control': 'no-store' } });
    }
    return json({ error: 'not_found' }, 404);
  }

  // POST /api/admin/status { email, action: 'suspend' | 'ban' | 'unban', days, reason }
  if (request.method === 'POST' && pathname === '/api/admin/status') {
    let b;
    try {
      b = await request.json();
    }
    catch {
      return json({ error: 'invalid_input' }, 400);
    }
    const email = String(b?.email || '').toLowerCase();
    const action = String(b?.action || '');
    const reason = String(b?.reason || '').trim().slice(0, 200);
    if (!EMAIL.test(email) || !['suspend', 'ban', 'unban'].includes(action)) {
      return json({ error: 'invalid_input' }, 400);
    }
    if (isAdmin(env, email)) {
      return json({ error: 'cannot_target_admin' }, 400);
    }
    const u = await db.prepare('SELECT 1 AS x FROM users WHERE email = ?').bind(email).first();
    if (!u) {
      return json({ error: 'not_found' }, 404);
    }
    const now = Date.now();
    let status = 'active';
    let until = 0;
    if (action === 'ban') {
      status = 'banned';
    }
    else if (action === 'suspend') {
      const days = Number(b.days);
      if (!Number.isFinite(days) || days < 0 || days > 3650) {
        return json({ error: 'invalid_input' }, 400);
      }
      status = 'suspended';
      until = days === 0 ? 0 : now + Math.round(days * 86400000); // 0 = until an admin lifts it
    }
    await db.prepare('INSERT INTO user_status (email, status, reason, until, by, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(email) DO UPDATE SET status = ?2, reason = ?3, until = ?4, by = ?5, at = ?6').bind(email, status, reason, until, session.email, now).run();
    await db.prepare('INSERT INTO admin_audit (ts, admin, action, target, detail) VALUES (?, ?, ?, ?, ?)').bind(now, session.email, action, email, `${reason}${until ? ` | until ${new Date(until).toISOString()}` : ''}`.slice(0, 300)).run();
    cache.delete(email);
    return json({ ok: true, status, until });
  }
  return json({ error: 'not_found' }, 404);
}
