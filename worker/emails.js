// Email templates for Dekrozo (Albanian and English). Table-based HTML with inline CSS so it works in Gmail, Outlook and Apple Mail.

const SITE = 'https://dekrozo.com';

export function normLang(value) {
  return String(value || '').toLowerCase().startsWith('en') ? 'en' : 'sq';
}

const COPY = {
  sq: {
    htmlLang: 'sq',
    tagline: 'Gjithçka që të duhet, në një vend',
    authBrand: 'Autenticiteti i Dekrozo.',
    authBody: 'Ky email është dërguar nga Dekrozo (dekrozo.com). Dekrozo nuk do të të kërkojë kurrë fjalëkalimin ose kodin tënd me telefon, email apo mesazh.',
    authLinks: 'Lidhjet tona zyrtare fillojnë gjithmonë me',
    authIgnore: 'Nëse nuk e ke kërkuar ti këtë email, mund ta injorosh pa problem.',
    hello: 'Përshëndetje',
    loginTitle: 'Hyr në Dekrozo',
    signupTitle: 'Verifiko email-in tënd',
    loginIntro: 'Dikush (shpresojmë ti) po provon të hyjë në llogarinë tënde në Dekrozo. Përdor kodin më poshtë për të hyrë:',
    signupIntro: 'Faleminderit që po krijon llogarinë tënde në Dekrozo. Përdor kodin më poshtë për të përfunduar regjistrimin:',
    validFor: 'Kodi vlen <strong>10 minuta</strong>. Mos e ndaj me askënd.',
    textLogin: 'Po provon të hysh në llogarinë tënde në Dekrozo.',
    textSignup: 'Faleminderit që po krijon llogarinë tënde në Dekrozo.',
    textCode: 'Kodi yt i verifikimit është:',
    textValid: 'Kodi vlen 10 minuta. Mos e ndaj me askënd.',
    subjLogin: 'Kodi yt i hyrjes në Dekrozo',
    subjSignup: 'Kodi yt i verifikimit në Dekrozo',
    preLogin: 'Kodi yt 6-shifror për të hyrë.',
    preSignup: 'Kodi yt 6-shifror për të përfunduar regjistrimin.',
    welcome: n => `Mirë se erdhe në Dekrozo, ${n}!`,
    welcomeTitle: 'Mirë se erdhe në Dekrozo',
    created: 'Llogaria jote u krijua me sukses me email-in',
    glad: 'Jemi të lumtur që je me ne!',
    i1: ['Vegla të shpejta', 'Dhjetëra vegla që hapen menjëherë, direkt në shfletuesin tënd.'],
    i2: ['Të preferuarat', 'Ruaj veglat që përdor më shumë dhe gjeji lehtë çdo herë.'],
    i3: ['Gjithmonë diçka e re', 'Po punojmë për më shumë mundësi për klientët tanë.'],
    open: 'Hap Dekrozo',
    preWelcome: 'Llogaria jote u krijua me sukses.',
    textCreated: 'Llogaria jote u krijua me sukses me email-in',
  },
  en: {
    htmlLang: 'en',
    tagline: 'Everything you need, in one place',
    authBrand: 'Dekrozo authenticity.',
    authBody: 'This email was sent by Dekrozo (dekrozo.com). Dekrozo will never ask for your password or your code by phone, email or message.',
    authLinks: 'Our official links always start with',
    authIgnore: 'If you did not request this email, you can safely ignore it.',
    hello: 'Hello',
    loginTitle: 'Sign in to Dekrozo',
    signupTitle: 'Verify your email',
    loginIntro: 'Someone (we hope you) is trying to sign in to your Dekrozo account. Use the code below to sign in:',
    signupIntro: 'Thank you for creating your Dekrozo account. Use the code below to finish signing up:',
    validFor: 'The code is valid for <strong>10 minutes</strong>. Do not share it with anyone.',
    textLogin: 'You are trying to sign in to your Dekrozo account.',
    textSignup: 'Thank you for creating your Dekrozo account.',
    textCode: 'Your verification code is:',
    textValid: 'The code is valid for 10 minutes. Do not share it with anyone.',
    subjLogin: 'Your Dekrozo sign-in code',
    subjSignup: 'Your Dekrozo verification code',
    preLogin: 'Your 6-digit code to sign in.',
    preSignup: 'Your 6-digit code to finish signing up.',
    welcome: n => `Welcome to Dekrozo, ${n}!`,
    welcomeTitle: 'Welcome to Dekrozo',
    created: 'Your account was created successfully with the email',
    glad: 'We are happy to have you with us!',
    i1: ['Fast tools', 'Dozens of tools that open instantly, right in your browser.'],
    i2: ['Your favorites', 'Save the tools you use most and find them easily every time.'],
    i3: ['Always something new', 'We are working on more features for our clients.'],
    open: 'Open Dekrozo',
    preWelcome: 'Your account was created successfully.',
    textCreated: 'Your account was created successfully with the email',
  },
};

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layout({ lang, preheader, title, bodyHtml }) {
  const c = COPY[lang];
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="${c.htmlLang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f8;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f4f6f8;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;">
<tr><td align="center" style="padding:28px 12px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(15, 23, 42,0.12);">
    <tr><td align="center" bgcolor="#6fc4a4" style="background:#6fc4a4;padding:34px 24px;">
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:30px;font-weight:800;letter-spacing:6px;color:#121c2c;">DEKROZO</div>
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#273852;margin-top:6px;">${c.tagline}</div>
    </td></tr>
    <tr><td style="padding:34px 36px 10px 36px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#36404e;">
      ${bodyHtml}
    </td></tr>
    <tr><td style="padding:10px 36px 30px 36px;">
      <hr style="border:none;border-top:1px solid #d7dce2;margin:0 0 16px 0;">
      <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.6;color:#8b9199;">
        <strong style="color:#656b73;">${c.authBrand}</strong>
        ${c.authBody}
        ${c.authLinks} ${SITE}. ${c.authIgnore}
      </p>
      <p style="margin:10px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#8b9199;">© ${year} Dekrozo · dekrozo.com</p>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

function authenticityText(c) {
  return ['--', `${c.authBrand} ${c.authBody}`, `${c.authLinks} ${SITE}.`, c.authIgnore].join('\n');
}

export function verificationEmail({ firstName, lastName, code, purpose = 'signup', lang = 'sq' }) {
  lang = normLang(lang);
  const c = COPY[lang];
  const login = purpose === 'login';
  const fullName = `${firstName} ${lastName}`;
  const digits = String(code)
    .split('')
    .map(d => `<td align="center" width="46" style="width:46px;height:58px;background:#e6eaef;border:2px solid #6fc4a4;border-radius:12px;font-family:'Courier New',monospace;font-size:32px;font-weight:700;color:#222a35;">${escapeHtml(d)}</td>`)
    .join('<td width="8" style="width:8px;"></td>');

  const title = login ? c.loginTitle : c.signupTitle;
  const bodyHtml = `
      <h1 style="margin:0 0 14px 0;font-size:24px;line-height:1.3;color:#222a35;">${title}</h1>
      <p style="margin:0 0 14px 0;">${c.hello} <strong>${escapeHtml(fullName)}</strong>,</p>
      <p style="margin:0 0 22px 0;">${login ? c.loginIntro : c.signupIntro}</p>
      <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 22px auto;"><tr>${digits}</tr></table>
      <p style="margin:0 0 8px 0;text-align:center;font-size:14px;color:#656b73;">${c.validFor}</p>`;

  const text = [
    `${c.hello} ${fullName},`,
    '',
    login ? c.textLogin : c.textSignup,
    `${c.textCode} ${code}`,
    c.textValid,
    '',
    authenticityText(c),
  ].join('\n');

  return {
    subject: login ? c.subjLogin : c.subjSignup,
    html: layout({ lang, preheader: login ? c.preLogin : c.preSignup, title, bodyHtml }),
    text,
  };
}

export function welcomeEmail({ firstName, lastName, email, lang = 'sq' }) {
  lang = normLang(lang);
  const c = COPY[lang];
  const fullName = `${firstName} ${lastName}`;
  const item = (color, emoji, title, text) => `
      <tr>
        <td width="48" valign="top" style="padding:0 0 14px 0;"><div style="width:40px;height:40px;line-height:40px;text-align:center;border-radius:12px;background:${color};font-size:13px;font-weight:700;letter-spacing:1px;color:#222a35;font-family:Arial,Helvetica,sans-serif;">${emoji}</div></td>
        <td valign="top" style="padding:0 0 14px 6px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#36404e;"><strong style="color:#222a35;">${title}</strong><br>${text}</td>
      </tr>`;

  const bodyHtml = `
      <h1 style="margin:0 0 14px 0;font-size:26px;line-height:1.3;color:#222a35;">${escapeHtml(c.welcome(firstName))}</h1>
      <p style="margin:0 0 14px 0;">${c.hello} <strong>${escapeHtml(fullName)}</strong>,</p>
      <p style="margin:0 0 22px 0;">${c.created} <strong>${escapeHtml(email)}</strong>. ${c.glad}</p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 10px 0;">
        ${item('#e6eaef', '01', c.i1[0], c.i1[1])}
        ${item('#f2e2c6', '02', c.i2[0], c.i2[1])}
        ${item('#d0d8e2', '03', c.i3[0], c.i3[1])}
      </table>
      <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:10px auto 24px auto;"><tr>
        <td align="center" bgcolor="#6fc4a4" style="border-radius:999px;background:#6fc4a4;">
          <a href="${SITE}" style="display:inline-block;padding:14px 34px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:700;color:#121c2c;text-decoration:none;border-radius:999px;">${c.open}</a>
        </td>
      </tr></table>`;

  const text = [
    c.welcome(firstName),
    '',
    `${c.hello} ${fullName},`,
    `${c.textCreated} ${email}.`,
    `${c.open}: ${SITE}`,
    '',
    authenticityText(c),
  ].join('\n');

  return {
    subject: c.welcome(firstName),
    html: layout({ lang, preheader: c.preWelcome, title: c.welcomeTitle, bodyHtml }),
    text,
  };
}

// Notification when virtual tickets are settled (only for people who switched it on in "My limits")
export function ticketsEmail({ firstName, done, lang = 'sq' }) {
  const en = lang === 'en';
  const eur = c => `€${(c / 100).toFixed(2)}`;
  const label = s => (s.status === 'won' ? (en ? 'WON' : 'FITUAR') : s.status === 'lost' ? (en ? 'LOST' : 'HUMBUR') : (en ? 'VOID, stake returned' : 'ANULUAR, u kthye stake'));
  const rows = done.slice(0, 10).map(s => ({ label: label(s), line: `${s.legs} ${en ? (s.legs === 1 ? 'selection' : 'selections') : 'zgjedhje'} · ${en ? 'stake' : 'stake'} ${eur(s.stake)}${s.payout > 0 ? ` · ${en ? 'returned' : 'kthim'} ${eur(s.payout)}` : ''}`, color: s.status === 'won' ? '#0c7a5a' : s.status === 'lost' ? '#c05a6a' : '#656b73' }));
  const subject = en ? `${done.length} of your virtual tickets just closed` : `${done.length} kupona të tu virtualë sapo u mbyllën`;
  const intro = en ? `Hi ${firstName}, these play-money tickets were settled:` : `Përshëndetje ${firstName}, këta kupona me para virtuale u mbyllën:`;
  const foot = en ? 'This is a simulation: no real money is involved. You can switch these emails off in Sports, My bets, My limits.' : 'Kjo është simulim: nuk përfshihen para reale. Mund t\'i çaktivizosh këto email te Ndeshje, Kuponët e mi, Kufijtë e mi.';
  const html = `<!doctype html><html lang="${en ? 'en' : 'sq'}"><body style="margin:0;background:#f4f6f8;font-family:Segoe UI,Arial,sans-serif;color:#222a35"><table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table width="520" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:18px;padding:24px"><tr><td><div style="font-weight:800;letter-spacing:4px">DEKROZO</div><p style="margin:16px 0">${escapeHtml(intro)}</p>${rows.map(r => `<div style="padding:10px 12px;border-radius:12px;background:#f4f6f8;margin-bottom:8px"><b style="color:${r.color}">${escapeHtml(r.label)}</b><br><span style="color:#656b73;font-size:14px">${escapeHtml(r.line)}</span></div>`).join('')}<p style="color:#656b73;font-size:12px;margin-top:18px">${escapeHtml(foot)}</p><p style="color:#656b73;font-size:12px">${SITE}</p></td></tr></table></td></tr></table></body></html>`;
  const text = `${intro}\n\n${rows.map(r => `- ${r.label}: ${r.line}`).join('\n')}\n\n${foot}\n${SITE}`;
  return { subject, html, text };
}
