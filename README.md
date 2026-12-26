# B4 Exams

Exam-only site for the B4 Telecommunication class. Node.js/Express + MySQL + vanilla HTML/CSS/JS, carved out of the B4-Class portal.

## What it does

- Teachers build exams: MCQ, True/False, Short and Long questions, points per question, optional deadline and duration, subject, autosaved builder draft.
- Students take an exam in a fullscreen page with a live timer, answers saved as they type, one-device binding, screenshot-attempt logging, and auto-lock if they leave the exam screen.
- Objective questions are graded automatically; Short and Long answers are graded by the teacher, who can also unlock a locked attempt or delete a submission.
- Teachers see submissions live, can review every answer, and have an exam-only activity log.
- Handwritten photo answers are supported on Long questions (client-side compression, stored in MySQL).

## Run locally

1. Create the MySQL database.
2. Run `database/schema.sql`.
3. Run `database/seed.sql` (the class roster and subjects).
4. Set `MYSQL_URL` and `SESSION_SECRET`.
5. `npm install`
6. `npm start`
7. Open `http://localhost:3000`.

For development use `npm run dev`.

## First account

After the schema is loaded:

```
npm run create-admin
```

That creates (or promotes) the Super Admin. From the Admin Center, add student and teacher accounts, then hand out the one-time account links.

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

`STUDENT` and `TEACHER`. Permissions live in MySQL; `MANAGE_EXAMS` gates exam creation, grading and unlocking. The Super Admin flag grants every permission.

## Hosting

Needs a long-running Node 20+ process and MySQL 8 (SSE live updates and MySQL-backed sessions rule out static hosting). `GET /api/health` checks the database.
