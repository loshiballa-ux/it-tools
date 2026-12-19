// Accounts: email + password sign-in (PBKDF2), profile settings, password change / reset, sign out everywhere, delete account.
// The 6-digit email code stays as the way to verify a new address and to reset a forgotten password.
import { isAdmin } from './admin.js';

const ITER = 100000;
const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const PASS_MIN = 8;
export const passOk = p => typeof p === 'string' && p.length >= PASS_MIN && p.length <= 128 && /[A-Za-z]/.test(p) && /\d/.test(p);

async function derive(password, salt, iter = ITER) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
}
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(await derive(password, salt))}`;
}
export async function checkPassword(password, stored) {
  const m = /^pbkdf2\$(\d+)\$([^$]+)\$([^$]+)$/.exec(stored || '');
  const salt = m ? unb64(m[2]) : new Uint8Array(16);
  const got = new Uint8Array(await derive(String(password || ''), salt, m ? Number(m[1]) : ITER)); // same work when there is no account
  if (!m) {
    return false;
  }
  const want = unb64(m[3]);
  let diff = got.length ^ want.length;
  for (let i = 0; i < Math.min(got.length, want.length); i++) {
    diff |= got[i] ^ want[i];
  }
  return diff === 0;
}

let ready = false;
async function ensure(env) {
  if (ready) {
    return;
  }
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS user_auth (email TEXT PRIMARY KEY, pass_hash TEXT, phone TEXT NOT NULL DEFAULT \'\', sess_min INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL DEFAULT 0)').bind().run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS login_fail (email TEXT NOT NULL, ip TEXT NOT NULL, ts INTEGER NOT NULL)').bind().run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS login_fail_email ON login_fail (email, ts)').bind().run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS login_fail_ip ON login_fail (ip, ts)').bind().run();
  ready = true;
}
async function upsertAuth(env, email, fields) {
  await ensure(env);
  const cur = (await env.DB.prepare('SELECT * FROM user_auth WHERE email = ?').bind(email).first()) || { pass_hash: null, phone: '', sess_min: 0 };
  const v = { ...cur, ...fields };
  await env.DB.prepare('INSERT INTO user_auth (email, pass_hash, phone, sess_min, updated_at) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(email) DO UPDATE SET pass_hash = ?2, phone = ?3, sess_min = ?4, updated_at = ?5')
    .bind(email, v.pass_hash ?? null, v.phone || '', v.sess_min || 0, Date.now()).run();
  authCache.delete(email);
}
export const cleanPhone = (p) => {
  const s = String(p ?? '').trim();
  if (!s) {
    return '';
  }
  const d = s.replace(/[\s().-]/g, '');
  return /^\+?\d{6,16}$/.test(d) ? d : null;
};

// called by the signup / code-login verification: sets the chosen password (and phone) once the email is proven
export async function afterVerify(env, email, body, isNew) {
  const fields = {};
  if (passOk(body?.password)) {
    fields.pass_hash = await hashPassword(body.password);
    if (!isNew) {
      fields.sess_min = Math.floor(Date.now() / 1000) - 1; // a password reset signs out the other devices
    }
  }
  const ph = cleanPhone(body?.phone);
  if (isNew && ph) {
    fields.phone = ph;
  }
  if (Object.keys(fields).length || isNew) {
    await upsertAuth(env, email, fields);
  }
}

// a signed cookie is only good while the account exists and it was issued after the last "sign out everywhere"
const authCache = new Map();
export async function sessionOk(env, session, issued) {
  if (!session) {
    return false;
  }
  const hit = authCache.get(session.email);
  let v = hit && Date.now() - hit.t < 10000 ? hit.v : null;
  if (!v) {
    try {
      await ensure(env);
      const r = await env.DB.prepare('SELECT u.email AS e, a.sess_min AS m FROM users u LEFT JOIN user_auth a ON a.email = u.email WHERE u.email = ?').bind(session.email).first();
      v = { exists: !!r, min: r?.m || 0 };
    }
    catch {
      return true; // never lock everybody out because of a database hiccup
    }
    authCache.set(session.email, { t: Date.now(), v });
  }
  return v.exists && issued >= v.min;
}

async function body(request) {
  try {
    return await request.json();
  }
  catch {
    return null;
  }
}

export async function handleAccount(request, env, ctx, h) {
  const { json, pathname, session, makeSessionCookie, clearCookie, cleanEmail, cleanName, blockOf, logActivity } = h;
  await ensure(env);
  const db = env.DB;
  const now = Math.floor(Date.now() / 1000);

  if (pathname === '/api/login/password' && request.method === 'POST') {
    const b = await body(request);
    const email = cleanEmail(b?.email);
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!email || typeof b?.password !== 'string' || !b.password || b.password.length > 128) {
      return json({ error: 'invalid_input' }, 400);
    }
    await db.prepare('DELETE FROM login_fail WHERE ts < ?').bind(now - 3600).run();
    const fe = await db.prepare('SELECT COUNT(*) AS n FROM login_fail WHERE email = ? AND ts > ?').bind(email, now - 900).first();
    const fi = await db.prepare('SELECT COUNT(*) AS n FROM login_fail WHERE ip = ? AND ts > ?').bind(ip, now - 900).first();
    if ((fe?.n || 0) >= 8 || (fi?.n || 0) >= 30) {
      return json({ error: 'too_many_attempts' }, 429);
    }
    const row = await db.prepare('SELECT u.first_name, u.last_name, a.pass_hash FROM users u LEFT JOIN user_auth a ON a.email = u.email WHERE u.email = ?').bind(email).first();
    const ok = await checkPassword(b.password, row?.pass_hash);
    if (!ok || !row) {
      await db.prepare('INSERT INTO login_fail (email, ip, ts) VALUES (?, ?, ?)').bind(email, ip, now).run();
      return json({ error: row && !row.pass_hash ? 'no_password' : 'invalid_credentials' }, 400);
    }
    if ((await blockOf(env, email))?.status === 'banned') {
      return json({ error: 'invalid_credentials' }, 400);
    }
    await db.prepare('DELETE FROM login_fail WHERE email = ?').bind(email).run();
    ctx.waitUntil(logActivity(env, email, 'login', 'password'));
    return json({ ok: true, user: { firstName: row.first_name, lastName: row.last_name, email } }, 200, { 'Set-Cookie': await makeSessionCookie(env, email) });
  }

  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  const email = session.email;
  const me = async () => {
    const u = await db.prepare('SELECT u.first_name, u.last_name, u.created_at, a.pass_hash, a.phone FROM users u LEFT JOIN user_auth a ON a.email = u.email WHERE u.email = ?').bind(email).first();
    return u;
  };

  if (pathname === '/api/profile' && request.method === 'GET') {
    const u = await me();
    if (!u) {
      return json({ error: 'unauthorized' }, 401);
    }
    return json({ firstName: u.first_name, lastName: u.last_name, email, phone: u.phone || '', created: u.created_at * 1000, hasPassword: !!u.pass_hash, admin: isAdmin(env, email) });
  }
  if (request.method !== 'POST') {
    return json({ error: 'not_found' }, 404);
  }
  const b = await body(request);
  if (pathname === '/api/profile') {
    const fn = cleanName(b?.firstName);
    const ln = cleanName(b?.lastName);
    const ph = cleanPhone(b?.phone);
    if (!fn || !ln || ph === null) {
      return json({ error: 'invalid_input' }, 400);
    }
    await db.prepare('UPDATE users SET first_name = ?, last_name = ? WHERE email = ?').bind(fn, ln, email).run();
    await upsertAuth(env, email, { phone: ph });
    ctx.waitUntil(logActivity(env, email, 'profile', 'updated'));
    return json({ ok: true, firstName: fn, lastName: ln, phone: ph });
  }
  if (pathname === '/api/profile/password') {
    const u = await me();
    if (u?.pass_hash && !(await checkPassword(b?.current, u.pass_hash))) {
      return json({ error: 'wrong_password' }, 400);
    }
    if (!passOk(b?.next)) {
      return json({ error: 'weak_password' }, 400);
    }
    await upsertAuth(env, email, { pass_hash: await hashPassword(b.next), sess_min: now });
    ctx.waitUntil(logActivity(env, email, 'profile', 'password'));
    return json({ ok: true }, 200, { 'Set-Cookie': await makeSessionCookie(env, email) }); // this device stays signed in
  }
  if (pathname === '/api/profile/logout-all') {
    await upsertAuth(env, email, { sess_min: now });
    return json({ ok: true }, 200, { 'Set-Cookie': await makeSessionCookie(env, email) });
  }
  if (pathname === '/api/profile/delete') {
    const u = await me();
    const confirmed = u?.pass_hash ? await checkPassword(b?.password, u.pass_hash) : String(b?.confirm || '').trim().toUpperCase() === 'FSHIJE' || String(b?.confirm || '').trim().toUpperCase() === 'DELETE';
    if (!confirmed) {
      return json({ error: u?.pass_hash ? 'wrong_password' : 'confirm_needed' }, 400);
    }
    if (isAdmin(env, email)) {
      return json({ error: 'cannot_delete_admin' }, 400);
    }
    const tables = ['bet_tickets', 'bet_wallet', 'bet_prefs', 'bet_coach', 'user_seen', 'activity', 'user_auth', 'login_fail', 'signup_codes', 'user_data', 'lab_ai_log'];
    for (const t of tables) {
      try {
        await db.prepare(`DELETE FROM ${t} WHERE email = ?`).bind(email).run();
      }
      catch {}
    }
    await db.prepare('DELETE FROM users WHERE email = ?').bind(email).run();
    authCache.delete(email);
    return json({ ok: true }, 200, { 'Set-Cookie': clearCookie() });
  }
  return json({ error: 'not_found' }, 404);
}
