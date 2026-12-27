// Email delivery seam.
//
// Everything that sends mail goes through sendMail(). The provider is SendLib:
// one POST to /api/send with a Bearer API key. Nothing here knows about users,
// tokens or codes; the caller builds the subject and body.
//
// Configuration (Railway environment, never the repo):
//   SENDLIB_API_KEY   the API key from the SendLib dashboard
//   MAIL_FROM         the connected Gmail address. Only logged, never sent as
//                     `from`: the API key's sender scope refuses an explicit
//                     from and SendLib then uses the first connected Gmail.
//   SENDLIB_API_URL   optional, defaults to the public API host
//   PUBLIC_SITE_URL   optional, the origin sent as the Origin header

const API_URL = (process.env.SENDLIB_API_URL || 'https://sendlib.samueltuoyo.com').replace(/\/+$/, '');
const DEFAULT_SITE = 'https://emte7ny-shokran-production.up.railway.app';

// SendLib checks the Origin header against the origins allowed on the API key,
// and a server-side fetch sends none, so every send was refused with
// "Origin not allowed: 'unknown'". The origin is this site, the same value the
// rest of the server uses when it builds links.
export function mailOrigin() {
  return String(process.env.PUBLIC_SITE_URL || DEFAULT_SITE).replace(/\/+$/, '');
}

export function mailConfigured() {
  return Boolean(process.env.SENDLIB_API_KEY);
}

export function mailFrom() {
  return String(process.env.MAIL_FROM || '');
}

export async function sendMail({ to, subject, html, text }) {
  if (!mailConfigured()) {
    console.error('[mail] SENDLIB_API_KEY is missing, so nothing was sent');
    return { ok: false, error: 'Email is not configured yet' };
  }
  if (!mailFrom()) console.error('[mail] MAIL_FROM is not set; SendLib will use its own connected Gmail');
  const recipient = Array.isArray(to) ? to.filter(Boolean) : [to].filter(Boolean);
  if (!recipient.length) return { ok: false, error: 'No recipient' };
  try {
    const res = await fetch(API_URL + '/api/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: mailOrigin(),
        Authorization: 'Bearer ' + process.env.SENDLIB_API_KEY
      },
      // No `from` on purpose. This key's sender scope refuses every explicit
      // from value ("API key sender scope does not permit this email account"),
      // while the same request without the field is accepted and goes out from
      // the Gmail account connected inside SendLib. MAIL_FROM stays set only so
      // the log can say which address was meant.
      body: JSON.stringify({
        to: recipient.length === 1 ? recipient[0] : recipient,
        subject,
        html,
        text: text || undefined
      })
    });
    const body = await res.text().catch(() => '');
    if (res.ok) console.log('[mail] SendLib accepted the message for', recipient.join(','), body.slice(0, 160));
    if (!res.ok) {
      // The body says which refusal it is: a bad key, an origin that is not
      // allowed, or a sender the key's scope does not cover.
      console.error('[mail] SendLib refused the message:', res.status, body.slice(0, 500));
      return {
        ok: false,
        error: 'Could not send the email right now',
        status: res.status,
        detail: body.slice(0, 500)
      };
    }
    return { ok: true };
  } catch (e) {
    console.error('[mail] SendLib request failed:', e.message);
    return { ok: false, error: 'Could not reach the email service' };
  }
}

