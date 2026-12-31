// Unofficial WhatsApp sender (Baileys) with the auth session kept in MySQL.
//
// Pairing is by code, not QR: on a fresh session the server asks WhatsApp for a
// pairing code for WHATSAPP_PHONE and prints it. The owner types that code into
// WhatsApp on that phone (Linked devices -> Link with phone number). Credentials
// are written to the database, so a restart reconnects without pairing again.
//
// Nothing here throws into the app: if the module is missing or the session is
// not paired, the site keeps running and reports the sender as not connected.

let query = null;
let sock = null;
let connected = false;
let paired = false;
let pairingCode = null;
// When the code was asked for. WhatsApp keeps a code alive for about a minute and
// a second request makes the first one worthless, so the age is tracked and the
// same code is handed back while it is still good.
let pairingIssuedAt = 0;
const PAIRING_CODE_TTL_MS = 60000;
let socketStartedAt = 0;
let lastQr = null;
let lastError = null;
let lastConnectedAt = null;
let starting = false;
let reconnectTimer = null;
let attempts = 0;
let lib = null;
let onNotRequestedHandler = null;
let onMessageButtonHandler = null;

// The wording the person gets when they press the button, and the button itself.
export const NOT_REQUESTED_BUTTON = 'لم أطلب الكود';
export const NOT_REQUESTED_REPLY = 'تم تفعيل الحماية على حسابك وتم تحويلك إلى قسم الدعم، سيتم التواصل معك قريبًا';

// server.js hands in what should happen when the button is pressed: open a
// support ticket, close any session already open on that account, keep a record.
export function onNotRequested(handler) {
  onNotRequestedHandler = handler;
}

// A message sent from the admin center carries its own button id ("msg:<job>:<n>").
// server.js hands in what to say when someone presses it; returning nothing means
// this button has no reply and the press is ignored.
export function onMessageButton(handler) {
  onMessageButtonHandler = handler;
}

const PHONE = () => String(process.env.WHATSAPP_PHONE || '').replace(/[^0-9]/g, '');
const AUTO_PAIR = () => process.env.WHATSAPP_AUTO_PAIR !== '0';

export function configure({ query: q }) {
  query = q;
}

function serialize(value) {
  return JSON.stringify(value, lib ? lib.BufferJSON.replacer : undefined);
}
function deserialize(value) {
  return JSON.parse(value, lib ? lib.BufferJSON.reviver : undefined);
}

// Baileys wants { creds, keys: { get(type, ids), set(data) } }. Both live in one
// table so a restart picks up exactly where the previous run stopped.
function makeAuthState(initialCreds) {
  const creds = initialCreds || lib.initAuthCreds();
  const keys = {
    get: async (type, ids) => {
      const out = {};
      const [rows] = await query('SELECT id,value FROM whatsapp_auth WHERE id LIKE ?', [`key:${type}:%`]);
      const found = new Map(rows.map((r) => [r.id.slice(`key:${type}:`.length), deserialize(r.value)]));
      for (const id of ids) {
        // Baileys expects undefined for a key it has never stored.
        if (found.has(id)) out[id] = found.get(id);
      }
      return out;
    },
    set: async (data) => {
      for (const [type, entries] of Object.entries(data)) {
        for (const [id, value] of Object.entries(entries || {})) {
          const key = `key:${type}:${id}`;
          if (value === null || value === undefined) {
            await query('DELETE FROM whatsapp_auth WHERE id=?', [key]);
          } else {
            await query('INSERT INTO whatsapp_auth(id,value) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)', [key, serialize(value)]);
          }
        }
      }
    },
  };
  const saveCreds = async () => {
    await query('INSERT INTO whatsapp_auth(id,value) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)', ['creds', serialize(creds)]);
  };
  return { state: { creds, keys }, saveCreds };
}

async function loadBaileys() {
  if (lib) return lib;
  const mod = await import('@whiskeysockets/baileys');
  lib = {
    makeWASocket: mod.default || mod.makeWASocket,
    useMultiFileAuthState: mod.useMultiFileAuthState,
    DisconnectReason: mod.DisconnectReason,
    fetchLatestBaileysVersion: mod.fetchLatestBaileysVersion,
    initAuthCreds: mod.initAuthCreds,
    BufferJSON: mod.BufferJSON,
    Browsers: mod.Browsers,
  };
  return lib;
}

