// Per-user saved data (favorites, bet journal, bankroll, recent tools). One JSON string per key.
const KEYS = new Set(['favoriteToolsName', 'dk_journal', 'dk_bankroll', 'dk_recent']);
const MAX_VALUE = 200 * 1024;

let ready = false;
async function ensure(env) {
  if (ready) {
    return;
  }
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS user_data (email TEXT NOT NULL, k TEXT NOT NULL, v TEXT NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (email, k))').bind().run();
  ready = true;
}

export async function handleData(request, env, session, json) {
  if (!env.DB) {
    return json({ error: 'unavailable' }, 503);
  }
  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  await ensure(env);
  if (request.method === 'GET') {
    const rows = await env.DB.prepare('SELECT k, v, updated_at FROM user_data WHERE email = ?').bind(session.email).all();
    const items = {};
    for (const r of rows?.results || []) {
      items[r.k] = { v: r.v, t: r.updated_at };
    }
    return json({ items });
  }
  if (request.method !== 'POST') {
    return json({ error: 'not_found' }, 404);
  }
  const raw = await request.text();
  if (raw.length > MAX_VALUE + 2000) {
    return json({ error: 'too_large' }, 413);
  }
  let body;
  try {
    body = JSON.parse(raw);
  }
  catch {
    return json({ error: 'invalid_input' }, 400);
  }
  if (!body || typeof body.k !== 'string' || !KEYS.has(body.k) || typeof body.v !== 'string' || body.v.length > MAX_VALUE) {
    return json({ error: 'invalid_input' }, 400);
  }
  try {
    JSON.parse(body.v);
  }
  catch {
    return json({ error: 'invalid_input' }, 400);
  }
  const t = Date.now();
  await env.DB.prepare('INSERT INTO user_data (email, k, v, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(email, k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at').bind(session.email, body.k, body.v, t).run();
  return json({ ok: true, t });
}
