import 'dotenv/config';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import readline from 'node:readline';

const url=process.env.MYSQL_URL||process.env.DATABASE_URL;
if(!url){console.error('MYSQL_URL or DATABASE_URL is required.');process.exit(1);}
const rl=readline.createInterface({input:process.stdin,output:process.stdout});
const ask=q=>new Promise(r=>rl.question(q,r));
try{
  const email=String(await ask('Admin email: ')).trim().toLowerCase();
  const name=String(await ask('Admin name: ')).trim()||email.split('@')[0];
  const password=await ask('Admin password (8+ chars): ');
  if(!email||!email.includes('@')||password.length<8)throw new Error('A valid email and an 8+ character password are required.');
  const db=mysql.createPool(url);
  const hash=await bcrypt.hash(password,12);
  const [existing]=await db.query('SELECT id FROM users WHERE LOWER(email)=LOWER(?) LIMIT 1',[email]);
  if(existing[0]){
    await db.query("UPDATE users SET password_hash=?,is_super_admin=1,role='ADMIN',status='ACTIVE' WHERE id=?",[hash,existing[0].id]);
    console.log('Existing account promoted to Admin. ID:',existing[0].id);
  }else{
    const [r]=await db.query("INSERT INTO users(email,display_name,password_hash,role,is_super_admin,status) VALUES(?,?,?,'ADMIN',1,'ACTIVE')",[email,name.slice(0,120),hash]);
    console.log('Admin created. ID:',r.insertId);
  }
  await db.end();
}catch(e){console.error(e.message);process.exitCode=1;}finally{rl.close();}