export function status() {
  return {
    provider: 'baileys',
    configured: Boolean(PHONE()),
    connected,
    paired,
    hasQr: Boolean(lastQr),
    phone: PHONE() ? '+' + PHONE() : null,
    pairingCode: pairingCode || null,
    pairingCodeAgeMs: pairingCode ? Date.now() - pairingIssuedAt : null,
    pairingCodeExpiresInMs: pairingCode ? Math.max(0, PAIRING_CODE_TTL_MS - (Date.now() - pairingIssuedAt)) : null,
    pairingCodeExpired: Boolean(pairingCode && Date.now() - pairingIssuedAt >= PAIRING_CODE_TTL_MS),
    lastError,
    lastConnectedAt,
    note: connected
      ? 'WhatsApp sender is connected.'
      : paired
        ? 'WhatsApp session is saved but not connected right now; the server keeps retrying.'
        : 'WhatsApp sender is not paired yet. The site runs, but verification codes cannot be sent.',
  };
}

async function requestPairingCode(socket) {
  const code = await socket.requestPairingCode(PHONE());
  pairingCode = code;
  pairingIssuedAt = Date.now();
  const pretty = String(code).length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
  console.log('============================================================');
  console.log(' WhatsApp sender pairing code: ' + pretty);
  console.log(' On the phone with number +' + PHONE() + ': WhatsApp -> Settings ->');
  console.log(' Linked devices -> Link with phone number, then type the code.');
  console.log(' The code expires in a few minutes. The session is saved in MySQL.');
  console.log('============================================================');
  return code;
}

async function connect() {
  if (!query) {
    lastError = 'Database not wired into the WhatsApp module';
    return;
  }
  if (!PHONE()) {
    lastError = 'WHATSAPP_PHONE is not set';
    console.log('[whatsapp] WHATSAPP_PHONE is not set; the sender stays disconnected.');
    return;
  }
  try {
    await loadBaileys();
  } catch (e) {
    lastError = 'The WhatsApp library is not installed';
    console.log('[whatsapp] @whiskeysockets/baileys is not installed; the sender stays disconnected.');
    return;
  }
  try {
    const [rows] = await query("SELECT value FROM whatsapp_auth WHERE id='creds' LIMIT 1");
    const saved = rows[0] ? deserialize(rows[0].value) : null;
    const { state, saveCreds } = makeAuthState(saved);
    paired = Boolean(state.creds && state.creds.registered);
    let version;
    try { ({ version } = await lib.fetchLatestBaileysVersion()); } catch {}
    const opts = {
      auth: state,
      ...(version ? { version } : {}),
      printQRInTerminal: false,
      markOnlineOnConnect: false,
      syncFullHistory: false,
      logger: { level: 'silent', child() { return this; }, trace() {}, debug() {}, info() {}, warn() {}, error() {}, fatal() {} },
    };
    if (lib.Browsers) opts.browser = lib.Browsers.ubuntu('Chrome');
    sock = lib.makeWASocket(opts);
    socketStartedAt = Date.now();
    // Keep a handle on this socket: a close event from an older socket must never
    // clear the socket that replaced it.
    const socket = sock;
    sock.ev.on('creds.update', saveCreds);
    // A pressed button arrives as an ordinary inbound message. Only the id we
    // issued ("notrequested:<phone>:<purpose>") is acted on; everything else on
    // this number is ignored, so the bot never chats back to strangers.
    sock.ev.on('messages.upsert', async (update) => {
      try {
        if (!update || update.type !== 'notify') return;
        for (const m of update.messages || []) {
          if (!m || !m.message || m.key?.fromMe) continue;
          const id = pressedButtonId(m.message);
          if (!id) continue;
          // A button from a message sent in the admin center: answer with the text
          // the sender wrote for it, if they wrote one.
          if (id.startsWith('msg:')) {
            const pressPhone = digits(String(m.key?.remoteJid || '').split('@')[0]);
            try {
              const reply = onMessageButtonHandler ? await onMessageButtonHandler({ id, phone: pressPhone }) : null;
              if (reply) await sock.sendMessage(m.key.remoteJid, { text: String(reply) }, { quoted: m });
            } catch (e) {
              console.log('[whatsapp] could not answer a message button:', e.message);
            }
            continue;
          }
          if (!id.startsWith('notrequested:')) continue;
          const parts = id.split(':');
          const phone = digits(parts[1]) || digits(String(m.key?.remoteJid || '').split('@')[0]);
          const purpose = String(parts[2] || 'SIGNUP').toUpperCase() === 'RESET' ? 'RESET' : 'SIGNUP';
          try {
            if (onNotRequestedHandler) await onNotRequestedHandler({ phone, purpose });
          } catch (e) {
            console.log('[whatsapp] could not record the "not requested" press:', e.message);
          }
          try {
            await sock.sendMessage(m.key.remoteJid, { text: NOT_REQUESTED_REPLY }, { quoted: m });
          } catch (e) {
            console.log('[whatsapp] could not answer the "not requested" press:', e.message);
          }
        }
      } catch (e) {
        console.log('[whatsapp] inbound message handling failed:', e.message);
      }
    });
    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect } = update || {};
      if (update && update.qr) {
        lastQr = String(update.qr);
        console.log('[whatsapp] QR ready — open Admin Center -> WhatsApp to scan it.');
      }
      if (connection === 'open') {
        connected = true;
        paired = true;
        attempts = 0;
        pairingCode = null;
        lastQr = null;
        lastError = null;
        lastConnectedAt = new Date().toISOString();
        console.log('[whatsapp] connected as +' + PHONE());
      }
      if (connection === 'close') {
        connected = false;
        lastQr = null;
        // A closed socket takes its code with it.
        pairingCode = null;
        pairingIssuedAt = 0;
        // A closed socket cannot be reused: requestPairingCode() on it throws
        // "Connection Closed" forever, which is what made the admin button and
        // the QR dialog fail after the session dropped. Drop it here so the next
        // connect() builds a fresh one.
        if (sock === socket) sock = null;
        const code = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = code === lib.DisconnectReason?.loggedOut;
        lastError = (lastDisconnect?.error?.message || 'connection closed') + (code ? ' (' + code + ')' : '');
        // Always say why it closed; a silent close is what left this undiagnosed.
        console.log('[whatsapp] connection closed: ' + lastError);
        if (loggedOut) {
          paired = false;
          await query("DELETE FROM whatsapp_auth").catch(() => {});
          console.log('[whatsapp] session was logged out; pairing is needed again.');
        }
        // Reconnect either way: an unpaired socket still shows a QR and accepts a
        // pairing code, so the admin page has something to offer.
        scheduleReconnect();
        return;
      }
    });
    if (!paired && AUTO_PAIR()) {
      // The socket has to be open before WhatsApp accepts a pairing request; the
      // first qr/connecting update is the point where it is.
      try {
        if (typeof sock.waitForConnectionUpdate === 'function') {
          // The qr update means the noise handshake finished and WhatsApp will
          // accept a pairing request for this socket.
          await sock.waitForConnectionUpdate((u) => Boolean(u && u.qr), 30000);
        } else {
          await new Promise((r) => setTimeout(r, 4000));
        }
        await requestPairingCode(sock);
      } catch (e) {
        lastError = e.message;
        console.log('[whatsapp] pairing request failed:', e.message);
      }
    } else if (!paired) {
      lastError = 'Not paired. Set WHATSAPP_AUTO_PAIR=1 or pair from the admin page.';
      console.log('[whatsapp] no session yet and WHATSAPP_AUTO_PAIR=0; waiting.');
    }
  } catch (e) {
    lastError = e.message;
    console.log('[whatsapp] connect failed:', e.message);
    scheduleReconnect();
  }
}