// One dark card, the same in every mail client: no <style> block and no
// JavaScript, because Gmail drops both. Everything is a table with inline
// styles, the width is capped at 460px, and the only image is the site icon at
// an absolute URL.
const T = {
  page: '#0b0812',
  card: '#141019',
  line: '#2a2433',
  title: '#f7f5fb',
  text: '#a9a3b8',
  quiet: '#8f89a0',
  eyebrow: '#a855f7',
  code: '#c084fc',
  panel: '#1d1727',
  panelLine: '#332b40',
  button: '#7c3aed'
};
const FONT = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "'Courier New',Courier,ui-monospace,Menlo,Consolas,monospace";

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function emailLayout({ eyebrow, heading, greeting, intro, code, cta, note, ignore, footer, preheader }) {
  const site = mailOrigin();
  const logo = site + '/assets/icon-1024.png';
  return '<!doctype html><html><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<meta name="color-scheme" content="dark light">'
    + '<title>' + esc(heading) + '</title></head>'
    + '<body style="margin:0;padding:0;background:' + T.page + '">'
    + '<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:' + T.page + '">' + esc(preheader || heading) + '</div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background:' + T.page + '">'
    + '<tr><td align="center" style="padding:28px 12px">'
    + '<table role="presentation" width="460" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:460px;background:' + T.card + ';border:1px solid ' + T.line + ';border-radius:28px">'
    + '<tr><td align="center" style="padding:34px 26px 30px;font-family:' + FONT + '">'
    + '<img src="' + logo + '" width="72" height="72" alt="امتحني شكرا" style="display:block;width:72px;height:72px;border:0;border-radius:20px;margin:0 auto 18px">'
    + '<div style="font-size:11.5px;font-weight:800;letter-spacing:2.4px;text-transform:uppercase;color:' + T.eyebrow + ';margin:0 0 10px;font-family:' + FONT + '">' + eyebrow + '</div>'
    + '<h1 style="margin:0 0 18px;font-size:27px;line-height:1.25;font-weight:800;color:' + T.title + ';font-family:' + FONT + '">' + heading + '</h1>'
    + (greeting ? '<p style="margin:0 0 10px;font-size:15px;line-height:1.6;color:' + T.text + ';font-family:' + FONT + '">' + greeting + '</p>' : '')
    + '<p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:' + T.text + ';font-family:' + FONT + '">' + intro + '</p>'
    + (code
      ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px">'
        + '<tr><td align="center" style="background:' + T.panel + ';border:1px solid ' + T.panelLine + ';border-radius:18px;padding:20px 10px">'
        + '<div style="font-family:' + MONO + ';font-size:36px;line-height:1.2;font-weight:700;letter-spacing:11px;color:' + T.code + ';text-indent:11px">' + esc(code) + '</div>'
        + '</td></tr></table>'
      : '')
    + (cta
      ? '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 22px"><tr>'
        + '<td align="center" style="background:' + T.button + ';border-radius:14px">'
        + '<a href="' + esc(cta.href) + '" style="display:inline-block;padding:14px 26px;font-size:15px;font-weight:800;color:#ffffff;text-decoration:none;font-family:' + FONT + '">' + cta.label + '</a>'
        + '</td></tr></table>'
      : '')
    + (note ? '<p style="margin:0 0 10px;font-size:13.5px;line-height:1.6;color:' + T.text + ';font-family:' + FONT + '">' + note + '</p>' : '')
    + (ignore ? '<p style="margin:0;font-size:13.5px;line-height:1.6;color:' + T.quiet + ';font-family:' + FONT + '">' + ignore + '</p>' : '')
    + '<div style="height:1px;background:' + T.line + ';margin:24px 0 16px;font-size:0;line-height:0">&nbsp;</div>'
    + '<p style="margin:0;font-size:12px;line-height:1.6;color:#7d7791;font-family:' + FONT + '">' + footer + '</p>'
    + '</td></tr></table>'
    + '</td></tr></table></body></html>';
}

function brandFooter(ar) {
  return ar
    ? 'امتحني شكرا &middot; منصة الامتحانات'
    : 'Emte7ny Shokran &middot; Online exams';
}
function brandName(ar) {
  return ar ? 'امتحني شكرا' : 'Emte7ny Shokran';
}
function eyebrowLine(ar) {
  return ar ? 'امتحني شكرا' : 'EMTE7NY SHOKRAN &middot; EXAM CENTER';
}
function firstName(name) {
  const first = String(name || '').trim().split(/\s+/)[0] || '';
  return first.slice(0, 40);
}
// The button opens the reset page with the code already in the boxes, because
// a "copy code" button cannot run inside an inbox.
function resetLink(login, code) {
  return mailOrigin() + '/?reset=' + encodeURIComponent(String(login || '')) + '&code=' + encodeURIComponent(String(code || ''));
}

