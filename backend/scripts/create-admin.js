import 'dotenv/config';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import readline from 'node:readline';

const url=process.env.MYSQL_URL||process.env.DATABASE_URL;
if(!url){console.error('MYSQL_URL or DATABASE_URL is required.');process.exit(1);}
const rl=readline.createInterface({input:process.stdin,output:process.stdout});
const ask=q=>new Promise(r=>rl.question(q,r));
const USERNAME_RE=/^[a-z0-9_-]{3,32}$/;
function normalizePhone(value){
  let digits=String(value||'').replace(/[^0-9]/g,'');
  if(!digits)return null;
  if(digits.startsWith('00'))digits=digits.slice(2);
  if(digits.length<8||digits.length>15)return null;
  return '+'+digits;
}
try{
  const username=String(await ask('Admin username (lowercase letters, digits, _ or -): ')).trim().toLowerCase();
  const email=String(await ask('Admin email (optional, Enter to skip): ')).trim().toLowerCase();
  const phone=normalizePhone(await ask('Admin WhatsApp number (optional, Enter to skip): '));
  const name=String(await ask('Admin name: ')).trim()||username;
  const password=await ask('Admin password (8+ chars): ');
  if(!USERNAME_RE.test(username))throw new Error('Username must be 3 to 32 characters: lowercase letters, digits, underscore or hyphen.');
  if(email&&!email.includes('@'))throw new Error('That email address does not look right.');
  if(password.length<8)throw new Error('The password must be at least 8 characters.');
  const db=mysql.createPool(url);
  const hash=await bcrypt.hash(password,12);
  const [existing]=await db.query('SELECT id FROM users WHERE username=? LIMIT 1',[username]);
  if(existing[0]){
    await db.query("UPDATE users SET email=COALESCE(?,email),phone=COALESCE(?,phone),phone_verified=IF(? IS NULL,phone_verified,1),display_name=?,password_hash=?,is_super_admin=1,role='ADMIN',status='ACTIVE' WHERE id=?",[email||null,phone,phone,name.slice(0,120),hash,existing[0].id]);
    console.log('Existing account promoted to Admin. ID:',existing[0].id);
  }else{
    const [r]=await db.query("INSERT INTO users(email,phone,username,phone_verified,display_name,password_hash,role,is_super_admin,status) VALUES(?,?,?,?,?,?,'ADMIN',1,'ACTIVE')",[email||null,phone,username,phone?1:0,name.slice(0,120),hash]);
    console.log('Admin created. ID:',r.insertId);
  }
  await db.end();
}catch(e){console.error(e.message);process.exitCode=1;}finally{rl.close();}
