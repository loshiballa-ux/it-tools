// Dekrozo backend: sign-up + login by emailed code, sessions, and a gate that hides the tools until login.
// Sends a 6-digit code with Resend, verifies it, then sends a welcome email.
// Needs: D1 binding "DB", secrets RESEND_API_KEY and CODE_PEPPER (any long random text).
import { verificationEmail, welcomeEmail, ticketsEmail, normLang } from './emails.js';
import LANDING from './landing.js';
import { handleChat } from './chat.js';
import { handleData } from './data.js';
import { handleBets, handleBook, handleCombo, settleAll } from './bets.js';
import { LEGAL, LEGAL_PAGES, MANIFEST, ICON192, ICON512, APPLE_ICON } from './pwa.js';
import { handleLive, handleMatch, handlePredict, handleSports, sportsHealth, useTsdbKey } from './sports.js';
import WIDGET from './chatwidget.js';
import COOKIES from './cookies.js';
import { handleLab } from './lab.js';
import { handleMarkets, marketsHealth } from './markets.js';
import { countView, handleHit } from './stats.js';
import { afterVerify, handleAccount, sessionOk } from './account.js';
import { handleCasino } from './casino.js';
import { blockOf, blockPage, handleAdmin, logActivity, pruneActivity, touch } from './admin.js';

const CODE_TTL = 10 * 60; // seconds
const COOLDOWN = 60; // seconds between codes for the same email
const MAX_ATTEMPTS = 5;
const IP_LIMIT = 10; // codes per IP per hour
const IP_WINDOW = 60 * 60;
const SESSION_TTL = 14 * 24 * 60 * 60; // seconds
const COOKIE = 'dk_session';
const PUBLIC_FILES = new Set(['/robots.txt', '/og-banner.jpg', '/favicon.ico', '/favicon-16x16.png', '/favicon-32x32.png']);
const ALLOWED_ORIGINS = ['https://dekrozo.com', 'https://www.dekrozo.com'];

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

// ---- sessions: signed cookie (no database read per request) ----
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = text => new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));

async function sign(env, text) {
  const secret = env.SESSION_SECRET || env.CODE_PEPPER;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(`dekrozo-session:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)));
}

async function makeSessionCookie(env, email) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL;
  const payload = `v1.${b64url(new TextEncoder().encode(email))}.${exp}`;
  const value = `${payload}.${await sign(env, payload)}`;
  return `${COOKIE}=${value}; Max-Age=${SESSION_TTL}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

const clearCookie = () => `${COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`;

async function getSession(request, env) {
  if (!(env.SESSION_SECRET || env.CODE_PEPPER)) {
    return null;
  }
  const header = request.headers.get('Cookie') || '';
  const match = header.split(/;\s*/).find(part => part.startsWith(`${COOKIE}=`));
  if (!match) {
    return null;
  }
  const parts = match.slice(COOKIE.length + 1).split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    return null;
  }
  const [version, emailPart, exp, signature] = parts;
  const expected = await sign(env, `${version}.${emailPart}.${exp}`);
  if (!safeEqual(expected, signature) || Number(exp) < Math.floor(Date.now() / 1000)) {
    return null;
  }
  try {
    return { email: unb64url(emailPart), exp: Number(exp) };
  }
  catch {
    return null;
  }
}

function cleanName(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const name = value.normalize('NFC').trim().replace(/\s+/g, ' ');
  if (name.length < 1 || name.length > 60 || !/^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u.test(name)) {
    return null;
  }
  return name;
}

function cleanEmail(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@<>"',;:\\]{1,64}@[^\s@<>"',;:\\]+\.[a-z]{2,}$/.test(email)) {
    return null;
  }
  return email;
}

function randomCode() {
  const buffer = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / 1000000) * 1000000; // avoids modulo bias
  let n;
  do {
    crypto.getRandomValues(buffer);
    n = buffer[0];
  } while (n >= limit);
  return String(n % 1000000).padStart(6, '0');
}