export function codeEmail({ code, minutes, purpose, ar, name, login }) {
  const reset = purpose === 'RESET';
  const heading = reset ? (ar ? 'استعادة كلمة السر' : 'Password Reset') : (ar ? 'كود التحقق' : 'Verification Code');
  const subject = reset
    ? (ar ? 'كود استعادة كلمة السر' : 'Your password reset code')
    : (ar ? 'كود التحقق' : 'Your verification code');
  const who = firstName(name);
  const html = emailLayout({
    eyebrow: eyebrowLine(ar),
    heading: heading,
    greeting: (ar ? 'أهلاً ' : 'Hello ') + (who ? '<b style="color:' + T.title + '">' + esc(who) + '</b>' : '') + (ar ? '،' : ','),
    intro: reset
      ? (ar
        ? 'استخدم الكود ده عشان تغيّر كلمة السر بتاعتك على ' + brandName(true) + ':'
        : 'Use this verification code to reset your ' + brandName(false) + ' password:')
      : (ar
        ? 'استخدم الكود ده عشان تكمل على ' + brandName(true) + ':'
        : 'Use this verification code to continue on ' + brandName(false) + ':'),
    code,
    cta: reset && login ? { href: resetLink(login, code), label: ar ? 'تغيير كلمة السر' : 'Reset my password' } : null,
    note: (ar ? 'الكود صالح لمدة ' : 'This code expires in ') + minutes
      + (ar ? ' دقايق وممكن تستخدمه مرة واحدة بس.' : ' minutes and can only be used once.'),
    ignore: ar
      ? 'لو مش إنت اللي طلبت الكود، اتجاهله بأمان.'
      : 'If you did not request this, you can safely ignore this email.',
    footer: brandFooter(ar),
    preheader: (ar ? 'كودك: ' : 'Your code: ') + code
  });
  return {
    subject,
    html,
    text: heading + '\n\n' + code + '\n\n'
      + (ar ? 'الكود صالح لمدة ' : 'This code expires in ') + minutes + (ar ? ' دقايق.' : ' minutes.')
      + (reset && login ? '\n\n' + resetLink(login, code) : '')
  };
}

export function verifyAccountEmail({ link, email, ar, name }) {
  const subject = 'For Verify Your Account';
  const who = firstName(name);
  const html = emailLayout({
    eyebrow: eyebrowLine(ar),
    heading: 'For Verify Your Account',
    greeting: (ar ? 'أهلاً ' : 'Hello ') + (who ? '<b style="color:' + T.title + '">' + esc(who) + '</b>' : '') + (ar ? '،' : ','),
    intro: (ar
      ? 'اضغط على الزرار ده عشان نتأكد من حساب جوجل <b style="color:' + T.title + '">' + esc(email) + '</b> على ' + brandName(true) + '.'
      : 'Tap the button below to verify your Google account <b style="color:' + T.title + '">' + esc(email) + '</b> on ' + brandName(false) + '.'),
    cta: { href: link, label: ar ? 'تأكيد الحساب' : 'Verify my account' },
    note: ar ? 'اللينك صالح لمدة 24 ساعة وممكن تستخدمه مرة واحدة بس.' : 'This link expires in 24 hours and can only be used once.',
    ignore: ar
      ? 'لو مش إنت اللي طلبت ده، اتجاهله بأمان.'
      : 'If you did not request this, you can safely ignore this email.',
    footer: brandFooter(ar),
    preheader: 'For Verify Your Account'
  });
  return {
    subject,
    html,
    text: 'For Verify Your Account\n\n' + (ar ? 'تأكيد الحساب: ' : 'Verify your account: ') + link
  };
}
