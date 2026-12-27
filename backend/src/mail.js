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

// Plain, light HTML: SendLib relays through a personal Gmail account, and a
// short message with one link lands in the inbox far more reliably than a
// designed template.
function wrap(title, lines) {
  return '<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#1b1725">'
    + '<p style="font-size:17px;font-weight:700;margin:0 0 14px">' + title + '</p>'
    + lines.join('')
    + '<p style="color:#8a8794;font-size:12px;margin-top:26px">امتحني شكرا</p>'
    + '</div>';
}
function p(text) {
  return '<p style="margin:0 0 12px">' + text + '</p>';
}

export function codeEmail({ code, minutes, purpose, ar }) {
  const subject = purpose === 'RESET'
    ? (ar ? 'كود استعادة كلمة السر' : 'Your password reset code')
    : (ar ? 'كود التحقق' : 'Your verification code');
  const html = wrap(ar ? 'كود التحقق الخاص بك' : 'Your code', [
    p(ar ? 'استخدم الكود ده عشان تكمل:' : 'Use this code to continue:'),
    '<p style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:30px;font-weight:700;letter-spacing:8px;margin:0 0 14px">' + code + '</p>',
    p((ar ? 'الكود صالح لمدة ' : 'It works for ') + minutes + (ar ? ' دقايق.' : ' minutes.')),
    p(ar ? 'لو مش إنت اللي طلبت الكود، اتجاهله.' : 'If you did not ask for this, you can ignore this email.')
  ]);
  return { subject, html, text: code };
}

// The account verification email. The heading has to read "For Verify Your
// Account", so that is the subject and the first line of the message.
export function verifyAccountEmail({ link, email, ar }) {
  const subject = 'For Verify Your Account';
  const html = wrap('For Verify Your Account', [
    p((ar ? 'اضغط على اللينك ده عشان نتأكد من حساب جوجل ' : 'Tap the link below to verify your Google account ') + '<b>' + email + '</b>' + (ar ? ' على امتحني شكرا.' : ' on امتحني شكرا.')),
    '<p style="margin:0 0 18px"><a href="' + link + '" style="display:inline-block;background:#7c3aed;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700">'
      + (ar ? 'تأكيد الحساب' : 'Verify my account') + '</a></p>',
    p(ar ? 'لو الزرار مش شغال، افتح اللينك ده:' : 'If the button does not work, open this link:'),
    '<p style="margin:0 0 12px;word-break:break-all;color:#5b5566;font-size:13px">' + link + '</p>',
    p(ar ? 'اللينك صالح لمدة 24 ساعة.' : 'The link works for 24 hours.')
  ]);
  return { subject, html, text: 'For Verify Your Account\n\n' + link };
}
