import 'dotenv/config';
import mysql from 'mysql2/promise';

const target = process.argv[2];
if (!target) {
  console.error('Usage: node backend/scripts/make-admin.js <phone|username|email>');
  process.exit(1);
}

const url = process.env.MYSQL_URL || process.env.DATABASE_URL;
if (!url) {
  console.error('Set MYSQL_URL (or DATABASE_URL) first, the same one the server uses.');
  process.exit(1);
}

const digits = String(target).replace(/[^0-9]/g, '');
const phone = digits ? (digits.startsWith('00') ? '+' + digits.slice(2) : '+' + digits) : null;

const conn = await mysql.createConnection(url);
try {
  const [rows] = await conn.execute(
    'SELECT id, phone, username, email, role, is_super_admin FROM users WHERE phone=? OR username=? OR (email IS NOT NULL AND email=?) LIMIT 1',
    [phone, target, target]
  );
  if (!rows.length) {
    console.error('No account matches ' + target + '. Sign up on the site first, then run this again.');
    process.exit(2);
  }
  const user = rows[0];
  await conn.execute("UPDATE users SET role='ADMIN', is_super_admin=1 WHERE id=?", [user.id]);
  console.log('Admin ready: ' + (user.username || user.phone || user.email) + ' (id ' + user.id + ').');
  console.log('Sign in with that phone number and your password, then open Admin center.');
} finally {
  await conn.end();
}
