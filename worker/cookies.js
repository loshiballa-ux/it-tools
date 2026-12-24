// Cookie notice + settings, shared by the welcome page, the app and the help pages (served as /dk-cookies.js).
// Dekrozo only uses strictly necessary storage today; the choice is still recorded so optional categories can never be
// switched on without consent. window.dkCookies.open() reopens the settings.
export default `(function () {
  if (window.dkCookies) return;
  var KEY = 'dk_consent';
  function lang() {
    try { var l = localStorage.getItem('locale') || localStorage.getItem('dk_lang'); if (l === 'en' || l === 'sq') return l; } catch (e) {}
    var m = /(?:^|;\\s*)dk_lang=(sq|en)/.exec(document.cookie); return m ? m[1] : 'sq';
  }
  function T(sq, en) { return lang() === 'en' ? en : sq; }
  function read() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && v.v === 1) return v; } catch (e) {}
    var m = /(?:^|;\\s*)dk_consent=([^;]+)/.exec(document.cookie);
    if (m) { try { var c = JSON.parse(decodeURIComponent(m[1])); if (c && c.v === 1) return c; } catch (e) {} }
    return null;
  }
  function save(pref, an) {
    var v = { v: 1, nec: true, pref: !!pref, an: !!an, t: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
    document.cookie = KEY + '=' + encodeURIComponent(JSON.stringify(v)) + ';path=/;max-age=' + 31536000 + ';SameSite=Lax;Secure';
    if (!pref) { try { localStorage.removeItem('dk_lab_filters'); } catch (e) {} }
    close();
    try { window.dispatchEvent(new CustomEvent('dk-consent', { detail: v })); } catch (e) {}
  }
  var css = '#dkck{position:fixed;left:12px;right:12px;bottom:calc(12px + var(--dk-nav,0px) + env(safe-area-inset-bottom));z-index:2500;max-width:560px;margin:0 auto;background:#fff;color:#1c2430;border-radius:22px;box-shadow:0 18px 50px rgba(10, 15, 25,.35);border:1px solid rgba(148, 163, 184,.5);padding:16px;font:14px/1.5 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;animation:dkckin .35s ease}'
    + '@keyframes dkckin{from{transform:translateY(30px);opacity:0}}'
    + '#dkck h3{margin:0 0 4px;font-size:16px;display:flex;gap:8px;align-items:center}#dkck p{margin:0 0 10px;color:#424c5b;font-size:13px}#dkck a{color:#0f8664;font-weight:700}'
    + '#dkck .b{display:flex;gap:8px;flex-wrap:wrap}#dkck button{border:0;border-radius:999px;padding:10px 16px;font-weight:800;font-size:13.5px;cursor:pointer}'
    + '#dkck .y{background:linear-gradient(180deg,#455978,#273852);color:#fff;flex:1;min-width:140px}#dkck .n{background:#e6eaef;color:#1a2638}#dkck .s{background:transparent;color:#0f8664;text-decoration:underline;padding:10px 6px}'
    + '#dkck .cat{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px dashed rgba(0,0,0,.12)}#dkck .cat b{display:block;font-size:13.5px}#dkck .cat small{display:block;color:#656b73;font-size:12px}'
    + '#dkck .sw{position:relative;flex:none;width:44px;height:26px}#dkck .sw input{opacity:0;width:0;height:0}#dkck .sw i{position:absolute;inset:0;border-radius:99px;background:#cfd3d8;transition:.2s}#dkck .sw i:before{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.3)}'
    + '#dkck .sw input:checked+i{background:#0f8664}#dkck .sw input:checked+i:before{transform:translateX(18px)}#dkck .sw input:disabled+i{opacity:.6}'
    + 'html.dark #dkck{background:#212935;color:#e4e9f0}html.dark #dkck p{color:#bac4d2}'
    + 'body.dkck-open .dkc-btn,body.dkck-open .dkc-tip{display:none!important}#dkck{z-index:2147483600}';
  function close() { var el = document.getElementById('dkck'); if (el) el.remove(); document.body.classList.remove('dkck-open'); }
  function open(details) {
    close();
    if (!document.getElementById('dkck-css')) { var st = document.createElement('style'); st.id = 'dkck-css'; st.textContent = css; document.head.appendChild(st); }
    var cur = read() || { pref: true, an: false };
    var el = document.createElement('div');
    el.id = 'dkck'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-label', 'Cookies');
    var head = '<h3>🍪 ' + T('Cookies në Dekrozo', 'Cookies on Dekrozo') + '</h3>'
      + '<p>' + T('Përdorim vetëm cookies dhe ruajtje lokale që i duhen faqes të punojë: të mbajnë të kyçur, gjuhën dhe kuponin tënd. Nuk përdorim cookies reklamash ose gjurmues të palëve të treta.', 'We only use the cookies and local storage the site needs to work: keeping you signed in, your language and your bet slip. We use no advertising cookies or third-party trackers.') + ' <a href="/cookies">' + T('Politika e cookies', 'Cookie policy') + '</a></p>';
    var cats = '';
    if (details) {
      cats = '<div class="cat"><div><b>' + T('Të domosdoshme', 'Strictly necessary') + '</b><small>' + T('Sesioni i hyrjes (dk_session), gjuha (dk_lang), zgjedhja juaj për cookies (dk_consent), siguria. Pa to faqja nuk punon.', 'Sign-in session (dk_session), language (dk_lang), your cookie choice (dk_consent), security. The site cannot work without them.') + '</small></div><label class="sw"><input type="checkbox" checked disabled><i></i></label></div>'
        + '<div class="cat"><div><b>' + T('Preferencat', 'Preferences') + '</b><small>' + T('Kujton filtrat dhe zgjedhjet e tua në vegla (në këtë pajisje).', 'Remembers your filters and choices in the tools (on this device).') + '</small></div><label class="sw"><input type="checkbox" id="dkck-pref"' + (cur.pref ? ' checked' : '') + '><i></i></label></div>'
        + '<div class="cat"><div><b>' + T('Analitika', 'Analytics') + '</b><small>' + T('Nuk përdorim analitikë sot. Nëse e shtojmë ndonjëherë, do të ndizet vetëm me lejen tënde.', 'We use no analytics today. If we ever add it, it will only switch on with your permission.') + '</small></div><label class="sw"><input type="checkbox" id="dkck-an"' + (cur.an ? ' checked' : '') + '><i></i></label></div>';
    }
    var btns = details
      ? '<div class="b"><button type="button" class="y" data-a="save">' + T('Ruaj zgjedhjen', 'Save my choice') + '</button><button type="button" class="n" data-a="all">' + T('Prano të gjitha', 'Accept all') + '</button></div>'
      : '<div class="b"><button type="button" class="y" data-a="all">' + T('Prano', 'Accept') + '</button><button type="button" class="n" data-a="nec">' + T('Vetëm të domosdoshmet', 'Necessary only') + '</button><button type="button" class="s" data-a="more">' + T('Cilësimet', 'Settings') + '</button></div>';
    el.innerHTML = head + cats + btns;
    el.addEventListener('click', function (e) {
      var a = e.target && e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'all') save(true, true);
      else if (a === 'nec') save(false, false);
      else if (a === 'more') open(true);
      else if (a === 'save') save(document.getElementById('dkck-pref').checked, document.getElementById('dkck-an').checked);
    });
    document.body.appendChild(el);
    document.body.classList.add('dkck-open');
  }
  window.dkCookies = { open: function () { open(true); }, get: read };
  function boot() {
    document.addEventListener('click', function (e) { var t = e.target && e.target.closest && e.target.closest('[data-cookie-settings]'); if (t) { e.preventDefault(); open(true); } });
    if (!read()) setTimeout(function () { if (!document.getElementById('lg') || document.getElementById('lg').classList.contains('gone')) open(false); else { var iv = setInterval(function () { var lg = document.getElementById('lg'); if (!lg || lg.classList.contains('gone')) { clearInterval(iv); if (!read()) open(false); } }, 800); } }, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
`;
