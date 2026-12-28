// WhatsApp delivery seam.
//
// Nothing else in the app knows how a code reaches a phone. The only functions
// anything outside this folder calls are sendVerificationCode(), whatsappStatus()
// and startWhatsApp().
//
// Configuration
//   WHATSAPP_PROVIDER     stub (default) | baileys | meta
//   WHATSAPP_PHONE        E.164 number the sender uses, e.g. +201101891816
//   WHATSAPP_AUTO_PAIR    default 1: request a pairing code when the session is new
//   WHATSAPP_STUB_ECHO    default on outside production; the API then also returns
//                         the code so local runs and tests can continue without a
//                         real provider. Never enable in production.

import * as baileys from './baileys.js';

const PROVIDER = (process.env.WHATSAPP_PROVIDER || 'stub').toLowerCase();

export function providerName() {
  return PROVIDER;
}

export function isConfigured() {
  if (PROVIDER === 'stub') return true;
  if (PROVIDER === 'baileys') return Boolean(process.env.WHATSAPP_PHONE);
  if (PROVIDER === 'meta') return Boolean(process.env.WHATSAPP_META_TOKEN && process.env.WHATSAPP_META_PHONE_ID);
  return false;
}

// Local development and tests only.
export function echoCodes() {
  if (PROVIDER !== 'stub') return false;
  if (process.env.NODE_ENV === 'production') return false;
  return process.env.WHATSAPP_STUB_ECHO !== '0';
}

// The message the person receives: a line of text, a blank line, then the code on
// its own line inside WhatsApp monospace. A long press on a monospace line selects
// it, so the code can be copied on the phone. No buttons: WhatsApp has no button
// that copies text on the recipient's phone, and a quick reply would only send a
// message back.
export function verificationMessage(code, purpose = 'SIGNUP', minutes = 10) {
  const action = String(purpose).toUpperCase() === 'RESET' ? 'تغيير كلمة السر' : 'إنشاء حسابك';
  return 'كود التحقق بتاعك في امتحني شكرا\n\n*' + String(code) + '*\n\n' +
    'الكود ده عشان ' + action + '، وصالح ' + minutes + ' دقايق.';
}

// The id the button carries back. It names the number and what the code was for,
// so the server knows whose account to protect when the button is pressed.
export function notRequestedButtonId(phone, purpose) {
  const clean = String(phone || '').replace(/[^0-9]/g, '');
  const kind = String(purpose || '').toUpperCase() === 'RESET' ? 'RESET' : 'SIGNUP';
  return 'notrequested:' + clean + ':' + kind;
}

function messageFor(purpose, code) {
  const minutes = Number(process.env.WHATSAPP_CODE_MINUTES || 10) || 10;
  return verificationMessage(code, purpose, minutes);
}

export function configureWhatsApp({ query }) {
  baileys.configure({ query });
}

// server.js registers what a "I did not request this code" press does on its side.
export function onCodeNotRequested(handler) {
  baileys.onNotRequested(handler);
}

export async function startWhatsApp() {
  if (PROVIDER !== 'baileys') return { started: false, provider: PROVIDER };
  return baileys.start();
}

// The QR code the admin can scan from WhatsApp, as a data URL. Uses the qrcode
// package when it is installed; the pairing code path stays available either way.
export async function whatsappQrImage(timeoutMs = 15000) {
  if (PROVIDER !== 'baileys') {
    return { ok: false, provider: PROVIDER, error: 'The WhatsApp sender is not set to baileys, so there is nothing to pair.' };
  }
  const st = baileys.status();
  if (st.connected) return { ok: false, provider: PROVIDER, error: 'This number is already connected.', alreadyConnected: true, status: st };
  // timeoutMs 0 means "answer now": the caller polls instead of holding a request
  // open while WhatsApp generates the first code, which is what made the dialog
  // look empty the first time it was opened.
  const raw = timeoutMs > 0 ? await baileys.waitForQr(timeoutMs) : await baileys.waitForQr(0);
  if (!raw) {
    const after = baileys.status();
    if (after.connected) return { ok: false, provider: PROVIDER, error: 'This number is already connected.', alreadyConnected: true, status: after };
    return { ok: false, provider: PROVIDER, pending: true, error: after.lastError || null, status: after };
  }
  let QRCode = null;
  try { QRCode = (await import('qrcode')).default; } catch (e) { QRCode = null; }
  if (!QRCode) {
    return { ok: false, provider: PROVIDER, error: 'The qrcode package is not installed on the server, so the QR cannot be drawn. Use the pairing code instead.', status: baileys.status() };
  }
  try {
    const dataUrl = await QRCode.toDataURL(raw, { margin: 1, width: 360, errorCorrectionLevel: 'M' });
    return { ok: true, provider: PROVIDER, qr: dataUrl, status: baileys.status() };
  } catch (e) {
    return { ok: false, provider: PROVIDER, error: 'Could not draw the QR code: ' + e.message, status: baileys.status() };
  }
}

export function whatsappStatus() {
  if (PROVIDER === 'stub') return { provider: 'stub', configured: true, connected: true, paired: true, phone: null, note: 'Stub sender: codes are logged, nothing leaves the machine.' };
  if (PROVIDER === 'baileys') return baileys.status();
  return { provider: PROVIDER, configured: isConfigured(), connected: false, paired: false, phone: null };
}

/**
 * Send a verification code to a phone number.
 * @param {{phone:string, code:string, purpose:'SIGNUP'|'RESET'}} input
 * @returns {Promise<{ok:boolean, provider:string, error?:string, notConnected?:boolean}>}
 */
export async function sendVerificationCode({ phone, code, purpose }) {
  const text = messageFor(purpose, code);

  if (PROVIDER === 'stub') {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[whatsapp:stub] ${purpose} -> ${phone}\n${text}`);
    }
    return { ok: true, provider: 'stub' };
  }

  if (PROVIDER === 'baileys') {
    const withButton = await baileys.sendVerification(phone, text, baileys.NOT_REQUESTED_BUTTON, notRequestedButtonId(phone, purpose));
    if (withButton.ok) return withButton;
    // Some WhatsApp accounts refuse buttons. The code still has to arrive, so it
    // goes out as plain text and the sender reports that the button was dropped.
    const plain = await baileys.sendText(phone, text);
    if (plain.ok) return { ...plain, withButton: false, buttonError: withButton.error || null };
    return plain;
  }

  if (PROVIDER === 'meta') {
    // Placeholder for the WhatsApp Cloud API.
    // Expected wiring: POST https://graph.facebook.com/v21.0/<WHATSAPP_META_PHONE_ID>/messages
    //   with WHATSAPP_META_TOKEN and a template approved for authentication codes.
    return { ok: false, provider: 'meta', error: 'WhatsApp provider is not wired up yet' };
  }

  return { ok: false, provider: PROVIDER, error: 'Unknown WhatsApp provider' };
}
