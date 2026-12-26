# Exam Center

A public exam site. Anyone with an account can build and run exams; anyone taking an exam just needs the link or the code and a name. Node.js/Express + MySQL + vanilla HTML/CSS/JS.

## How it works

- **Creators sign up** with name, email, WhatsApp phone number and password. Each account sees only its own exams and results.
- **Takers need no account.** They open the exam link (`/e/<code>`), or paste the code on the home page, type their name and start. A taker record is created behind the scenes for the attempt so the one-device lock and results work.
- **One admin role** (the site owner) manages accounts and sees everything.

## Accounts and sign-in

- Sign-up starts with the phone number. A 4-digit code goes to that number on WhatsApp; the code creates the account. Then the person picks a username (lowercase letters, digits, `_` and `-`, 3 to 32 characters, unique) and a password (8 characters or more). Email is optional.
- Sign-in accepts the phone number, the username or the email, plus the password.
- Forgot password sends a 4-digit code to the number on the account, then the change-password page asks for the new password twice.

## WhatsApp sender

All WhatsApp delivery sits behind `backend/src/whatsapp/provider.js`; nothing else in the app talks to a provider. Pick one with `WHATSAPP_PROVIDER`:

- `stub` (default): codes are only written to the server log. Outside production the API also returns the code so the flow can be tested. Nothing is sent.
- `baileys`: the unofficial WhatsApp Web client on a spare number (`backend/src/whatsapp/baileys.js`).
  - Pairing is by code, not QR. On a fresh session the server asks WhatsApp for a pairing code for `WHATSAPP_PHONE` and prints it in the log: on that phone open WhatsApp, Settings, Linked devices, Link with phone number, and type the code.
  - The session is stored in MySQL (`whatsapp_auth`), so a restart reconnects without pairing again.
  - The connection is opened at start-up and retried automatically if it drops. A logged-out session is cleared and needs pairing again.
  - If the session is not paired or the connection is down, the site keeps running: `GET /api/health` reports `whatsapp.connected`, and sign-up says the sender is not connected instead of pretending a code was sent.

## What the exam does

- Builder: MCQ, True/False, Short and Long questions, points per question, optional start and end time, optional duration, autosaved draft.
- Taking: live timer, answers saved as they type, one-device binding per attempt, screenshot-attempt logging, auto-lock when the taker leaves the exam screen, handwritten photo answers on Long questions (compressed in the browser, stored in MySQL).
- Grading: objective questions are graded automatically on submit; Short and Long answers are graded by the exam owner, who can also unlock a locked attempt or delete a submission.
- Live: the owner sees submissions as they arrive, can review every answer, and has a per-exam activity log.

## Run locally

1. Create the MySQL database.
2. Run `database/schema.sql` (optional: if the database is completely empty, the server creates the base tables from that same file on first start).
3. Set `MYSQL_URL` and `SESSION_SECRET`.
4. `npm install`
5. `npm start`
6. Open `http://localhost:3000`.

For development use `npm run dev`.

### MySQL 8 and the password hash

MySQL 8 stores passwords with `caching_sha2_password`. Over a connection without TLS the driver has to fetch the server's RSA key to hash the password, and it refuses that by default. Two ways through:

- Local database in development: nothing to do. When `MYSQL_URL` points at `localhost`, `127.0.0.1` or `::1` and `NODE_ENV` is not `production`, the server allows the key retrieval for that connection and logs one line about it.
- Anywhere else, or in production: connect over TLS, or append `?allowPublicKeyRetrieval=true` to `MYSQL_URL` if you accept that risk on that network. The server never turns it on silently outside a local development connection.

## First account

After the schema is loaded:

```
npm run create-admin
```

It asks for an email, a name and a password, then creates (or promotes) the admin account. Sign-up on the site creates ordinary creator accounts.

## Environment

Required:

```
NODE_ENV=production
MYSQL_URL=mysql://USER:PASSWORD@HOST:3306/DATABASE
SESSION_SECRET=<32+ random characters>
```

Optional (device push notifications):

```
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:admin@example.com
FRONTEND_URL=https://your-domain
```

## Roles

- `CREATOR` — builds and owns exams, grades, unlocks, sees its own submissions and logs. Every sign-up gets this.
- `ADMIN` — the site owner. Manages creator accounts and sees every exam and log.
- `TAKER` — created automatically per attempt, never signed into. Holds the taker's name, so one person cannot open the same exam twice from a second device.

Permissions live in MySQL; `MANAGE_EXAMS` gates exam creation, grading and unlocking. The Super Admin flag grants every permission.

## Sessions and cookies

The session cookie is `SameSite=Lax` on a plain http site and `SameSite=None; Secure` once the site is https (production, or an https `FRONTEND_URL`). Browsers reject `SameSite=None` without `Secure`, which is why a local run on http must not ask for it. Production must be served over https, otherwise the browser will not keep the cookie.

## Hosting

Needs a long-running Node 20+ process and MySQL 8 (SSE live updates and MySQL-backed sessions rule out static hosting). `GET /api/health` checks the database. Nothing is deployed yet.
