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
let lastError = null;
let lastConnectedAt = null;
let starting = false;
let reconnectTimer = null;
let attempts = 0;
let lib = null;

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
    phone: PHONE() ? '+' + PHONE() : null,
    pairingCode: pairingCode || null,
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
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect } = update || {};
      if (connection === 'open') {
        connected = true;
        paired = true;
        attempts = 0;
        pairingCode = null;
        lastError = null;
        lastConnectedAt = new Date().toISOString();
        console.log('[whatsapp] connected as +' + PHONE());
      }
      if (connection === 'close') {
        connected = false;
        const code = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = code === lib.DisconnectReason?.loggedOut;
        lastError = (lastDisconnect?.error?.message || 'connection closed') + (code ? ' (' + code + ')' : '');
        if (loggedOut) {
          paired = false;
          await query("DELETE FROM whatsapp_auth").catch(() => {});
          console.log('[whatsapp] session was logged out; pairing is needed again.');
          return;
        }
        scheduleReconnect();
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

export async function pairNow() {
  if (!sock) await connect();
  if (!sock) return { ok: false, error: lastError || 'Could not start the WhatsApp connection' };
  if (paired && connected) return { ok: true, alreadyPaired: true, status: status() };
  try {
    await requestPairingCode(sock);
    return { ok: true, pairingCode, status: status() };
  } catch (e) {
    lastError = e.message;
    return { ok: false, error: e.message };
  }
}

// The code message. Best effort: an interactive message with a Copy Code button,
// which WhatsApp renders as a quick reply. The code is also in the body, so if the
// interactive form is dropped or refused the plain text still carries it.
export async function sendCodeMessage(phone, code, text) {
  if (!connected || !sock) {
    return { ok: false, provider: 'baileys', notConnected: true, error: 'WhatsApp sender is not connected' };
  }
  const jid = String(phone).replace(/[^0-9]/g, '') + '@s.whatsapp.net';
  try {
    await sock.sendMessage(jid, {
      replyButtons: {
        body: text,
        footer: 'امتحني شكرا',
        buttons: [{ id: 'copy_code', text: 'Copy Code' }],
      },
    });
    return { ok: true, provider: 'baileys', interactive: true };
  } catch (e) {
    lastError = 'interactive send failed: ' + e.message;
    console.log('[whatsapp] button message refused, sending plain text:', e.message);
  }
  try {
    await sock.sendMessage(jid, { text });
    return { ok: true, provider: 'baileys', interactive: false };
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