function scheduleReconnect() {
  if (reconnectTimer) return;
  attempts += 1;
  const delay = Math.min(60000, 5000 * attempts);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    // Never replace the socket that is holding a live pairing code: doing that
    // silently kills the code the owner is typing, which is what "Couldn't link
    // device" was.
    if (pairingCode && Date.now() - pairingIssuedAt < PAIRING_CODE_TTL_MS) return;
    if (!connected) connect();
  }, delay);
}

export async function start() {
  if (starting) return status();
  starting = true;
  await connect();
  starting = false;
  return status();
}

// WhatsApp only accepts a pairing request once the noise handshake is done, and
// the first qr/connecting update is the point where it is. Without this wait the
// request goes out on a socket that is not ready and fails with "Connection
// Closed" even though the connection is healthy.
async function waitForPairingWindow(socket, timeoutMs = 30000) {
  if (!socket) return false;
  if (lastQr) return true;
  try {
    if (typeof socket.waitForConnectionUpdate === 'function') {
      await socket.waitForConnectionUpdate((u) => Boolean(u && u.qr), timeoutMs);
      return Boolean(sock);
    }
  } catch (e) {
    // Fall through to the plain wait: the socket may still be usable.
  }
  await new Promise((r) => setTimeout(r, 4000));
  return Boolean(sock);
}