async function hashCode(email, code, pepper) {
  const data = new TextEncoder().encode(`${email}:${code}:${pepper}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sendEmail(env, { to, subject, html, text, replyTo, attachments }) {
  if (!env.RESEND_API_KEY) {
    const error = new Error('RESEND_API_KEY is not set');
    error.reason = 'missing_RESEND_API_KEY';
    throw error;
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || 'Dekrozo <no-reply@dekrozo.com>', to: [to], subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}), ...(attachments ? { attachments } : {}) }),
  });
  if (!response.ok) {
    // Only the error *name* from Resend is kept (e.g. invalid_api_key) - never the email body or the code.
    let name = '';
    try {
      const data = await response.json();
      name = String(data?.name || '').replace(/[^a-z_]/gi, '').slice(0, 40);
    }
    catch {}
    const error = new Error(`Resend error ${response.status} ${name}`);
    error.reason = `resend_${response.status}${name ? `_${name}` : ''}`;
    throw error;
  }
}

// Optional anti-bot check: active only when the secret TURNSTILE_SECRET is set in Cloudflare.
async function checkTurnstile(env, token, ip) {
  if (typeof token !== 'string' || token.length < 10 || token.length > 4096) {
    return false;
  }
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),
    });
    const result = await response.json();
    return result.success === true;
  } catch {
    return false;
  }
}

// Optional: tell the site owner about new sign-ups. Active only when the secret WEBHOOK_URL is set (https only).
// Discord and Slack webhook URLs get their native format; any other URL receives plain JSON.
async function notifyWebhook(env, user) {
  const url = env.WEBHOOK_URL;
  if (typeof url !== 'string' || !url.startsWith('https://')) {
    return;
  }
  const line = `Regjistrim i ri në Dekrozo: ${user.firstName} ${user.lastName} <${user.email}>`;
  let payload;
  if (url.includes('discord.com/api/webhooks') || url.includes('discordapp.com/api/webhooks')) {
    payload = { content: `🎉 ${line}`, allowed_mentions: { parse: [] } };
  }
  else if (url.includes('hooks.slack.com')) {
    payload = { text: `🎉 ${line}` };
  }
  else {
    payload = { event: 'signup', firstName: user.firstName, lastName: user.lastName, email: user.email, at: new Date().toISOString(), text: line };
  }
  try {
    await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  }
  catch (error) {
    console.error('webhook failed');
  }
}

async function readBody(request) {
  const raw = await request.text();
  if (raw.length > 2000) {
    return null;
  }
  try {
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

function pickLang(request, body) {
  if (body && typeof body.lang === 'string') return normLang(body.lang);
  const m = /(?:^|;\s*)dk_lang=(\w+)/.exec(request.headers.get('Cookie') || '');
  if (m) return normLang(m[1]);
  return normLang(request.headers.get('Accept-Language') || 'sq');
}

async function requestCode(request, env, mode = 'signup') {
  const body = await readBody(request);
  let firstName = mode === 'login' ? 'x' : cleanName(body?.firstName);
  let lastName = mode === 'login' ? 'x' : cleanName(body?.lastName);
  const email = cleanEmail(body?.email);
  if (!firstName || !lastName || !email) {
    return json({ error: 'invalid_input' }, 400);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (env.TURNSTILE_SECRET && !(await checkTurnstile(env, body?.turnstileToken, ip))) {
    return json({ error: 'captcha_failed' }, 400);
  }

  if ((await blockOf(env, email))?.status === 'banned') {
    return json({ ok: true }); // same answer as always: a banned address never gets a code
  }
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare('DELETE FROM send_log WHERE sent_at < ?').bind(now - IP_WINDOW).run();
  await env.DB.prepare('DELETE FROM signup_codes WHERE expires_at < ?').bind(now - 3600).run();

  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM send_log WHERE ip = ? AND sent_at >= ?').bind(ip, now - IP_WINDOW).first();
  if (recent.n >= IP_LIMIT) {
    return json({ error: 'too_many_requests' }, 429);
  }

  // Same answer whether or not the email already has an account, so nobody can probe who is registered.
  const existing = await env.DB.prepare('SELECT first_name, last_name FROM users WHERE email = ?').bind(email).first();
  if (mode === 'login') {
    if (!existing) {
      return json({ ok: true });
    }
    firstName = existing.first_name;
    lastName = existing.last_name;
  }
  else if (existing) {
    return json({ ok: true });
  }

  const previous = await env.DB.prepare('SELECT last_sent_at FROM signup_codes WHERE email = ?').bind(email).first();
  if (previous && previous.last_sent_at > now - COOLDOWN) {
    return json({ error: 'wait_before_retry', retryAfter: previous.last_sent_at + COOLDOWN - now }, 429);
  }

  const code = randomCode();
  const codeHash = await hashCode(email, code, env.CODE_PEPPER);
  await env.DB.prepare(
    `INSERT INTO signup_codes (email, first_name, last_name, code_hash, expires_at, attempts, last_sent_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)
     ON CONFLICT(email) DO UPDATE SET first_name = excluded.first_name, last_name = excluded.last_name,
       code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, last_sent_at = excluded.last_sent_at`,
  ).bind(email, firstName, lastName, codeHash, now + CODE_TTL, now).run();
  await env.DB.prepare('INSERT INTO send_log (ip, sent_at) VALUES (?, ?)').bind(ip, now).run();

  try {
    await sendEmail(env, { to: email, ...verificationEmail({ firstName, lastName, code, purpose: mode, lang: pickLang(request, body) }) });
  } catch (error) {
    console.error(error.message);
    await env.DB.prepare('DELETE FROM signup_codes WHERE email = ?').bind(email).run();
    return json({ error: 'email_failed', reason: error.reason || 'unknown' }, 502);
  }
  return json({ ok: true });
}

async function verifyCode(request, env, ctx) {
  const body = await readBody(request);
  const email = cleanEmail(body?.email);
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  if (!email || !/^\d{6}$/.test(code)) {
    return json({ error: 'invalid_input' }, 400);
  }

  const now = Math.floor(Date.now() / 1000);
  // Counts the attempt first, in one step, so parallel guesses cannot bypass the limit.
  const row = await env.DB.prepare(
    'UPDATE signup_codes SET attempts = attempts + 1 WHERE email = ? AND attempts < ? AND expires_at >= ? RETURNING *',
  ).bind(email, MAX_ATTEMPTS, now).first();
  if (!row) {
    return json({ error: 'invalid_or_expired_code' }, 400);
  }

  const submitted = await hashCode(email, code, env.CODE_PEPPER);
  if (!safeEqual(submitted, row.code_hash)) {
    return json({ error: 'invalid_or_expired_code' }, 400);
  }

  if ((await blockOf(env, email))?.status === 'banned') {
    return json({ error: 'invalid_or_expired_code' }, 400);
  }
  await env.DB.prepare('DELETE FROM signup_codes WHERE email = ?').bind(email).run();
  const inserted = await env.DB.prepare('INSERT OR IGNORE INTO users (email, first_name, last_name, created_at) VALUES (?, ?, ?, ?)')
    .bind(email, row.first_name, row.last_name, now).run();
  const isNewUser = (inserted?.meta?.changes ?? inserted?.changes ?? 0) > 0;

  if (isNewUser) {
    ctx.waitUntil(
      sendEmail(env, { to: email, ...welcomeEmail({ firstName: row.first_name, lastName: row.last_name, email, lang: pickLang(request, body) }) })
        .catch(error => console.error(error.message)),
    );
    ctx.waitUntil(notifyWebhook(env, { firstName: row.first_name, lastName: row.last_name, email }));
  }
  await afterVerify(env, email, body, isNewUser);
  ctx.waitUntil(logActivity(env, email, isNewUser ? 'signup' : 'login', ''));
  return json(
    { ok: true, user: { firstName: row.first_name, lastName: row.last_name, email } },
    200,
    { 'Set-Cookie': await makeSessionCookie(env, email) },
  );
}

const KILL_SW = `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    for (const key of keys) { await caches.delete(key); }
    await self.registration.unregister();
    // reload open pages only if old cached copies were really removed (no reload loop when there was nothing cached)
    if (keys.length) { for (const client of await self.clients.matchAll({ type: 'window' })) { client.navigate(client.url); } }
  })());
});
`;

const landingResponse = (request, env, status = 200) => {
  const siteKey = /^[0-9A-Za-z_-]{10,}$/.test(env.TURNSTILE_SITE_KEY || '') ? env.TURNSTILE_SITE_KEY : '';
  return new Response(request.method === 'HEAD' ? null : LANDING.replaceAll('__TURNSTILE_SITE_KEY__', siteKey), {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'index' },
  });
};

// Read-only match and market data is open to visitors (the public Scores and Markets pages);
// the handlers only use the session as a gate, so a visitor gets this placeholder instead.
const VISITOR = Object.freeze({ email: '', visitor: true });
// Pages a visitor may open without an account: the app itself, with only read-only data
const PUBLIC_PAGES = ['/sports', '/markets', '/learn', '/status'];

// GET /api/status: is each data source answering? (public; kept for a minute per isolate)
let statusMem = null;
async function handleStatus(env, ctx) {
  if (!statusMem || Date.now() - statusMem.t > 60000) {
    const [sports, markets] = await Promise.all([sportsHealth(env, ctx), marketsHealth(ctx)]);
    statusMem = { t: Date.now(), v: { ...sports, ...markets, ai: { ok: !!env.AI }, at: Date.now() } };
  }
  return json(statusMem.v, 200, { 'cache-control': 'public, max-age=60' });
}

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...PUBLIC_PAGES, '/terms', '/privacy', '/responsible', '/help', '/rules'].map(p => `  <url><loc>https://dekrozo.com${p}</loc></url>`).join('\n')}
</urlset>
`;

async function handleApi(request, env, ctx, pathname) {
  const origin = request.headers.get('Origin');
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return json({ error: 'forbidden' }, 403);
  }
  // suspended or banned accounts get nothing but the logout call; every request of a signed-in person also marks them as "seen"
  const AUTH_OPEN = ['/api/signup/request', '/api/login/request', '/api/signup/verify', '/api/login/verify', '/api/login/password', '/api/logout'];
  let sess0 = await getSession(request, env);
  // a cookie of a deleted account, or one issued before "sign out everywhere" / a password change, no longer counts
  if (sess0 && !(await sessionOk(env, sess0, sess0.exp - SESSION_TTL))) {
    if (!AUTH_OPEN.includes(pathname)) {
      return json({ error: 'unauthorized' }, 401, { 'Set-Cookie': clearCookie() });
    }
    sess0 = null;
  }
  if (sess0 && !AUTH_OPEN.includes(pathname)) {
    const bl = await blockOf(env, sess0.email);
    if (bl) {
      return json({ error: 'suspended', status: bl.status, until: bl.until, reason: bl.reason }, 403, bl.status === 'banned' ? { 'Set-Cookie': clearCookie() } : {});
    }
    if (!pathname.startsWith('/api/admin')) {
      let path = pathname;
      try {
        const ref = request.headers.get('Referer');
        if (ref && ALLOWED_ORIGINS.includes(new URL(ref).origin)) {
          path = new URL(ref).pathname.slice(0, 120);
        }
      }
      catch {}
      ctx.waitUntil(touch(env, request, sess0.email, path));
    }
  }
  if (pathname === '/api/login/password' || pathname === '/api/profile' || pathname.startsWith('/api/profile/')) {
    return handleAccount(request, env, ctx, { json, pathname, session: pathname === '/api/login/password' ? null : sess0, makeSessionCookie, clearCookie, cleanEmail, cleanName, blockOf, logActivity });
  }
  if (pathname === '/api/casino' || pathname.startsWith('/api/casino/')) {
    return handleCasino(request, env, ctx, sess0, json, pathname, logActivity);
  }
  if (pathname.startsWith('/api/admin/')) {
    return handleAdmin(request, env, ctx, sess0, json, pathname);
  }
  if (pathname === '/api/me' && request.method === 'GET') {
    const session = await getSession(request, env);
    const user = session && await env.DB.prepare('SELECT first_name, last_name, email FROM users WHERE email = ?').bind(session.email).first();
    return user ? json({ user: { firstName: user.first_name, lastName: user.last_name, email: user.email } }) : json({ error: 'unauthorized' }, 401);
  }
  if (pathname === '/api/status' && request.method === 'GET') {
    return handleStatus(env, ctx);
  }
  if (pathname === '/api/sports' && request.method === 'GET') {
    return handleSports(request, env, ctx, (await getSession(request, env)) || VISITOR, json);
  }
  if (pathname === '/api/live' && request.method === 'GET') {
    return handleLive(request, env, ctx, (await getSession(request, env)) || VISITOR, json);
  }
  if (pathname === '/api/sports/match' && request.method === 'GET') {
    return handleMatch(request, env, ctx, (await getSession(request, env)) || VISITOR, json);
  }
  if (pathname === '/api/book' && request.method === 'GET') {
    return handleBook(request, env, ctx, (await getSession(request, env)) || VISITOR, json);
  }
  if ((pathname === '/api/markets' || pathname === '/api/markets/history' || pathname === '/api/markets/health') && request.method === 'GET') {
    return handleMarkets(request, env, ctx, sess0 || VISITOR, json, pathname);
  }
  if (pathname.startsWith('/api/lab/')) {
    return handleLab(request, env, ctx, sess0, json, pathname);
  }
  if (pathname === '/api/book/combo' && request.method === 'GET') {
    return handleCombo(request, env, ctx, (await getSession(request, env)) || VISITOR, json);
  }
  if (pathname.startsWith('/api/bets') && request.method === 'GET') {
    return handleBets(request, env, ctx, await getSession(request, env), json, pathname);
  }
  if (pathname === '/api/data') {
    return handleData(request, env, await getSession(request, env), json);
  }
  if (pathname === '/api/chat/status' && request.method === 'GET') {
    return handleChat(request, env, ctx, pathname, { json, cleanName, cleanEmail, normLang, sendEmail });
  }
  if (request.method !== 'POST') {
    return json({ error: 'not_found' }, 404);
  }
  switch (pathname) {
    case '/api/signup/request': return requestCode(request, env, 'signup');
    case '/api/login/request': return requestCode(request, env, 'login');
    case '/api/signup/verify':
    case '/api/login/verify': return verifyCode(request, env, ctx);
    case '/api/chat/start':
    case '/api/chat/message': return handleChat(request, env, ctx, pathname, { json, cleanName, cleanEmail, normLang, sendEmail });
    case '/api/bets/deposit':
    case '/api/bets/place':
    case '/api/bets/prefs':
    case '/api/bets/coach':
    case '/api/bets/cashout': {
      const res = await handleBets(request, env, ctx, sess0, json, pathname);
      if (res.ok && sess0 && pathname !== '/api/bets/prefs' && pathname !== '/api/bets/coach') {
        let detail = '';
        try {
          detail = String((await res.clone().json()).placed || '');
        }
        catch {}
        ctx.waitUntil(logActivity(env, sess0.email, pathname.slice('/api/bets/'.length), detail));
      }
      return res;
    }
    case '/api/hit': return handleHit(request, env, ctx, sess0, json);
    case '/api/sports/predict': return handlePredict(request, env, ctx, await getSession(request, env), json);
    case '/api/logout': return json({ ok: true }, 200, { 'Set-Cookie': clearCookie() });
    default: return json({ error: 'not_found' }, 404);
  }
}

export default {
  // every 10 minutes: close finished tickets for everybody, and send the e-mails that people asked for
  async scheduled(event, env, ctx) {
    const mail = async (email, done, lang) => {
      const u = await env.DB.prepare('SELECT first_name FROM users WHERE email = ?').bind(email).first();
      await sendEmail(env, { to: email, ...ticketsEmail({ firstName: u?.first_name || '', done, lang }) });
    };
    ctx.waitUntil(settleAll(env, ctx, mail).catch(() => {}));
    ctx.waitUntil(pruneActivity(env));
  },

  async fetch(request, env, ctx) {
    useTsdbKey(env.TSDB_KEY);
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/')) {
      return handleApi(request, env, ctx, pathname);
    }
    // public files: the installable-app manifest, its icons and the legal pages (also needed by people who are not logged in)
    if (pathname === '/manifest.webmanifest') {
      return new Response(MANIFEST, { headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
    }
    if (pathname === '/icon-192.png' || pathname === '/icon-512.png' || pathname === '/apple-touch-icon.png') {
      const b64 = pathname === '/icon-192.png' ? ICON192 : pathname === '/icon-512.png' ? ICON512 : APPLE_ICON;
      return new Response(Uint8Array.from(atob(b64), c => c.charCodeAt(0)), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });
    }
    if (LEGAL_PAGES.includes(pathname.slice(1))) {
      const lang = pickLang(request, null);
      return new Response(LEGAL(pathname.slice(1), lang), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
    }
    // Public files that crawlers and link previews must reach without logging in.
    if (PUBLIC_FILES.has(pathname)) {
      return env.ASSETS.fetch(request);
    }
    if (pathname === '/sitemap.xml') {
      return new Response(SITEMAP, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
    }
    if (pathname === '/dk-cookies.js') {
      return new Response(COOKIES, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' } });
    }
    if (pathname === '/dk-chat.js') {
      return new Response(WIDGET, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' } });
    }
    if (pathname === '/sw.js' || pathname === '/service-worker.js') {
      // Never let a service worker cache the app: a cached page shows old versions and survives sign-out. This one removes itself.
      return new Response(KILL_SW, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' } });
    }
    // Everything else: the tools are only served to people who are logged in.
    let sess = await getSession(request, env);
    let stale = false;
    if (sess && !(await sessionOk(env, sess, sess.exp - SESSION_TTL))) {
      sess = null;
      stale = true;
    }
    if (sess) {
      if ((request.headers.get('accept') || '').includes('text/html')) {
        const bl = await blockOf(env, sess.email);
        if (bl) {
          return new Response(blockPage(bl, pickLang(request, null)), { status: 403, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...(bl.status === 'banned' ? { 'Set-Cookie': clearCookie() } : {}) } });
        }
      }
      return env.ASSETS.fetch(request);
    }
    if ((request.method === 'GET' || request.method === 'HEAD') && PUBLIC_PAGES.includes(pathname.replace(/\/+$/, ''))) {
      return env.ASSETS.fetch(new Request(new URL('/', request.url), request));
    }
    if ((request.method === 'GET' || request.method === 'HEAD') && /^\/assets\/[\w.-]+\.(?:js|css|woff2?|svg|png)$/.test(pathname)) {
      return env.ASSETS.fetch(request);
    }
    if (request.method === 'GET' || request.method === 'HEAD') {
      if (request.method === 'GET') {
        ctx.waitUntil(countView(env, request, pathname, 'visitor', request.headers.get('Referer') || ''));
      }
      const res = await landingResponse(request, env);
      if (stale) {
        const r2 = new Response(res.body, res);
        r2.headers.append('Set-Cookie', clearCookie());
        return r2;
      }
      return res;
    }
    return json({ error: 'not_found' }, 404);
  },
};
