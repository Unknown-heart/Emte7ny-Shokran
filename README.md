# Exam Center

A public exam site. Anyone with an account can build and run exams; anyone taking an exam just needs the link or the code and a name. Node.js/Express + MySQL + vanilla HTML/CSS/JS.

## How it works

- **Creators sign up** with name, email, WhatsApp phone number and password. Each account sees only its own exams and results.
- **Takers need no account.** They open the exam link (`/e/<code>`), or paste the code on the home page, type their name and start. A taker record is created behind the scenes for the attempt so the one-device lock and results work.
- **One admin role** (the site owner) manages accounts and sees everything.

## What the exam does

- Builder: MCQ, True/False, Short and Long questions, points per question, optional start and end time, optional duration, autosaved draft.
- Taking: live timer, answers saved as they type, one-device binding per attempt, screenshot-attempt logging, auto-lock when the taker leaves the exam screen, handwritten photo answers on Long questions (compressed in the browser, stored in MySQL).
- Grading: objective questions are graded automatically on submit; Short and Long answers are graded by the exam owner, who can also unlock a locked attempt or delete a submission.
- Live: the owner sees submissions as they arrive, can review every answer, and has a per-exam activity log.

## Run locally

1. Create the MySQL database.
2. Run `database/schema.sql`.
3. Set `MYSQL_URL` and `SESSION_SECRET`.
4. `npm install`
5. `npm start`
6. Open `http://localhost:3000`.

For development use `npm run dev`.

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

## Hosting

Needs a long-running Node 20+ process and MySQL 8 (SSE live updates and MySQL-backed sessions rule out static hosting). `GET /api/health` checks the database. Nothing is deployed yet.