export async function pairNow({ force = false } = {}) {
  if (paired && connected) return { ok: true, alreadyPaired: true, status: status() };
  // One code at a time. Asking again makes WhatsApp throw the previous code away,
  // so an unexpired one is handed back instead of replaced, unless the owner
  // pressed "New code" on purpose.
  if (!force && pairingCode && Date.now() - pairingIssuedAt < PAIRING_CODE_TTL_MS) {
    return { ok: true, pairingCode, reused: true, status: status() };
  }
  // WhatsApp ties the code to the handshake that asked for it. A socket that has
  // been sitting on a QR for hours no longer yields a code a phone can use, so
  // every pairing starts from a fresh socket.
  const socketAge = sock ? Date.now() - socketStartedAt : Infinity;
  if (!sock || socketAge > 15000) {
    if (sock) {
      const old = sock;
      sock = null;
      try { old.ev?.removeAllListeners?.('connection.update'); } catch {}
      try { await old.end?.(undefined); } catch {}
    }
    pairingCode = null;
    pairingIssuedAt = 0;
    lastQr = null;
    await connect();
  }
  if (!sock) return { ok: false, error: lastError || 'Could not start the WhatsApp connection' };
  // A fresh connect() may have asked for a code by itself (auto-pair); asking
  // again here would throw that one away.
  if (pairingCode && Date.now() - pairingIssuedAt < PAIRING_CODE_TTL_MS) {
    return { ok: true, pairingCode, status: status() };
  }
  try {
    await waitForPairingWindow(sock);
    if (!sock) return { ok: false, error: lastError || 'The connection closed before pairing could start' };
    await requestPairingCode(sock);
    return { ok: true, pairingCode, status: status() };
  } catch (e) {
    lastError = e.message;
    console.log('[whatsapp] pairing request failed:', e.message);
    return { ok: false, error: e.message };
  }
}

// The id of the button the person pressed, whichever shape WhatsApp delivered:
// a quick-reply button, a template button, a list row, or a native-flow button.
export function pressedButtonId(message) {
  if (!message) return null;
  if (message.buttonsResponseMessage?.selectedButtonId) return String(message.buttonsResponseMessage.selectedButtonId);
  if (message.templateButtonReplyMessage?.selectedId) return String(message.templateButtonReplyMessage.selectedId);
  if (message.listResponseMessage?.singleSelectReply?.selectedRowId) return String(message.listResponseMessage.singleSelectReply.selectedRowId);
  const params = message.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
  if (params) {
    try { const parsed = JSON.parse(params); if (parsed && parsed.id) return String(parsed.id); } catch {}
  }
  return null;
}

function digits(value) {
  return String(value || '').replace(/[^0-9]/g, '');
}

// A verification message with one button under it. If WhatsApp refuses the
// buttons, the caller falls back to plain text: the code has to arrive either way.
export async function sendVerification(phone, text, buttonLabel, buttonId) {
  if (!connected || !sock) {
    return { ok: false, provider: 'baileys', notConnected: true, error: 'WhatsApp sender is not connected' };
  }
  const jid = digits(phone) + '@s.whatsapp.net';
  try {
    // replyButtons is the shape this Baileys builds into native flow quick
    // replies, the one form both WhatsApp Web and the phone apps render. The old
    // `buttons` key is refused outright by the library now.
    const sent = await sock.sendMessage(jid, {
      replyButtons: {
        body: text,
        footer: 'امتحني شكرا',
        buttons: [{ id: String(buttonId), text: String(buttonLabel) }],
      },
    });
    return { ok: true, provider: 'baileys', withButton: true, messageId: sent?.key?.id || null };
  } catch (e) {
    lastError = e.message;
    return { ok: false, provider: 'baileys', error: e.message };
  }
}

export async function sendText(phone, text) {
  if (!connected || !sock) {
    return { ok: false, provider: 'baileys', notConnected: true, error: 'WhatsApp sender is not connected' };
  }
  try {
    const jid = String(phone).replace(/[^0-9]/g, '') + '@s.whatsapp.net';
    await sock.sendMessage(jid, { text });
    return { ok: true, provider: 'baileys' };
  } catch (e) {
    lastError = e.message;
    return { ok: false, provider: 'baileys', error: e.message };
  }
}

// The QR payload the current socket is showing, if any. Baileys emits a fresh
// one every ~20s while an unpaired socket waits for a scan.
export function currentQr() {
  return lastQr;
}

// Wait for the socket to produce a QR code: connect if needed, then poll.
export async function waitForQr(timeoutMs = 15000) {
  if (lastQr) return lastQr;
  if (!sock) {
    // Start the socket without waiting for it: the first QR arrives a moment later.
    if (timeoutMs <= 0) { connect().catch(() => {}); return null; }
    await connect();
    if (!sock) return null;
  }
  if (timeoutMs <= 0) return lastQr || null;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (lastQr) return lastQr;
    if (connected) return null;
    await new Promise((r) => setTimeout(r, 400));
  }
  return lastQr;
}
