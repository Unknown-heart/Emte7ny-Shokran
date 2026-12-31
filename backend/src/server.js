import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import MySQLStoreFactory from 'express-mysql-session';
import bcrypt from 'bcryptjs';
import { sendVerificationCode, providerName, isConfigured, echoCodes, whatsappStatus, startWhatsApp, configureWhatsApp, whatsappQrImage, onCodeNotRequested } from './whatsapp/provider.js';
import * as whatsappBaileys from './whatsapp/baileys.js';
import { sendMail, mailConfigured, codeEmail, verifyAccountEmail } from './mail.js';
import { extractExamFromSource } from './examImport.js';
import { ensureSchema } from './schema.js';
import crypto from 'crypto';
import mysql from 'mysql2/promise';
import multer from 'multer';
import webpush from 'web-push';
import QRCode from 'qrcode';
import { PNG } from 'pngjs';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
if (process.env.NODE_ENV === 'production' && (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32)) {
  throw new Error('SESSION_SECRET must be set to at least 32 characters in production');
}
const PORT = Number(process.env.PORT || 3000);

const mysqlUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;

// MySQL 8 answers with caching_sha2_password. Over a connection without TLS the
// driver has to fetch the server's RSA key to hash the password, and mysql2
// refuses that unless it is asked to. Locally that is a normal setup, so allow it
// for a local host in development only; a remote host or production never gets it
// silently, and an explicit ?allowPublicKeyRetrieval= in the URL always wins.
function poolOptionsFromUrl(raw) {
  const options = { uri: raw, charset: 'utf8mb4' };
  try {
    const parsed = new URL(raw);
    const host = String(parsed.hostname || '').replace(/^\[|\]$/g, '').toLowerCase();
    const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local');
    const asked = parsed.searchParams.get('allowPublicKeyRetrieval');
    const wantsTls = parsed.searchParams.has('ssl') || parsed.searchParams.has('ssl-mode');
    if (asked === null && !wantsTls && isLocal && process.env.NODE_ENV !== 'production') {
      options.allowPublicKeyRetrieval = true;
      console.log('[db] local MySQL over a plain connection: allowing public key retrieval for the password hash (development only).');
    }
  } catch (e) {
    console.error('[db] could not parse MYSQL_URL:', e.message);
  }
  return options;
}

const pool = mysqlUrl
  ? mysql.createPool(poolOptionsFromUrl(mysqlUrl))
  : mysql.createPool({
      host: process.env.MYSQLHOST,
      port: Number(process.env.MYSQLPORT || 3306),
      user: process.env.MYSQLUSER,
      password: process.env.MYSQLPASSWORD,
      database: process.env.MYSQLDATABASE,
      waitForConnections: true,
      connectionLimit: 10,
      charset: 'utf8mb4'
    });

const frontend = process.env.FRONTEND_URL || '';
const corsOptions = frontend
  ? { origin: frontend, credentials: true }
  : { origin: true, credentials: true };

// A SameSite=None cookie is only accepted by browsers when it is also Secure, so
// pairing it with a plain http site (localhost, a LAN address) silently threw the
// session cookie away: sign-in succeeded and the page still said Guest. Use None
// only where the cookie really is Secure, which means https.
const secureCookie = process.env.NODE_ENV === 'production' || /^https:\/\//i.test(frontend);

app.set('trust proxy', 1);
app.use(cors(corsOptions));
app.use(express.json({ limit: '2mb' }));

// Push a single lightweight "data changed" event after successful write requests.
// The browser then syncs the current state silently instead of reloading the page.
app.use((req,res,next)=>{
  const method=String(req.method||'GET').toUpperCase();
  const path=String(req.path||req.url||'');
  const isWrite=['POST','PUT','PATCH','DELETE'].includes(method);
  const ignored=path.startsWith('/api/notifications/');
  if(isWrite&&!ignored){
    res.on('finish',()=>{
      if(res.statusCode>=200&&res.statusCode<400)pushGlobalEvent('data-changed',{path,method});
    });
  }
  next();
});
const MySQLStore = MySQLStoreFactory(session);
app.use(session({
  name: 'b4.sid',
  secret: process.env.SESSION_SECRET || 'CHANGE_ME_IN_RAILWAY',
  resave: false,
  saveUninitialized: false,
  store: new MySQLStore({
    clearExpired: true,
    checkExpirationInterval: 900000,
    expiration: 1000 * 60 * 60 * 24 * 30
  }, pool),
  cookie: {
    httpOnly: true,
    sameSite: secureCookie ? 'none' : 'lax',
    secure: secureCookie,
    maxAge: 1000 * 60 * 60 * 24 * 30
  }
}));

const q = (sql, args = []) => pool.execute(sql, args);

/* ===== Cross-site write guard =====
   The session cookie is SameSite=None over https, so a browser attaches it to a
   request started by any other page. A form on someone else's site could post to
   /api/admin/accounts/1/reset-password and land as the signed-in admin. Every
   mutating request must therefore name this host as its Origin. Requests with no
   Origin header (curl, the phone app's webview, server-to-server calls) pass, and
   an Origin of "null" - a sandboxed frame or a local file - is refused. */
const UNSAFE_METHODS = new Set(['POST','PUT','PATCH','DELETE']);
function siteHosts(req){
  const hosts = new Set([String(req.get('host')||'').toLowerCase()]);
  const fixed = process.env.PUBLIC_BASE_URL || process.env.FRONTEND_URL;
  if (fixed) { try { hosts.add(new URL(fixed).host.toLowerCase()); } catch(e){} }
  return hosts;
}
app.use((req,res,next)=>{
  if(!UNSAFE_METHODS.has(req.method)) return next();
  const origin = req.get('origin');
  if(!origin) return next();
  let host = '';
  try { host = new URL(origin).host.toLowerCase(); } catch(e){ return res.status(403).json({error:'Cross-site request refused'}); }
  if(siteHosts(req).has(host)) return next();
  return res.status(403).json({error:'Cross-site request refused'});
});

/* ===== Login throttle =====
   Wrong passwords are counted per address and per login. Ten from one address in
   fifteen minutes closes that pair; sixty against one login closes it for every
   address, so a spread-out guessing run still stops. The address is the first
   X-Forwarded-For entry, because the proxy in front of the app is what the socket
   shows and it differs from one request to the next. Correct passwords clear the
   count, so the owner is never shut out of their own account. */
const LOGIN_WINDOW_MS = 15*60*1000, LOGIN_MAX_PER_ADDRESS = 10, LOGIN_MAX_PER_LOGIN = 60;
const loginFailures = new Map();
function clientIp(req){
  const first = String(req.headers['x-forwarded-for']||'').split(',')[0].trim();
  return first || req.ip || 'unknown';
}
function loginKeys(req, login){
  const l = String(login||'').trim().toLowerCase();
  return ['ip:'+clientIp(req)+'|'+l, 'all:'+l];
}
function loginWaitMinutes(keys){
  let worst = 0;
  for(const k of keys){
    const e = loginFailures.get(k);
    if(!e) continue;
    if(Date.now() > e.resetAt){ loginFailures.delete(k); continue; }
    const max = k.startsWith('all:') ? LOGIN_MAX_PER_LOGIN : LOGIN_MAX_PER_ADDRESS;
    if(e.count >= max) worst = Math.max(worst, Math.max(1, Math.ceil((e.resetAt-Date.now())/60000)));
  }
  return worst;
}
function noteLoginFailure(keys){
  const now = Date.now();
  for(const k of keys){
    const e = loginFailures.get(k);
    if(!e || now > e.resetAt) loginFailures.set(k, {count:1, resetAt: now+LOGIN_WINDOW_MS});
    else e.count++;
  }
  if(loginFailures.size > 5000) for(const [k,v] of loginFailures) if(now > v.resetAt) loginFailures.delete(k);
}

const VAPID_READY=!!(process.env.VAPID_PUBLIC_KEY&&process.env.VAPID_PRIVATE_KEY&&process.env.VAPID_SUBJECT);
const NOTIFICATION_SETTING_COLUMNS={
  class_chat_message:'class_chat_messages',
  class_chat_reply:'class_chat_reply',
  teacher_chat_message:'teacher_chat_messages',
  teacher_chat_reply:'teacher_chat_reply',
  exam:'exam_notifications',
  exam_submission:'exam_notifications',
  exam_result:'exam_results',
  announcement:'announcement_notifications',
  assignment:'assignment_notifications',
  assignment_submission:'assignment_notifications',
  resource:'resource_notifications',
  system:'system_notifications'
};
function notificationUrl(type,id){
  const n=Number(id)||0;
  if(type==='class_chat_message'||type==='class_chat_reply')return '/?view=chat';
  if(type==='teacher_chat_message'||type==='teacher_chat_reply')return '/?view=teacherChat';
  if(type==='exam'||type==='exam_submission'||type==='exam_result')return n?'/?view=exams&id='+n:'/?view=exams';
  if(type==='announcement')return '/?view=announcements';
  if(type==='resource')return n?'/?view=resources&id='+n:'/?view=resources';
  if(type==='assignment'||type==='assignment_submission')return n?'/?view=assignments&id='+n:'/?view=assignments';
  return '/';
}
async function ensureNotificationSettings(userId){
  const defaults={exam_notifications:1,exam_results:1,system_notifications:1,push_enabled:0};
  if(!userId)return defaults;
  try{
    await q("CREATE TABLE IF NOT EXISTS notification_settings(user_id BIGINT UNSIGNED PRIMARY KEY,exam_notifications TINYINT(1) NOT NULL DEFAULT 1,exam_results TINYINT(1) NOT NULL DEFAULT 1,system_notifications TINYINT(1) NOT NULL DEFAULT 1,push_enabled TINYINT(1) NOT NULL DEFAULT 0,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    await q('INSERT INTO notification_settings(user_id) VALUES(?) ON DUPLICATE KEY UPDATE user_id=user_id',[userId]);
    const [rows]=await q('SELECT exam_notifications,exam_results,system_notifications,push_enabled FROM notification_settings WHERE user_id=? LIMIT 1',[userId]);
    return rows[0]||defaults;
  }catch(e){
    console.error('Notification settings bootstrap failed:',e.message);
    return defaults;
  }
}
async function sendPushToUser(userId,{title='امتحني شكرا — Test Notification',body='If you can see this, device Push Notifications are working ✓',url='/?view=settings',type='system'}={}){
  if(!userId)return {ok:false,code:'NO_USER',message:'No user selected'};
  if(!VAPID_READY)return {ok:false,code:'VAPID_NOT_CONFIGURED',message:'VAPID keys are not configured on the server'};
  const settings=await ensureNotificationSettings(userId);
  if(Number(settings.push_enabled)!==1)return {ok:false,code:'PUSH_DISABLED',message:'Device notifications are disabled for this account'};
  const [subs]=await q('SELECT id,endpoint,p256dh,auth FROM push_subscriptions WHERE user_id=?',[userId]);
  if(!subs.length)return {ok:false,code:'NO_SUBSCRIPTION',message:'No push subscription is registered for this device'};
  const payload=JSON.stringify({title,body,url,type});
  const results=[];
  for(const sub of subs){
    try{
      const response=await webpush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth}},payload,{TTL:86400,urgency:'high'});
      results.push({id:sub.id,ok:true,statusCode:Number(response?.statusCode||201)});
    }catch(e){
      const status=Number(e.statusCode||0);
      if(status===404||status===410)await q('DELETE FROM push_subscriptions WHERE id=?',[sub.id]);
      results.push({id:sub.id,ok:false,statusCode:status,message:String(e.message||'Push send failed').slice(0,300)});
    }
  }
  const sent=results.filter(x=>x.ok).length;
  if(sent)return {ok:true,code:'PUSH_SENT',message:'Push notification sent to '+sent+' device'+(sent===1?'':'s'),devices:results.length,results};
  return {ok:false,code:'PUSH_SEND_FAILED',message:results[0]?.message||'Push send failed',devices:results.length,results};
}
async function createNotification(userId,{type='system',title,body='',entityId=null,url=null}={}){
  if(!userId||!title)return;
  const settings=await ensureNotificationSettings(userId);
  const settingColumn={
    class_chat_message:'class_chat_messages',class_chat_reply:'class_chat_reply',
    teacher_chat_message:'teacher_chat_messages',teacher_chat_reply:'teacher_chat_reply',
    exam:'exam_notifications',exam_submission:'exam_notifications',exam_result:'exam_results',
    announcement:'announcement_notifications',assignment:'assignment_notifications',assignment_submission:'assignment_notifications',
    resource:'resource_notifications',system:'system_notifications'
  }[type]||'system_notifications';
  if(Number(settings[settingColumn])!==1)return null;
  const targetUrl=url||notificationUrl(type,entityId);
  const cleanTitle=String(title).slice(0,220);
  const cleanBody=String(body||'').slice(0,4000);
  const [r]=await q('INSERT INTO notifications(user_id,type,entity_id,title,body,target_url) VALUES(?,?,?,?,?,?)',[userId,type,entityId||null,cleanTitle,cleanBody,targetUrl]);
  const eventPayload={id:r.insertId,type,entityId:entityId||null,entity_id:entityId||null,title:cleanTitle,body:cleanBody,targetUrl,target_url:targetUrl,read_at:null,created_at:new Date().toISOString()};
  pushUserEvent(userId,'notification',eventPayload);

  // Push delivery is deliberately handled per user. A failed subscription must
  // never prevent the in-app notification from being created for that user.
  if(VAPID_READY){
    try{
      const result=await sendPushToUser(userId,{title:cleanTitle,body:cleanBody,url:targetUrl,type});
      if(!result.ok){
        console.warn('Event push not delivered',{userId,type,code:result.code,message:result.message});
      }
    }catch(e){
      console.error('Event push failed',{userId,type,message:String(e?.message||e)});
    }
  }
  return r.insertId;
}
async function notifyUsers(userIds,options){
  const ids=[...new Set((userIds||[]).map(Number).filter(Boolean))];
  await Promise.all(ids.map(id=>createNotification(id,options).catch(e=>console.error('Notification failed:',e.message))));
}
async function notifyClassExcept(actorUserId,options){
  const [rows]=await q("SELECT id FROM users WHERE status='ACTIVE' AND id<>?",[actorUserId||0]);
  await notifyUsers(rows.map(x=>x.id),options);
}

// Exam/assignment datetime inputs are entered as Egypt local time (UTC+03:00).
// MySQL DATETIME has no timezone, so parse exam values explicitly instead of
// relying on Node's environment timezone (which is commonly UTC on Railway).
function cairoOffsetMs(epochMs=Date.now()) {
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(epochMs));
  const get=t=>Number(parts.find(x=>x.type===t)?.value||0);
  const asUtc=Date.UTC(get('year'),get('month')-1,get('day'),get('hour'),get('minute'),get('second'));
  return asUtc-epochMs;
}
function cairoDate(value) {
  if (value == null || value === '') return null;
  if (value instanceof Date) return new Date(value.getTime());
  const s = String(value).trim().replace(' ', 'T');
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return new Date(value);
  const localAsUtc=Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3]),Number(m[4]),Number(m[5]),Number(m[6]||0));
  const offset=cairoOffsetMs(localAsUtc);
  return new Date(localAsUtc-offset);
}
function cairoEpoch(value) {
  const d=cairoDate(value);
  const ms=d?.getTime();
  return Number.isFinite(ms)?ms:null;
}
function cairoNow() {
  const now=new Date();
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now);
  const get=t=>parts.find(x=>x.type===t)?.value||'00';
  return {epoch_ms:now.getTime(),time_zone:'Africa/Cairo',utc_offset_minutes:Math.round(cairoOffsetMs(now.getTime())/60000),local_iso:get('year')+'-'+get('month')+'-'+get('day')+'T'+get('hour')+':'+get('minute')+':'+get('second')};
}


const globalStreams = new Set();

function pushGlobalEvent(event='data', payload={}) {
  const packet = `event: ${event}\ndata: ${JSON.stringify({ ...payload, at: Date.now() })}\n\n`;
  for (const client of globalStreams) {
    try { client.res.write(packet); }
    catch { globalStreams.delete(client); }
  }
}

function pushUserEvent(userId,event='data',payload={}) {
  const target=Number(userId);
  if(!target)return;
  const packet=`event: ${event}\ndata: ${JSON.stringify({ ...payload, at: Date.now() })}\n\n`;
  for(const client of globalStreams){
    if(Number(client.userId)!==target)continue;
    try{client.res.write(packet);}catch{globalStreams.delete(client);}
  }
}
setInterval(() => {
  for (const client of globalStreams) { try { client.res.write(': ping\n\n'); } catch { globalStreams.delete(client); } }
}, 25000);

async function audit(req, action, entityType = null, entityId = null, details = null) {
  try { await q('INSERT INTO activity_logs(actor_user_id,action,entity_type,entity_id,details) VALUES(?,?,?,?,?)',[req.session?.userId||null,action,entityType,entityId,details==null?null:(typeof details==='string'?details:JSON.stringify(details))]); }
  catch(e){ console.error('Audit log failed:',e.message); }
}
function normalizePhone(value){
  let digits=String(value||'').replace(/[^0-9]/g,'');
  if(!digits)return null;
  if(digits.startsWith('00'))digits=digits.slice(2);
  if(digits.length<8||digits.length>15)return null;
  return '+'+digits;
}
const requireCreator=async(req,res,next)=>{
  if(!req.session.userId)return res.status(401).json({error:'Login required'});
  try{
    const [rows]=await q('SELECT role,is_super_admin,status,session_version FROM users WHERE id=? LIMIT 1',[req.session.userId]);
    const u=rows[0];
    if(!u||u.status!=='ACTIVE'||Number(u.session_version)!==Number(req.session.sessionVersion||0)){req.session.destroy(()=>{});return res.status(401).json({error:'Session expired. Please log in again'});}
    if(u.role!=='CREATOR'&&u.role!=='ADMIN')return res.status(403).json({error:'Only exam creators can do that'});
    next();
  }catch(e){res.status(500).json({error:'Authorization check failed'});}
};
async function newExamCode(){
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for(let attempt=0;attempt<12;attempt++){
    let code='';
    const bytes=crypto.randomBytes(6);
    for(const b of bytes)code+=alphabet[b%alphabet.length];
    const [rows]=await q('SELECT id FROM exams WHERE code=? LIMIT 1',[code]);
    if(!rows[0])return code;
  }
  return 'X'+crypto.randomBytes(5).toString('hex').toUpperCase();
}
async function assertOwner(req, table, id) {
  const [actor]=await q('SELECT role,is_super_admin FROM users WHERE id=? LIMIT 1',[req.session.userId]);
  if(!actor[0]) throw Object.assign(new Error('Login required'),{statusCode:401});
  if(Number(actor[0].is_super_admin)===1||actor[0].role==='ADMIN') return;
  const [rows]=await q(`SELECT created_by FROM ${table} WHERE id=? LIMIT 1`,[id]);
  if(!rows[0]||Number(rows[0].created_by)!==Number(req.session.userId)) throw Object.assign(new Error('You can only manage your own exams'),{statusCode:403});
}

const PERMISSION_DEFS = [
  ['MANAGE_ADMINS','Manage admins'],
  ['MANAGE_ACCOUNTS','Manage accounts'],
  ['MANAGE_KEYS','Manage activation keys'],
  ['MANAGE_ROLES','Manage roles'],
  ['MANAGE_PERMISSIONS','Manage permissions'],
  ['VIEW_ADMIN_CENTER','View Admin Center'],
  ['MANAGE_SCHEDULE','Manage schedule'],
  ['MANAGE_ASSIGNMENTS','Manage assignments'],
  ['MANAGE_RESOURCES','Manage resources'],
  ['MANAGE_EXAMS','Manage exams'],
  ['MANAGE_ATTENDANCE','Manage attendance'],
  ['MANAGE_ANNOUNCEMENTS','Manage announcements'],
  ['MANAGE_CHAT','Moderate chat'],
  ['VIEW_LOGS','View security/activity logs'],
  ['USE_AI','Use the assistant'],
  ['MANAGE_BADGES','Manage badges'],
  ['MANAGE_DEVELOPERS','Manage developers'],
  ['MANAGE_REPORTS','Manage Bug Reports'],
  ['MANAGE_ANALYTICS','View attendance analytics'],
  ['MANAGE_SITE','Manage Site'],
  ['ADMINISTRATOR','Administrator']
];

// A fresh database used to fail on the first ALTER with ER_NO_SUCH_TABLE. Create the
// base tables first: only when the database has no users table at all, so an existing
// database is never touched, and the file is the same schema.sql a person would import.
async function ensureBaseSchema() {
  const [rows] = await q("SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' LIMIT 1");
  if (rows.length) return false;
  const file = path.join(__dirname, '..', '..', 'database', 'schema.sql');
  if (!fs.existsSync(file)) {
    throw new Error('The database is empty and database/schema.sql was not found. Import it first: mysql -u USER -p DATABASE < database/schema.sql');
  }
  const statements = fs.readFileSync(file, 'utf8')
    .split(/;\s*\n/)
    .map((chunk) => chunk.split('\n').filter((line) => !line.trim().startsWith('--')).join('\n').trim())
    .filter(Boolean);
  for (const statement of statements) await q(statement);
  console.log('[db] empty database: created the base tables from database/schema.sql');
  return true;
}

async function ensurePermissionSchema() {
  await q("CREATE TABLE IF NOT EXISTS whatsapp_auth(id VARCHAR(120) PRIMARY KEY,value LONGTEXT NOT NULL,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  await q("CREATE TABLE IF NOT EXISTS phone_verifications(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,phone VARCHAR(32) NOT NULL,purpose ENUM('SIGNUP','RESET') NOT NULL,code_hash VARCHAR(255) NOT NULL,attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,consumed_at DATETIME NULL,verified_at DATETIME NULL,expires_at DATETIME NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,INDEX idx_phone_purpose(phone,purpose,created_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  // A code that was checked on the code screen records that here, so the step
  // that finishes the job does not have to read the code a second time.
  for (const table of ['phone_verifications','email_verifications']) {
    const [tbl] = await q("SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? LIMIT 1", [table]);
    if (!tbl.length) continue;
    const [has] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME='verified_at' LIMIT 1", [table]);
    if (!has.length) await q('ALTER TABLE ' + table + ' ADD COLUMN verified_at DATETIME NULL');
  }
  for (const [column, definition] of [['username','VARCHAR(32) NULL UNIQUE'],['phone_verified','TINYINT(1) NOT NULL DEFAULT 0']]) {
    const [exists] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND COLUMN_NAME=? LIMIT 1", [column]);
    if (!exists.length) await q('ALTER TABLE users ADD COLUMN ' + column + ' ' + definition);
  }
  await q("CREATE TABLE IF NOT EXISTS b4_account_link_tokens(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id BIGINT UNSIGNED NOT NULL,token_hash CHAR(64) NOT NULL UNIQUE,expires_at DATETIME NOT NULL,used_at DATETIME NULL,created_by BIGINT UNSIGNED NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,FOREIGN KEY(created_by) REFERENCES users(id) ON DELETE CASCADE,INDEX idx_account_link_expiry(expires_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  await q("CREATE TABLE IF NOT EXISTS exam_security_events(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,attempt_id BIGINT UNSIGNED NOT NULL,exam_id BIGINT UNSIGNED NOT NULL,user_id BIGINT UNSIGNED NOT NULL,event_type VARCHAR(40) NOT NULL,source VARCHAR(60) NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,INDEX idx_exam_security_attempt(attempt_id,event_type,created_at),INDEX idx_exam_security_exam(exam_id,created_at),FOREIGN KEY(attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE,FOREIGN KEY(exam_id) REFERENCES exams(id) ON DELETE CASCADE,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  await q("CREATE TABLE IF NOT EXISTS b4_exam_drafts(user_id BIGINT UNSIGNED PRIMARY KEY,draft_json LONGTEXT NOT NULL,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  await q("CREATE TABLE IF NOT EXISTS bug_reports(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id BIGINT UNSIGNED NULL,reporter_name VARCHAR(120) NOT NULL,reporter_role VARCHAR(20) NOT NULL,description TEXT NOT NULL,status ENUM('OPEN','IN_PROGRESS','RESOLVED') NOT NULL DEFAULT 'OPEN',resolved_by BIGINT UNSIGNED NULL,resolved_at DATETIME NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,INDEX idx_bug_reports_status(status),INDEX idx_bug_reports_created(created_at),FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL,FOREIGN KEY(resolved_by) REFERENCES users(id) ON DELETE SET NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  await q("CREATE TABLE IF NOT EXISTS bug_report_files(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,report_id BIGINT UNSIGNED NOT NULL,filename VARCHAR(255) NOT NULL,mime_type VARCHAR(120) NOT NULL,data LONGBLOB NOT NULL,size_bytes BIGINT UNSIGNED NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(report_id) REFERENCES bug_reports(id) ON DELETE CASCADE,INDEX idx_bug_report_files_report(report_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  await q("CREATE TABLE IF NOT EXISTS developers(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,name VARCHAR(120) NOT NULL,title VARCHAR(120) NULL,title2 VARCHAR(120) NULL,link_url VARCHAR(500) NULL,bio VARCHAR(300) NULL,stack VARCHAR(300) NULL,image_mime VARCHAR(120) NULL,image_data MEDIUMBLOB NULL,banner_mime VARCHAR(120) NULL,banner_data MEDIUMBLOB NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  for(const [column,definition] of [['banner_mime','VARCHAR(120) NULL'],['banner_data','MEDIUMBLOB NULL'],['bio','VARCHAR(300) NULL'],['stack','VARCHAR(300) NULL']]){
    const [exists]=await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='developers' AND COLUMN_NAME=? LIMIT 1",[column]);
    if(!exists.length)await q('ALTER TABLE developers ADD COLUMN '+column+' '+definition);
  }
  await q("CREATE TABLE IF NOT EXISTS b4_visitors (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,session_key CHAR(64) NOT NULL UNIQUE,user_id BIGINT UNSIGNED NULL,ip_address VARCHAR(64) NULL,user_agent TEXT NULL,browser VARCHAR(120) NULL,operating_system VARCHAR(120) NULL,device_type VARCHAR(80) NULL,device_info VARCHAR(255) NULL,screen_resolution VARCHAR(40) NULL,language VARCHAR(80) NULL,timezone VARCHAR(100) NULL,referrer TEXT NULL,cookies_enabled TINYINT(1) NOT NULL DEFAULT 0,platform VARCHAR(120) NULL,hardware_concurrency SMALLINT UNSIGNED NULL,device_memory DECIMAL(5,2) NULL,touch_points SMALLINT UNSIGNED NULL,first_seen DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,last_seen DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,INDEX idx_visitors_last_seen(last_seen),INDEX idx_visitors_user(user_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  for(const [column,definition] of [['device_model','VARCHAR(120) NULL'],['platform_version','VARCHAR(40) NULL'],['architecture','VARCHAR(40) NULL']]){
    const [exists]=await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='b4_visitors' AND COLUMN_NAME=? LIMIT 1",[column]);
    if(!exists.length)await q('ALTER TABLE b4_visitors ADD COLUMN '+column+' '+definition);
  }
  // One row per visit to the Developers section: who came, when, and on what.
  // The admin center shows it so the owner can see interest in that page.
  await q("CREATE TABLE IF NOT EXISTS developer_visits (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id BIGINT UNSIGNED NULL,visitor_key CHAR(64) NOT NULL,ip_address VARCHAR(64) NULL,user_agent TEXT NULL,browser VARCHAR(120) NULL,operating_system VARCHAR(120) NULL,device_type VARCHAR(80) NULL,device_info VARCHAR(255) NULL,language VARCHAR(80) NULL,referrer TEXT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,INDEX idx_devvisits_created(created_at),INDEX idx_devvisits_user(user_id),INDEX idx_devvisits_key(visitor_key,created_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  await relabelVisitorRows();
  await q("CREATE TABLE IF NOT EXISTS profile_images(entity_type VARCHAR(20) NOT NULL,entity_id BIGINT UNSIGNED NOT NULL,mime_type VARCHAR(120) NOT NULL,data MEDIUMBLOB NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(entity_type,entity_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  await q("CREATE TABLE IF NOT EXISTS push_subscriptions(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id BIGINT UNSIGNED NOT NULL,endpoint TEXT NOT NULL,endpoint_hash CHAR(64) NOT NULL UNIQUE,p256dh TEXT NOT NULL,auth TEXT NOT NULL,expiration_time BIGINT NULL,device_name VARCHAR(180) NULL,browser_name VARCHAR(80) NULL,os_name VARCHAR(80) NULL,device_type VARCHAR(40) NULL,platform VARCHAR(120) NULL,language VARCHAR(40) NULL,timezone VARCHAR(100) NULL,screen_resolution VARCHAR(40) NULL,user_agent VARCHAR(500) NULL,permission_status VARCHAR(20) NOT NULL DEFAULT 'granted',created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,INDEX idx_push_user(user_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  const pushMetaColumns=[['device_name','VARCHAR(180) NULL'],['browser_name','VARCHAR(80) NULL'],['os_name','VARCHAR(80) NULL'],['device_type','VARCHAR(40) NULL'],['platform','VARCHAR(120) NULL'],['language','VARCHAR(40) NULL'],['timezone','VARCHAR(100) NULL'],['screen_resolution','VARCHAR(40) NULL'],['user_agent','VARCHAR(500) NULL'],['permission_status',"VARCHAR(20) NOT NULL DEFAULT 'granted'"]];
  for(const [column,definition] of pushMetaColumns){const [exists]=await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='push_subscriptions' AND COLUMN_NAME=? LIMIT 1",[column]);if(!exists.length)await q('ALTER TABLE push_subscriptions ADD COLUMN '+column+' '+definition);}
  await q("CREATE TABLE IF NOT EXISTS notifications(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id BIGINT UNSIGNED NULL,title VARCHAR(220) NOT NULL,body TEXT,read_at DATETIME NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  const [examAttemptStatusCol]=await q("SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exam_attempts' AND COLUMN_NAME='status' LIMIT 1");
  if(examAttemptStatusCol[0] && !String(examAttemptStatusCol[0].COLUMN_TYPE||'').includes("'LOCKED'")){
    await q("ALTER TABLE exam_attempts MODIFY COLUMN status ENUM('STARTED','SUBMITTED','REVIEWED','LOCKED') NOT NULL DEFAULT 'STARTED'");
  }
  const [examQuestionTypeCol]=await q("SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exam_questions' AND COLUMN_NAME='question_type' LIMIT 1");
  if(examQuestionTypeCol[0] && !String(examQuestionTypeCol[0].COLUMN_TYPE||'').includes("'LONG'")){
    await q("ALTER TABLE exam_questions MODIFY COLUMN question_type ENUM('MCQ','TRUE_FALSE','SHORT','LONG') NOT NULL DEFAULT 'MCQ'");
  }
  const [examTeacherAnswerCol]=await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exam_answers' AND COLUMN_NAME='teacher_correct_answer' LIMIT 1");
  if(!examTeacherAnswerCol.length) await q("ALTER TABLE exam_answers ADD COLUMN teacher_correct_answer TEXT NULL AFTER answer_text");
  const [examLockReasonCol]=await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exam_attempts' AND COLUMN_NAME='lock_reason' LIMIT 1");
  if(!examLockReasonCol.length) await q("ALTER TABLE exam_attempts ADD COLUMN lock_reason VARCHAR(60) NULL AFTER status");
  const [examPausedRemainingCol]=await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exam_attempts' AND COLUMN_NAME='paused_remaining_ms' LIMIT 1");
  if(!examPausedRemainingCol.length) await q("ALTER TABLE exam_attempts ADD COLUMN paused_remaining_ms BIGINT UNSIGNED NULL AFTER lock_reason");
  const [examImageCols]=await q("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exam_answers' AND COLUMN_NAME IN ('image_data','image_mime_type','image_size_bytes')");
  const examImageNames=new Set(examImageCols.map(x=>x.COLUMN_NAME));
  if(!examImageNames.has('image_data')) await q("ALTER TABLE exam_answers ADD COLUMN image_data LONGBLOB NULL");
  if(!examImageNames.has('image_mime_type')) await q("ALTER TABLE exam_answers ADD COLUMN image_mime_type VARCHAR(40) NULL");
  if(!examImageNames.has('image_size_bytes')) await q("ALTER TABLE exam_answers ADD COLUMN image_size_bytes INT UNSIGNED NULL");

  for(const [name,definition] of Object.entries({type:"VARCHAR(50) NOT NULL DEFAULT 'system'",entity_id:'BIGINT UNSIGNED NULL',target_url:'VARCHAR(500) NULL'})){
    const [col]=await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='notifications' AND COLUMN_NAME=? LIMIT 1",[name]);
    if(!col.length)await q("ALTER TABLE notifications ADD COLUMN "+name+" "+definition);
  }

  // MySQL does not support ADD COLUMN IF NOT EXISTS on all supported 8.x builds.
  // Check INFORMATION_SCHEMA first so bootstrap is safe and idempotent.


  const [roleCol] = await q("SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND COLUMN_NAME='role' LIMIT 1");
  if(roleCol[0]&&!String(roleCol[0].COLUMN_TYPE||'').includes("'TAKER'")) await q("ALTER TABLE users MODIFY role ENUM('CREATOR','ADMIN','TAKER') NOT NULL DEFAULT 'CREATOR'");
  const [phoneCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND COLUMN_NAME='phone' LIMIT 1");
  if (!phoneCol.length) await q("ALTER TABLE users ADD COLUMN phone VARCHAR(32) NULL AFTER email");
  const [phoneIdx] = await q("SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND INDEX_NAME='uq_users_phone' LIMIT 1");
  if(!phoneIdx.length) await q("ALTER TABLE users ADD UNIQUE KEY uq_users_phone(phone)");
  const [emailCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND COLUMN_NAME='email' LIMIT 1");
  if (!emailCol.length) await q("ALTER TABLE users ADD COLUMN email VARCHAR(190) NULL AFTER id");
  const [emailIdx] = await q("SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND INDEX_NAME='uq_users_email' LIMIT 1");
  if(!emailIdx.length) await q("ALTER TABLE users ADD UNIQUE KEY uq_users_email(email)");
  const [sessionVersionCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND COLUMN_NAME='session_version' LIMIT 1");
  if (!sessionVersionCol.length) await q("ALTER TABLE users ADD COLUMN session_version INT NOT NULL DEFAULT 1");
  const [superFlagCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND COLUMN_NAME='is_super_admin' LIMIT 1");
  if (!superFlagCol.length) await q("ALTER TABLE users ADD COLUMN is_super_admin TINYINT(1) NOT NULL DEFAULT 0 AFTER role");
  await q("UPDATE users SET is_super_admin=1 WHERE role='ADMIN'");
  ;
  try {
    await q("DELETE FROM role_permissions WHERE role NOT IN ('CREATOR','ADMIN')");
    await q("ALTER TABLE role_permissions MODIFY role ENUM('CREATOR','ADMIN','TAKER') NOT NULL");
  } catch(e) { /* Existing installations may already have the reduced enum. */ }
  try {
    await q("ALTER TABLE users MODIFY role ENUM('CREATOR','ADMIN','TAKER') NOT NULL DEFAULT 'CREATOR'");
  } catch(e) { /* Existing installations can keep the legacy enum until their next schema migration. */ }
  const [examCodeCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exams' AND COLUMN_NAME='code' LIMIT 1");
  if (!examCodeCol.length) await q("ALTER TABLE exams ADD COLUMN code VARCHAR(16) NULL UNIQUE AFTER id");
  const [attemptUserCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exam_attempts' AND COLUMN_NAME='user_id' LIMIT 1");
  if (!attemptUserCol.length) await q("ALTER TABLE exam_attempts ADD COLUMN user_id BIGINT UNSIGNED NULL AFTER exam_id");
  const [takerNameCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exam_attempts' AND COLUMN_NAME='taker_name' LIMIT 1");
  if (!takerNameCol.length) await q("ALTER TABLE exam_attempts ADD COLUMN taker_name VARCHAR(120) NULL AFTER exam_id");
  const [examTimerCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exams' AND COLUMN_NAME='timer_started_at' LIMIT 1");
  if (!examTimerCol.length) await q("ALTER TABLE exams ADD COLUMN timer_started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER ends_at");
  const [examStartMsCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exams' AND COLUMN_NAME='timer_started_ms' LIMIT 1");
  if (!examStartMsCol.length) await q("ALTER TABLE exams ADD COLUMN timer_started_ms BIGINT UNSIGNED NULL AFTER timer_started_at");
  const [examEndMsCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='exams' AND COLUMN_NAME='ends_at_ms' LIMIT 1");
  if (!examEndMsCol.length) await q("ALTER TABLE exams ADD COLUMN ends_at_ms BIGINT UNSIGNED NULL AFTER timer_started_ms");
  // Backfill legacy rows once. created_at is a TIMESTAMP, so UNIX_TIMESTAMP gives its real UTC epoch.
  const [legacyExams] = await q("SELECT id,UNIX_TIMESTAMP(created_at)*1000 created_ms,ends_at FROM exams WHERE timer_started_ms IS NULL OR ends_at_ms IS NULL");
  for (const row of legacyExams) {
    const startMs=Number(row.created_ms)||Date.now();
    const endMs=cairoEpoch(row.ends_at);
    await q("UPDATE exams SET timer_started_ms=COALESCE(timer_started_ms,?),ends_at_ms=COALESCE(ends_at_ms,?) WHERE id=?",[startMs,endMs,row.id]);
  }
  await q('CREATE TABLE IF NOT EXISTS user_permissions( user_id BIGINT UNSIGNED NOT NULL, permission_id INT UNSIGNED NOT NULL, granted_by BIGINT UNSIGNED NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,permission_id), FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE, FOREIGN KEY(permission_id) REFERENCES permissions(id) ON DELETE CASCADE, FOREIGN KEY(granted_by) REFERENCES users(id) ON DELETE SET NULL ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
  for (const [code,label] of PERMISSION_DEFS) await q('INSERT IGNORE INTO permissions(code,label) VALUES(?,?)',[code,label]);

  const creatorPerms=['MANAGE_EXAMS','VIEW_LOGS'];
  for(const code of creatorPerms) await q("INSERT IGNORE INTO role_permissions(role,permission_id) SELECT 'CREATOR',id FROM permissions WHERE code=?",[code]);

  const adminPerms=['MANAGE_ADMINS','MANAGE_ACCOUNTS','MANAGE_ROLES','MANAGE_PERMISSIONS','VIEW_ADMIN_CENTER','MANAGE_EXAMS','VIEW_LOGS','ADMINISTRATOR'];
  for(const code of adminPerms) await q("INSERT IGNORE INTO role_permissions(role,permission_id) SELECT 'ADMIN',id FROM permissions WHERE code=?",[code]);
}

async function getPermissionCodes(userId) {
  const [users] = await q('SELECT role,status,is_super_admin FROM users WHERE id=? LIMIT 1',[userId]);
  const user = users[0];
  if (!user || user.status !== 'ACTIVE') return [];
  const [adminFlag] = await q("SELECT 1 FROM user_permissions up JOIN permissions p ON p.id=up.permission_id WHERE up.user_id=? AND p.code='ADMINISTRATOR' LIMIT 1",[userId]);
  if (Number(user.is_super_admin)===1 || adminFlag[0]) {
    const [all] = await q('SELECT code FROM permissions ORDER BY code');
    return all.map(x=>x.code);
  }
  const [rows] = await q('SELECT DISTINCT p.code FROM permissions p LEFT JOIN role_permissions rp ON rp.permission_id=p.id AND rp.role=? LEFT JOIN user_permissions up ON up.permission_id=p.id AND up.user_id=? WHERE rp.permission_id IS NOT NULL OR up.permission_id IS NOT NULL ORDER BY p.code',[user.role,userId]);
  return rows.map(x=>x.code);
}

const requireAuth = async (req,res,next) => { if(!req.session.userId) return res.status(401).json({error:'Login required'}); try { const [r]=await q('SELECT session_version,status FROM users WHERE id=? LIMIT 1',[req.session.userId]); if(!r[0]||r[0].status!=='ACTIVE'||Number(r[0].session_version)!==Number(req.session.sessionVersion||0)){req.session.destroy(()=>{});return res.status(401).json({error:'Session expired. Please log in again'});} next(); } catch(e){res.status(500).json({error:'Authentication check failed'});} };
const requireSuperAdmin = async (req,res,next) => {
  if(!req.session.userId)return res.status(401).json({error:'Login required'});
  try{
    const [rows]=await q("SELECT is_super_admin,status FROM users WHERE id=? LIMIT 1",[req.session.userId]);
    if(!rows[0]||rows[0].status!=='ACTIVE')return res.status(401).json({error:'Account is not active'});
    if(Number(rows[0].is_super_admin)!==1)return res.status(403).json({error:'Super Admin access required'});
    next();
  }catch(error){console.error('Super Admin authorization failed:',error.message);return res.status(500).json({error:'Authorization check failed'});}
};
const requirePermission = permission => async (req,res,next) => {
  if (!req.session.userId) return res.status(401).json({error:'Login required'});
  const [sv]=await q('SELECT session_version,status FROM users WHERE id=? LIMIT 1',[req.session.userId]); if(!sv[0]||sv[0].status!=='ACTIVE'||Number(sv[0].session_version)!==Number(req.session.sessionVersion||0)){req.session.destroy(()=>{});return res.status(401).json({error:'Session expired. Please log in again'});}
  try {
    const permissions=await getPermissionCodes(req.session.userId);
    if(!permissions.includes(permission)) return res.status(403).json({error:'Permission denied',permission});
    req.permissions=permissions; next();
  } catch(e) { console.error('Permission check failed:',e.message); res.status(500).json({error:'Permission check failed'}); }
};
const requireAnyPermission = permissions => async (req,res,next) => {
  if (!req.session.userId) return res.status(401).json({error:'Login required'});
  const [sv]=await q('SELECT session_version,status FROM users WHERE id=? LIMIT 1',[req.session.userId]); if(!sv[0]||sv[0].status!=='ACTIVE'||Number(sv[0].session_version)!==Number(req.session.sessionVersion||0)){req.session.destroy(()=>{});return res.status(401).json({error:'Session expired. Please log in again'});}
  try {
    const granted=await getPermissionCodes(req.session.userId);
    if(!permissions.some(p=>granted.includes(p))) return res.status(403).json({error:'Permission denied'});
    req.permissions=granted; next();
  } catch(e) { console.error('Permission check failed:',e.message); res.status(500).json({error:'Permission check failed'}); }
};

async function userById(id) {
  const [r] = await q(
    `SELECT id,email,phone,username,phone_verified,display_name,role,is_super_admin,status,
            google_email,google_verified,google_linked_at,username_changed_at
     FROM users WHERE id=? LIMIT 1`,
    [id]
  );
  if(!r[0]) return null;
  return {...r[0],permissions:await getPermissionCodes(id)};
}


app.get('/api/live/stream',requireAuth,async(req,res)=>{
  res.status(200).set({
    'Content-Type':'text/event-stream; charset=utf-8',
    'Cache-Control':'no-cache, no-transform',
    'Connection':'keep-alive',
    'X-Accel-Buffering':'no'
  });
  res.flushHeaders?.();
  const client={res,userId:req.session.userId};
  globalStreams.add(client);
  const heartbeat=setInterval(()=>{
    try{res.write(': heartbeat\\n\\n')}catch{}
  },20000);
  res.write('event: ready\\ndata: {"ok":true}\\n\\n');
  req.on('close',()=>{
    clearInterval(heartbeat);
    globalStreams.delete(client);
  });
});
app.get('/api/health', async (req, res) => {
  try {
    await q('SELECT 1');
    res.json({ ok: true, service: 'imtahini', database: true, whatsapp: whatsappStatus() });
  } catch (e) {
    console.error('Database health check failed:', e.message);
    res.status(500).json({ ok: false, database: false, error: 'Database connection failed' });
  }
});

async function getBootstrap(req) {
  let notifications=[],exams=[];
  if(req.session.userId){
    [notifications]=await q(`
      SELECT id,type,entity_id,title,body,target_url,read_at,created_at FROM notifications
      WHERE user_id=? ORDER BY created_at DESC LIMIT 30
    `,[req.session.userId]);
    [exams]=await q(`SELECT e.id,e.code,e.title,e.status,e.created_at FROM exams e WHERE e.created_by=? ORDER BY e.created_at DESC LIMIT 100`,[req.session.userId]);
  }
  return {server_now_ms:Date.now(),notifications,exams};
}

app.get('/api/notifications/settings',requireAuth,async(req,res)=>{
  const settings=await ensureNotificationSettings(req.session.userId);
  res.json({settings,vapidPublicKey:VAPID_READY?process.env.VAPID_PUBLIC_KEY:null});
});
app.patch('/api/notifications/settings',requireAuth,async(req,res)=>{
  try{
    const current=await ensureNotificationSettings(req.session.userId);
    const allowed=['exam_notifications','exam_results','system_notifications','push_enabled'];
    const next={}; for(const key of allowed)next[key]=req.body?.[key]===undefined?Number(current[key])?1:0:(req.body[key]?1:0);
    await q('UPDATE notification_settings SET exam_notifications=?,exam_results=?,system_notifications=?,push_enabled=? WHERE user_id=?',[next.exam_notifications,next.exam_results,next.system_notifications,next.push_enabled,req.session.userId]);
    res.json({settings:await ensureNotificationSettings(req.session.userId),vapidPublicKey:VAPID_READY?process.env.VAPID_PUBLIC_KEY:null});
  }catch(e){res.status(500).json({error:'Could not save notification settings'})}
});
app.post('/api/notifications/push/subscribe',requireAuth,async(req,res)=>{
  if(!VAPID_READY)return res.status(503).json({error:'Push notifications are not configured on the server'});
  const sub=req.body||{},endpoint=String(sub.endpoint||'').trim(),p256dh=String(sub.keys?.p256dh||'').trim(),auth=String(sub.keys?.auth||'').trim();
  if(!endpoint||!p256dh||!auth)return res.status(400).json({error:'Invalid push subscription'});
  const hash=crypto.createHash('sha256').update(endpoint).digest('hex'),meta=sub.deviceInfo||{},cleanMeta=(v,max)=>String(v||'').trim().slice(0,max)||null;
  const deviceMeta={deviceName:cleanMeta(meta.deviceName,180),browserName:cleanMeta(meta.browserName,80),osName:cleanMeta(meta.osName,80),deviceType:cleanMeta(meta.deviceType,40),platform:cleanMeta(meta.platform,120),language:cleanMeta(meta.language,40),timezone:cleanMeta(meta.timezone,100),screenResolution:cleanMeta(meta.screenResolution,40),userAgent:cleanMeta(req.get('user-agent'),500)};
  await q('INSERT INTO push_subscriptions(user_id,endpoint,endpoint_hash,p256dh,auth,expiration_time,device_name,browser_name,os_name,device_type,platform,language,timezone,screen_resolution,user_agent,permission_status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id),p256dh=VALUES(p256dh),auth=VALUES(auth),expiration_time=VALUES(expiration_time),device_name=VALUES(device_name),browser_name=VALUES(browser_name),os_name=VALUES(os_name),device_type=VALUES(device_type),platform=VALUES(platform),language=VALUES(language),timezone=VALUES(timezone),screen_resolution=VALUES(screen_resolution),user_agent=VALUES(user_agent),permission_status=VALUES(permission_status),updated_at=CURRENT_TIMESTAMP',[req.session.userId,endpoint,hash,p256dh,auth,sub.expirationTime?Number(sub.expirationTime):null,deviceMeta.deviceName,deviceMeta.browserName,deviceMeta.osName,deviceMeta.deviceType,deviceMeta.platform,deviceMeta.language,deviceMeta.timezone,deviceMeta.screenResolution,deviceMeta.userAgent,'granted']);
  await q('UPDATE notification_settings SET push_enabled=1 WHERE user_id=?',[req.session.userId]);
  res.json({ok:true});
});
app.post('/api/notifications/push/unsubscribe',requireAuth,async(req,res)=>{
  const endpoint=String(req.body?.endpoint||'').trim();
  if(endpoint)await q('DELETE FROM push_subscriptions WHERE user_id=? AND endpoint_hash=?',[req.session.userId,crypto.createHash('sha256').update(endpoint).digest('hex')]);
  else await q('DELETE FROM push_subscriptions WHERE user_id=?',[req.session.userId]);
  await q('UPDATE notification_settings SET push_enabled=0 WHERE user_id=?',[req.session.userId]);
  res.json({ok:true});
});
app.post('/api/notifications/:id/read',requireAuth,async(req,res)=>{const id=Number(req.params.id);if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid notification'});await q('UPDATE notifications SET read_at=COALESCE(read_at,NOW()) WHERE id=? AND user_id=?',[id,req.session.userId]);res.json({ok:true})});
app.post('/api/notifications/read-all',requireAuth,async(req,res)=>{await q('UPDATE notifications SET read_at=COALESCE(read_at,NOW()) WHERE user_id=?',[req.session.userId]);res.json({ok:true})});
app.delete('/api/notifications/read',requireAuth,async(req,res)=>{await q('DELETE FROM notifications WHERE user_id=? AND read_at IS NOT NULL',[req.session.userId]);res.json({ok:true})});
app.delete('/api/notifications/:id',requireAuth,async(req,res)=>{const id=Number(req.params.id);if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid notification'});await q('DELETE FROM notifications WHERE id=? AND user_id=?',[id,req.session.userId]);res.json({ok:true})});

app.get('/api/time',(req,res)=>res.json(cairoNow()));
app.get('/api/bootstrap', async (req, res) => {
  try {
    res.json(await getBootstrap(req));
  } catch (e) {
    console.error('Bootstrap failed:', e);
    res.status(500).json({ error: 'Could not load class data', detail: process.env.NODE_ENV === 'production' ? undefined : e.message });
  }
});

app.get('/api/auth/me', async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
  const user = await userById(req.session.userId);
  if (!user) return res.status(401).json({ error: 'Session expired' });
  res.json({ user });
});

const USERNAME_RE = /^[A-Za-z0-9_-]{3,32}$/;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const CODE_TTL_MINUTES = Number(process.env.WHATSAPP_CODE_MINUTES || 10);

// A username keeps the capitals the person typed. Everything that looks a
// username up (sign-in, reset, uniqueness) compares it ignoring case, so
// "Kareem" and "kareem" are the same name and only one of them can exist.
function normalizeUsername(value) {
  return String(value || '').trim();
}
function passwordProblem(password) {
  const value = String(password || '');
  if (value.length < 8) return 'Password must be at least 8 characters';
  if (value.length > 200) return 'Password is too long';
  return null;
}
async function recentCodeCount(phone, purpose, minutes) {
  const [rows] = await q(
    'SELECT COUNT(*) AS n FROM phone_verifications WHERE phone=? AND purpose=? AND created_at > DATE_SUB(NOW(), INTERVAL ? MINUTE)',
    [phone, purpose, minutes]
  );
  return Number(rows[0]?.n || 0);
}
async function lastCodeAge(phone, purpose) {
  const [rows] = await q(
    'SELECT TIMESTAMPDIFF(SECOND, created_at, NOW()) AS age FROM phone_verifications WHERE phone=? AND purpose=? ORDER BY id DESC LIMIT 1',
    [phone, purpose]
  );
  return rows[0] ? Number(rows[0].age) : null;
}
const isDev = () => process.env.NODE_ENV !== 'production';
async function issueCode(phone, purpose) {
  // Local testing sends codes freely; only production keeps a guard.
  if (!isDev()) {
    const age = await lastCodeAge(phone, purpose);
    if (age !== null && age < 45) {
      return { ok: false, status: 429, error: 'A code was just sent to this number. Give it a moment before asking for another one.' };
    }
    if ((await recentCodeCount(phone, purpose, 60)) >= 6) {
      return { ok: false, status: 429, error: 'This number asked for too many codes. Try again in a few minutes.' };
    }
  }
  const code = String(Math.floor(1000 + Math.random() * 9000));
  await q(
    'INSERT INTO phone_verifications(phone,purpose,code_hash,expires_at) VALUES(?,?,?,DATE_ADD(NOW(), INTERVAL ? MINUTE))',
    [phone, purpose, await bcrypt.hash(code, 10), CODE_TTL_MINUTES]
  );
  const sent = await sendVerificationCode({ phone, code, purpose });
  if (!sent.ok) {
    console.error('WhatsApp send failed:', sent.provider, sent.error);
    if (sent.notConnected) {
      return { ok: false, status: 503, error: 'The WhatsApp sender is not connected yet, so codes cannot be sent. The site owner has to pair it once.' };
    }
    return { ok: false, status: 503, error: 'Could not send the code right now. Try again in a moment.' };
  }
  return { ok: true, code };
}
// Checks a code and counts the attempt, but does not spend it: the caller burns it
// only once the rest of the request is going to succeed.
async function checkCode(phone, purpose, code) {
  const [rows] = await q(
    'SELECT id,code_hash,attempts,expires_at,consumed_at FROM phone_verifications WHERE phone=? AND purpose=? ORDER BY id DESC LIMIT 1',
    [phone, purpose]
  );
  const row = rows[0];
  if (!row || row.consumed_at) return { ok: false, error: 'Request a new code' };
  if (new Date(row.expires_at).getTime() < Date.now()) return { ok: false, error: 'That code has expired. Request a new one.' };
  if (Number(row.attempts) >= 5) return { ok: false, error: 'Too many attempts on that code. Request a new one.' };
  const matches = await bcrypt.compare(String(code || ''), row.code_hash);
  await q('UPDATE phone_verifications SET attempts=attempts+1 WHERE id=?', [row.id]);
  if (!matches) return { ok: false, error: 'That code is not correct' };
  return { ok: true, id: row.id };
}
async function burnCode(id) {
  await q('UPDATE phone_verifications SET consumed_at=NOW() WHERE id=?', [id]);
}
// Once a code has been checked on the code screen, the number counts as verified
// for the rest of the form. The code's own 10-minute life only decides whether it
// can be checked, never whether the person may finish what they already proved.
const VERIFIED_GRACE_MINUTES = 60;
async function markCodeVerified(id) {
  await q('UPDATE phone_verifications SET verified_at=NOW() WHERE id=? AND verified_at IS NULL', [id]);
}
async function verifiedCode(phone, purpose) {
  const [rows] = await q(
    'SELECT id FROM phone_verifications WHERE phone=? AND purpose=? AND verified_at IS NOT NULL AND consumed_at IS NULL AND verified_at >= DATE_SUB(NOW(), INTERVAL ? MINUTE) ORDER BY id DESC LIMIT 1',
    [phone, purpose, VERIFIED_GRACE_MINUTES]
  );
  return rows[0] ? { ok: true, id: rows[0].id } : null;
}
async function markEmailCodeVerified(id) {
  await q('UPDATE email_verifications SET verified_at=NOW() WHERE id=? AND verified_at IS NULL', [id]);
}
async function verifiedEmailCode(userId, purpose) {
  const [rows] = await q(
    'SELECT id FROM email_verifications WHERE user_id=? AND purpose=? AND verified_at IS NOT NULL AND consumed_at IS NULL AND verified_at >= DATE_SUB(NOW(), INTERVAL ? MINUTE) ORDER BY id DESC LIMIT 1',
    [userId, purpose, VERIFIED_GRACE_MINUTES]
  );
  return rows[0] ? { ok: true, id: rows[0].id } : null;
}
function codePayload(code) {
  const body = { ok: true, expiresInMinutes: CODE_TTL_MINUTES };
  if (echoCodes()) body.devCode = code;
  return body;
}

// Step 1 of sign-up: phone in, code out.
app.post('/api/auth/signup/start', async (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  if (!phone) return res.status(400).json({ error: 'Enter your WhatsApp number with the country code' });
  try {
    const [existing] = await q('SELECT id FROM users WHERE phone=? LIMIT 1', [phone]);
    if (existing[0]) return res.status(409).json({ error: 'That number already has an account. Sign in instead.' });
    const issued = await issueCode(phone, 'SIGNUP');
    if (!issued.ok) return res.status(issued.status || 400).json({ error: issued.error });
    res.json(codePayload(issued.code));
  } catch (e) {
    console.error('Signup start failed:', e.message);
    res.status(500).json({ error: 'Could not send the code' });
  }
});

// The code screen checks the code before the account form appears. This does not
// spend the code, so a mistake on the next screen does not cost a new message.
app.post('/api/auth/signup/check-code', async (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  if (!phone) return res.status(400).json({ error: 'Enter your WhatsApp number with the country code' });
  try {
    const checked = await checkCode(phone, 'SIGNUP', req.body?.code);
    if (!checked.ok) return res.status(400).json({ error: checked.error });
    await markCodeVerified(checked.id);
    res.json({ ok: true });
  } catch (e) {
    console.error('Code check failed:', e.message);
    res.status(500).json({ error: 'Could not check the code' });
  }
});

// Step 2 of sign-up: code plus username and password create the account.
app.post('/api/auth/signup/verify', async (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  const username = normalizeUsername(req.body?.username);
  const password = String(req.body?.password || '');
  const email = String(req.body?.email || '').trim().toLowerCase();
  const displayName = String(req.body?.displayName || req.body?.name || '').trim() || username;
  if (!phone) return res.status(400).json({ error: 'Enter your WhatsApp number with the country code' });
  if (!USERNAME_RE.test(username)) return res.status(400).json({ error: 'Username: 3 to 32 characters, English letters, digits, underscore or hyphen only' });
  const pwProblem = passwordProblem(password);
  if (pwProblem) return res.status(400).json({ error: pwProblem });
  if (email && !EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address or leave it empty' });
  // A sign-up that started from Continue with Google keeps the address Google
  // gave us: it is the one the person proved they own, and it is what the next
  // Google sign-in will match on.
  const googleSignup = req.body?.googleLink ? pendingGoogleSignup(req) : null;
  const accountEmail = googleSignup && googleSignup.email ? googleSignup.email : email;
  try {
    const [already] = await q('SELECT id FROM users WHERE phone=? LIMIT 1', [phone]);
    if (already[0]) return res.status(409).json({ error: 'That number already has an account. Sign in instead.' });
    const verified = (await verifiedCode(phone, 'SIGNUP')) || (await checkCode(phone, 'SIGNUP', req.body?.code));
    if (!verified.ok) return res.status(400).json({ error: verified.error });
    const [clash] = await q(
      'SELECT id FROM users WHERE LOWER(username)=LOWER(?) OR (email IS NOT NULL AND email=?) OR phone=? LIMIT 1',
      [username, accountEmail || null, phone]
    );
    if (clash[0]) return res.status(409).json({ error: 'That username, email or number is already taken' });
    await burnCode(verified.id);
    const [created] = await q(
      "INSERT INTO users(email,phone,username,phone_verified,display_name,password_hash,role,status) VALUES(?,?,?,1,?,?,'CREATOR','ACTIVE')",
      [accountEmail || null, phone, username, displayName.slice(0, 120), await bcrypt.hash(password, 12)]
    );
    if (googleSignup) {
      // The account is created and the Google identity that started it is linked
      // in the same breath, so the next Continue with Google signs straight in.
      try {
        await q(
          'UPDATE users SET google_sub=?,google_email=?,google_verified=?,google_linked_at=NOW(),email_verified=CASE WHEN ? THEN 1 ELSE email_verified END WHERE id=?',
          [googleSignup.sub, googleSignup.email || null, googleSignup.emailVerified ? 1 : 0, googleSignup.emailVerified ? 1 : 0, created.insertId]
        );
        await audit(req, 'GOOGLE_LINKED', 'user', created.insertId, { email: googleSignup.email || '', from: 'signup' });
      } catch (linkError) {
        // A Google account already linked elsewhere must never cost someone their signup.
        if (linkError && linkError.code === 'ER_DUP_ENTRY') console.log('[google] signup link skipped: that Google account is linked to another user');
        else throw linkError;
      }
      req.session.googleSignup = null;
    }
    req.session.userId = created.insertId;
    req.session.role = 'CREATOR';
    req.session.sessionVersion = 1;
    // Attempts made in this browser as a guest move to the new account.
    if(req.session.takerUserId){
      try{const moved=await migrateTakerAttempts(req.session.takerUserId,created.insertId);if(moved)console.log('Moved '+moved+' exam attempt(s) to the new account '+created.insertId)}
      catch(e){console.error('Could not move the guest attempts to the new account:',e.message)}
      req.session.takerUserId = null;
    }
    await audit(req, 'SIGNUP', 'user', created.insertId, { username, phone });
    res.json({ ok: true, user: await userById(created.insertId) });
  } catch (e) {
    if (e && e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That username, email or number is already taken' });
    console.error('Signup verify failed:', e.message);
    res.status(500).json({ error: 'Could not create the account' });
  }
});

// Accounts that can reset a password: creators, teachers and admins (not takers).
async function findResetUser(raw) {
  const phone = normalizePhone(raw);
  const username = normalizeUsername(raw);
  const email = String(raw || '').toLowerCase();
  const [rows] = await q(
    `SELECT id,phone,email,username,display_name FROM users WHERE (phone=? OR LOWER(username)=LOWER(?) OR (email IS NOT NULL AND email=?)) AND role<>'TAKER' LIMIT 1`,
    [phone || '', username, email]
  );
  return rows[0] || null;
}
function maskPhone(phone) {
  const s = String(phone || '');
  if (s.length < 8) return s;
  return s.slice(0, 4) + '•'.repeat(Math.max(3, s.length - 7)) + s.slice(-3);
}

// Step 1 of a password reset: say whether the account exists, and send the code if it does.
app.post('/api/auth/password/forgot', async (req, res) => {
  const raw = String(req.body?.login || req.body?.phone || req.body?.email || '').trim();
  if (!raw) return res.status(400).json({ error: 'Enter your phone, username or email' });
  try {
    const user = await findResetUser(raw);
    if (!user) return res.status(404).json({ error: 'No account uses that number, username or email' });
    const channel = String(req.body?.channel || 'whatsapp') === 'email' ? 'email' : 'whatsapp';
    if (channel === 'email') {
      if (!user.email) return res.status(400).json({ error: 'That account has no email saved. Use WhatsApp instead.' });
      const issuedByMail = await issueEmailCode({ id: user.id, email: user.email }, 'RESET', {
        name: user.display_name,
        login: user.email || user.username || user.phone || raw,
        ar: S_isArabic(req)
      });
      if (!issuedByMail.ok) return res.status(issuedByMail.status || 400).json({ error: issuedByMail.error });
      return res.json({ ...codePayload(issuedByMail.code), exists: true, channel: 'email', emailHint: maskEmail(user.email) });
    }
    if (!user.phone) return res.status(400).json({ error: 'That account has no WhatsApp number saved. Use email instead, or ask the site admin for help.' });
    const issued = await issueCode(user.phone, 'RESET');
    if (!issued.ok) return res.status(issued.status || 400).json({ error: issued.error });
    res.json({ ...codePayload(issued.code), exists: true, channel: 'whatsapp', phoneHint: maskPhone(user.phone) });
  } catch (e) {
    console.error('Forgot password failed:', e.message);
    res.status(500).json({ error: 'Could not send the code' });
  }
});

// Step 2: check the code without spending it, so a mistake on the password step does not cost a new message.
app.post('/api/auth/password/check-code', async (req, res) => {
  const raw = String(req.body?.login || req.body?.phone || '').trim();
  if (!raw) return res.status(400).json({ error: 'Enter your phone, username or email' });
  try {
    const user = await findResetUser(raw);
    if (!user) return res.status(404).json({ error: 'No account uses that number, username or email' });
    const byMail = String(req.body?.channel || '') === 'email';
    if (byMail && !user.email) return res.status(400).json({ error: 'That account has no email saved' });
    if (!byMail && !user.phone) return res.status(400).json({ error: 'That account has no WhatsApp number saved' });
    const checked = byMail ? await checkEmailCode(user.id, 'RESET', req.body?.code) : await checkCode(user.phone, 'RESET', req.body?.code);
    if (!checked.ok) return res.status(400).json({ error: checked.error });
    if (byMail) await markEmailCodeVerified(checked.id); else await markCodeVerified(checked.id);
    res.json({ ok: true });
  } catch (e) {
    console.error('Reset code check failed:', e.message);
    res.status(500).json({ error: 'Could not check the code' });
  }
});

// Step 3: change the password with the code from the message.
app.post('/api/auth/password/reset', async (req, res) => {
  const raw = String(req.body?.login || req.body?.phone || '').trim();
  const password = String(req.body?.password || req.body?.newPassword || '');
  const confirm = req.body?.confirmPassword == null ? password : String(req.body.confirmPassword);
  if (!raw) return res.status(400).json({ error: 'Enter your phone, username or email' });
  const pwProblem = passwordProblem(password);
  if (pwProblem) return res.status(400).json({ error: pwProblem });
  if (password !== confirm) return res.status(400).json({ error: 'The two passwords do not match' });
  try {
    const user = await findResetUser(raw);
    if (!user) return res.status(400).json({ error: 'No account uses that number, username or email' });
    const byMail = String(req.body?.channel || '') === 'email';
    if (byMail && !user.email) return res.status(400).json({ error: 'That account has no email saved' });
    if (!byMail && !user.phone) return res.status(400).json({ error: 'That account has no WhatsApp number saved' });
    const verified = byMail
      ? ((await verifiedEmailCode(user.id, 'RESET')) || (await checkEmailCode(user.id, 'RESET', req.body?.code)))
      : ((await verifiedCode(user.phone, 'RESET')) || (await checkCode(user.phone, 'RESET', req.body?.code)));
    if (!verified.ok) return res.status(400).json({ error: verified.error });
    if (byMail) await q('UPDATE email_verifications SET consumed_at=NOW() WHERE id=?', [verified.id]);
    else await burnCode(verified.id);
    await q('UPDATE users SET password_hash=?,session_version=session_version+1 WHERE id=?', [await bcrypt.hash(password, 12), user.id]);
    await q('INSERT INTO security_logs(actor_user_id,action,details) VALUES(?,?,?)', [user.id, 'PASSWORD_RESET', 'Password reset with a WhatsApp code']);
    res.json({ ok: true });
  } catch (e) {
    console.error('Password reset failed:', e.message);
    res.status(500).json({ error: 'Could not change the password' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const rawLogin=String(req.body?.email||req.body?.login||'').trim();
  const login=rawLogin.toLowerCase();
  const phone=normalizePhone(rawLogin);
  const { password } = req.body || {};
  const throttleKeys = loginKeys(req, rawLogin);
  const waitMinutes = loginWaitMinutes(throttleKeys);
  if (waitMinutes) return res.status(429).json({ error: 'Too many wrong attempts. Try again in ' + waitMinutes + ' minute' + (waitMinutes===1?'':'s') + '.' });
  const [rows] = await q(
    `SELECT * FROM users WHERE (phone=? OR LOWER(username)=LOWER(?) OR (email IS NOT NULL AND LOWER(email)=?)) AND status='ACTIVE' LIMIT 1`,
    [phone||'', rawLogin, login]
  );
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password || '', u.password_hash))) {
    noteLoginFailure(throttleKeys);
    return res.status(401).json({ error: 'Wrong number, username, email or password' });
  }
  for(const k of throttleKeys) loginFailures.delete(k);
  // Exams sat in this browser before the account existed follow the person in.
  const guestTaker = req.session.takerUserId;
  // A fresh session id on every sign-in: a session id planted before login is worthless after it.
  await new Promise((resolve,reject)=>req.session.regenerate(err=>err?reject(err):resolve()));
  req.session.userId = u.id;
  req.session.role = u.role;
  req.session.sessionVersion = Number(u.session_version||1);
  if(guestTaker){
    try{const moved=await migrateTakerAttempts(guestTaker,u.id);if(moved)console.log('Moved '+moved+' exam attempt(s) to account '+u.id)}
    catch(e){console.error('Could not move the guest attempts to the account:',e.message)}
  }
  await audit(req,'LOGIN','user',u.id);
  res.json({ ok: true, user: await userById(u.id) });
});

app.post('/api/auth/logout',(req,res)=>{const uid=req.session.userId;req.session.destroy(()=>{if(uid)q('INSERT INTO activity_logs(actor_user_id,action,entity_type,entity_id) VALUES(?,?,?,?)',[uid,'LOGOUT','user',uid]).catch(()=>{});res.json({ok:true});});});

app.post('/api/auth/password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters' });
  }
  const [r] = await q(`SELECT password_hash FROM users WHERE id=?`, [req.session.userId]);
  if (!r[0] || !(await bcrypt.compare(currentPassword || '', r[0].password_hash))) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }
  await q(`UPDATE users SET password_hash=? WHERE id=?`, [await bcrypt.hash(newPassword, 12), req.session.userId]);
  await q(`INSERT INTO security_logs(actor_user_id,action,details) VALUES(?,?,?)`, [req.session.userId,'PASSWORD_CHANGED','User changed their password']);
  await audit(req,'PASSWORD_CHANGED','user',req.session.userId);
  res.json({ ok: true });
});

app.patch('/api/auth/profile', requireAuth, async (req, res) => {
  const { displayName } = req.body || {};
  if (!displayName || displayName.trim().length < 2) {
    return res.status(400).json({ error: 'Display name is too short' });
  }
  const [x] = await q(
    `SELECT id FROM users WHERE LOWER(display_name)=LOWER(?) AND id<>? LIMIT 1`,
    [displayName.trim(), req.session.userId]
  );
  if (x[0]) return res.status(400).json({ error: 'That display name is already in use' });
  await q(`UPDATE users SET display_name=? WHERE id=?`, [displayName.trim(), req.session.userId]);
  await audit(req,'PROFILE_UPDATED','user',req.session.userId,{displayName:displayName.trim()});
  res.json({ ok: true, user: await userById(req.session.userId) });
});

/* ===== Account: username, display name, phone, Google ===== */
// Settings -> Account reads and writes here. The username is the only field with
// a limit: one change every 24 hours, counted from the moment it was last saved.
const USERNAME_COOLDOWN_HOURS = 24;

function publicBaseUrl(req) {
  const fixed = process.env.PUBLIC_BASE_URL || process.env.FRONTEND_URL;
  if (fixed) return String(fixed).replace(/\/+$/, '');
  return req.protocol + '://' + req.get('host');
}
function hoursUntilText(iso) {
  const ms = new Date(iso).getTime() - Date.now();
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const hours = Math.ceil(ms / 3600000);
  return hours <= 1 ? 'less than an hour' : hours + ' hours';
}
async function accountState(userId) {
  const [rows] = await q(
    'SELECT id,email,email_verified,phone,phone_verified,username,display_name,google_email,google_verified,google_linked_at,username_changed_at FROM users WHERE id=? LIMIT 1',
    [userId]
  );
  const u = rows[0];
  if (!u) return null;
  const changedAt = u.username_changed_at ? new Date(u.username_changed_at).getTime() : 0;
  const nextAt = changedAt ? changedAt + USERNAME_COOLDOWN_HOURS * 3600000 : 0;
  return {
    username: u.username || null,
    displayName: u.display_name || '',
    email: u.email || null,
    // Google already proved an address for a linked account, so it counts as
    // verified here and everywhere this state is read.
    emailVerified: Number(u.email_verified) === 1 || Boolean(u.google_email),
    phone: u.phone || null,
    phoneVerified: Number(u.phone_verified) === 1,
    google: {
      linked: Boolean(u.google_email),
      email: u.google_email || null,
      verified: Number(u.google_verified) === 1 || Boolean(u.google_email),
      linkedAt: u.google_linked_at || null
    },
    usernameChangedAt: u.username_changed_at || null,
    usernameNextChangeAt: nextAt ? new Date(nextAt).toISOString() : null,
    canChangeUsername: !nextAt || Date.now() >= nextAt,
    usernameCooldownHours: USERNAME_COOLDOWN_HOURS
  };
}

app.get('/api/account', requireAuth, async (req, res) => {
  try {
    const account = await accountState(req.session.userId);
    if (!account) return res.status(404).json({ error: 'Account not found' });
    res.json({ account });
  } catch (e) {
    console.error('Account read failed:', e.message);
    res.status(500).json({ error: 'Could not read the account' });
  }
});

app.patch('/api/account/username', requireAuth, async (req, res) => {
  const username = normalizeUsername(req.body?.username);
  if (!USERNAME_RE.test(username)) {
    return res.status(400).json({ error: 'Username: 3 to 32 characters, English letters, digits, underscore or hyphen only' });
  }
  try {
    const account = await accountState(req.session.userId);
    if (!account) return res.status(404).json({ error: 'Account not found' });
    if (!account.canChangeUsername) {
      const left = hoursUntilText(account.usernameNextChangeAt);
      return res.status(429).json({
        error: 'You can change your username again in ' + (left || 'a moment'),
        nextChangeAt: account.usernameNextChangeAt
      });
    }
    if (username === account.username) return res.json({ ok: true, account });
    const [clash] = await q('SELECT id FROM users WHERE LOWER(username)=LOWER(?) AND id<>? LIMIT 1', [username, req.session.userId]);
    if (clash[0]) return res.status(409).json({ error: 'That username is already taken' });
    await q('UPDATE users SET username=?,username_changed_at=NOW() WHERE id=?', [username, req.session.userId]);
    await audit(req, 'USERNAME_CHANGED', 'user', req.session.userId, { username });
    res.json({ ok: true, account: await accountState(req.session.userId) });
  } catch (e) {
    if (e && e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That username is already taken' });
    console.error('Username change failed:', e.message);
    res.status(500).json({ error: 'Could not change the username' });
  }
});

// The display name has no limit, but it still has to be a name and not someone
// else's, which is what the existing profile route already enforces.
app.patch('/api/account/display-name', requireAuth, async (req, res) => {
  const displayName = String(req.body?.displayName || '').trim();
  if (displayName.length < 2) return res.status(400).json({ error: 'Display name is too short' });
  if (displayName.length > 120) return res.status(400).json({ error: 'Display name is too long' });
  try {
    const [x] = await q('SELECT id FROM users WHERE LOWER(display_name)=LOWER(?) AND id<>? LIMIT 1', [displayName, req.session.userId]);
    if (x[0]) return res.status(400).json({ error: 'That display name is already in use' });
    await q('UPDATE users SET display_name=? WHERE id=?', [displayName, req.session.userId]);
    await audit(req, 'PROFILE_UPDATED', 'user', req.session.userId, { displayName });
    res.json({ ok: true, account: await accountState(req.session.userId) });
  } catch (e) {
    console.error('Display name change failed:', e.message);
    res.status(500).json({ error: 'Could not change the display name' });
  }
});

/* --- Google: one account, one user --------------------------------------- */
function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}
function googleRedirectUri(req) {
  return process.env.GOOGLE_REDIRECT_URI || publicBaseUrl(req) + '/api/auth/google/callback';
}
async function exchangeGoogleCode(req, code) {
  const body = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID || '',
    client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirect_uri: googleRedirectUri(req),
    grant_type: 'authorization_code'
  });
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const tokens = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokens.access_token) {
    console.error('[google] token exchange failed:', tokenRes.status, JSON.stringify(tokens).slice(0, 300));
    return null;
  }
  const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: 'Bearer ' + tokens.access_token }
  });
  const info = await infoRes.json().catch(() => ({}));
  if (!infoRes.ok || !info.sub || !info.email) {
    console.error('[google] userinfo failed:', infoRes.status);
    return null;
  }
  return {
    sub: String(info.sub),
    email: String(info.email).toLowerCase(),
    emailVerified: info.email_verified === true || info.email_verified === 'true',
    name: info.name || ''
  };
}

// Sign in with Google, and link Google to an account already signed in. Both go
// through Google's consent screen and come back to one callback.
// A Google sign-in that found no account hands the profile to the sign-up form
// instead of dead-ending on an error. It rides in the session, never in the URL,
// and it expires, so a link copied out of the address bar carries nothing.
const GOOGLE_SIGNUP_TTL_MS = 30 * 60 * 1000;
function pendingGoogleSignup(req) {
  const g = req.session && req.session.googleSignup;
  if (!g || !g.sub) return null;
  if (Date.now() - Number(g.at || 0) > GOOGLE_SIGNUP_TTL_MS) {
    req.session.googleSignup = null;
    return null;
  }
  return g;
}

app.get('/api/auth/google/pending', (req, res) => {
  const g = pendingGoogleSignup(req);
  if (!g) return res.json({ pending: false });
  res.json({ pending: true, email: g.email || '', name: g.name || '', emailVerified: Boolean(g.emailVerified) });
});

app.get('/api/auth/google/start', (req, res) => {
  const flow = String(req.query.flow || 'login') === 'link' ? 'link' : 'login';
  if (!googleConfigured()) {
    return res.redirect('/?google=unconfigured');
  }
  if (flow === 'link' && !req.session.userId) return res.redirect('/?google=signin');
  const state = crypto.randomBytes(18).toString('hex');
  req.session.googleOAuth = { state, flow, at: Date.now() };
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || '',
    redirect_uri: googleRedirectUri(req),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account'
  });
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + params.toString());
});

app.get('/api/auth/google/callback', async (req, res) => {
  const saved = req.session.googleOAuth || {};
  req.session.googleOAuth = null;
  const back = (result) => res.redirect('/?google=' + encodeURIComponent(result));
  if (req.query.error) return back('cancelled');
  const code = String(req.query.code || '');
  const state = String(req.query.state || '');
  if (!code || !state || state !== saved.state) return back('invalid');
  if (!googleConfigured()) return back('unconfigured');
  try {
    const profile = await exchangeGoogleCode(req, code);
    if (!profile) return back('failed');
    const [holders] = await q('SELECT id FROM users WHERE google_sub=? LIMIT 1', [profile.sub]);

    if (saved.flow === 'link') {
      if (!req.session.userId) return back('signin');
      if (holders[0] && Number(holders[0].id) !== Number(req.session.userId)) return back('inuse');
      await q('UPDATE users SET google_sub=?,google_email=?,google_verified=?,google_linked_at=NOW() WHERE id=?', [
        profile.sub, profile.email, profile.emailVerified ? 1 : 0, req.session.userId
      ]);
      if (profile.emailVerified) await markEmailVerifiedIfSame(req.session.userId, profile.email);
      await audit(req, 'GOOGLE_LINKED', 'user', req.session.userId, { email: profile.email });
      return back('linked');
    }

    // Sign in: only an account that already exists may come in. Nothing is
    // created here, ever.
    let userId = holders[0] ? Number(holders[0].id) : null;
    if (!userId && profile.emailVerified) {
      const [byEmail] = await q('SELECT id,status FROM users WHERE email IS NOT NULL AND LOWER(email)=? LIMIT 1', [profile.email]);
      if (byEmail[0] && byEmail[0].status === 'ACTIVE') {
        userId = Number(byEmail[0].id);
        await q('UPDATE users SET google_sub=?,google_email=?,google_verified=1,google_linked_at=COALESCE(google_linked_at,NOW()) WHERE id=?', [
          profile.sub, profile.email, userId
        ]);
      }
    }
    if (!userId) {
      // Nobody on the site uses this Google address. Send them to create the
      // account with the Google details already in it, rather than an error.
      req.session.googleSignup = {
        sub: profile.sub,
        email: profile.email || '',
        emailVerified: Boolean(profile.emailVerified),
        name: profile.name || '',
        at: Date.now()
      };
      return back('new');
    }
    const [rows] = await q("SELECT id,role,session_version,status FROM users WHERE id=? AND status='ACTIVE' LIMIT 1", [userId]);
    const u = rows[0];
    if (!u) return back('noaccount');
    await q('UPDATE users SET google_email=?,google_verified=? WHERE id=?', [profile.email, profile.emailVerified ? 1 : 0, userId]);
    if (profile.emailVerified) await markEmailVerifiedIfSame(userId, profile.email);
    req.session.userId = u.id;
    req.session.role = u.role;
    req.session.sessionVersion = Number(u.session_version || 1);
    await audit(req, 'LOGIN_GOOGLE', 'user', u.id, { email: profile.email });
    return back('signedin');
  } catch (e) {
    console.error('[google] callback failed:', e.message);
    return back('failed');
  }
});

app.post('/api/account/google/unlink', requireAuth, async (req, res) => {
  try {
    await q('UPDATE users SET google_sub=NULL,google_email=NULL,google_verified=0,google_linked_at=NULL WHERE id=?', [req.session.userId]);
    await q('DELETE FROM email_verifications WHERE user_id=? AND purpose=?', [req.session.userId, 'VERIFY_ACCOUNT']);
    await audit(req, 'GOOGLE_UNLINKED', 'user', req.session.userId);
    res.json({ ok: true, account: await accountState(req.session.userId) });
  } catch (e) {
    console.error('Google unlink failed:', e.message);
    res.status(500).json({ error: 'Could not unlink the Google account' });
  }
});

// Ask for the verification email. The link in it is the only thing that flips
// the row to Verified.
app.post('/api/account/google/verify', requireAuth, async (req, res) => {
  try {
    const account = await accountState(req.session.userId);
    if (!account) return res.status(404).json({ error: 'Account not found' });
    if (!account.google.linked) return res.status(400).json({ error: 'Link a Google account first' });
    if (account.google.verified) return res.json({ ok: true, alreadyVerified: true, email: account.google.email });
    if (!mailConfigured()) return res.status(503).json({ error: 'Email sending is not configured on the server yet' });
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await q(
      "INSERT INTO email_verifications(user_id,email,purpose,token_hash,expires_at) VALUES(?,?,'VERIFY_ACCOUNT',?,DATE_ADD(NOW(), INTERVAL 24 HOUR))",
      [req.session.userId, account.google.email, tokenHash]
    );
    const link = publicBaseUrl(req) + '/api/auth/google/verify?token=' + token;
    const mail = verifyAccountEmail({
      link,
      email: account.google.email,
      ar: S_isArabic(req),
      name: account.displayName
    });
    const sent = await sendMail({ to: account.google.email, subject: mail.subject, html: mail.html, text: mail.text });
    if (!sent.ok) return res.status(503).json({ error: sent.error || 'Could not send the verification email' });
    await audit(req, 'GOOGLE_VERIFY_SENT', 'user', req.session.userId, { email: account.google.email });
    res.json({ ok: true, email: account.google.email });
  } catch (e) {
    console.error('Verification email failed:', e.message);
    res.status(500).json({ error: 'Could not send the verification email' });
  }
});

app.get('/api/auth/google/verify', async (req, res) => {
  const token = String(req.query.token || '');
  const page = (ok, message) => res.status(ok ? 200 : 400).type('html').send(verifyResultPage(ok, message));
  if (!/^[a-f0-9]{64}$/i.test(token)) return page(false, 'This link is not valid.');
  try {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const [rows] = await q(
      "SELECT id,user_id,email,consumed_at,expires_at FROM email_verifications WHERE token_hash=? AND purpose='VERIFY_ACCOUNT' ORDER BY id DESC LIMIT 1",
      [tokenHash]
    );
    const row = rows[0];
    if (!row) return page(false, 'This link is not valid.');
    if (row.consumed_at) return page(true, 'This account was already verified.');
    if (new Date(row.expires_at).getTime() < Date.now()) return page(false, 'This link has expired. Ask for a new one from Settings.');
    await q('UPDATE email_verifications SET consumed_at=NOW() WHERE id=?', [row.id]);
    await q('UPDATE users SET google_verified=1,google_email=COALESCE(google_email,?) WHERE id=?', [row.email, row.user_id]);
    const [check] = await q('SELECT google_verified FROM users WHERE id=? LIMIT 1', [row.user_id]);
    if (!check[0] || Number(check[0].google_verified) !== 1) {
      console.error('Google verify did not stick for user', row.user_id);
      return page(false, 'We could not save the verification. Ask for a new link from Settings.');
    }
    await markEmailVerifiedIfSame(row.user_id, row.email);
    await q("INSERT INTO security_logs(actor_user_id,action,details) VALUES(?,?,?)", [row.user_id, 'GOOGLE_VERIFIED', 'Google account verified by email link']);
    res.status(200).type('html').send(verifyResultPage(true, 'Your Google account is verified.', row.email));
  } catch (e) {
    console.error('Verify link failed:', e.message);
    page(false, 'Could not verify that link right now.');
  }
});

/* --- The account's own email -------------------------------------------- */
// A Google sign-in that proves the same address also proves the account email,
// so the badge fills in without a second email.
async function markEmailVerifiedIfSame(userId, email) {
  const address = String(email || '').trim().toLowerCase();
  if (!address) return;
  try {
    await q('UPDATE users SET email_verified=1 WHERE id=? AND email IS NOT NULL AND LOWER(email)=?', [userId, address]);
  } catch (e) {
    console.error('Could not sync the email verification state:', e.message);
  }
}

// Ask for a verification link for the address the person signed up with.
app.post('/api/account/email/verify', requireAuth, async (req, res) => {
  try {
    const account = await accountState(req.session.userId);
    if (!account) return res.status(404).json({ error: 'Account not found' });
    if (!account.email) return res.status(400).json({ error: 'This account has no email saved. Use WhatsApp instead.' });
    if (account.emailVerified) return res.json({ ok: true, alreadyVerified: true, email: account.email });
    if (!mailConfigured()) return res.status(503).json({ error: 'Email sending is not configured on the server yet' });
    if (!isDev()) {
      const [recent] = await q(
        "SELECT TIMESTAMPDIFF(SECOND, created_at, NOW()) AS age FROM email_verifications WHERE user_id=? AND purpose='EMAIL_VERIFY' ORDER BY id DESC LIMIT 1",
        [req.session.userId]
      );
      if (recent[0] && Number(recent[0].age) < 45) {
        return res.status(429).json({ error: 'An email was just sent. Give it a moment before asking for another one.' });
      }
    }
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await q(
      "INSERT INTO email_verifications(user_id,email,purpose,token_hash,expires_at) VALUES(?,?,'EMAIL_VERIFY',?,DATE_ADD(NOW(), INTERVAL 24 HOUR))",
      [req.session.userId, account.email, tokenHash]
    );
    const link = publicBaseUrl(req) + '/api/auth/email/verify?token=' + token;
    const mail = verifyAccountEmail({ link, email: account.email, ar: S_isArabic(req), name: account.displayName });
    const sent = await sendMail({ to: account.email, subject: mail.subject, html: mail.html, text: mail.text });
    if (!sent.ok) return res.status(503).json({ error: sent.error || 'Could not send the verification email' });
    await audit(req, 'EMAIL_VERIFY_SENT', 'user', req.session.userId, { email: account.email });
    res.json({ ok: true, email: account.email });
  } catch (e) {
    console.error('Email verification failed:', e.message);
    res.status(500).json({ error: 'Could not send the verification email' });
  }
});

app.get('/api/auth/email/verify', async (req, res) => {
  const token = String(req.query.token || '');
  const page = (ok, message) => res.status(ok ? 200 : 400).type('html').send(verifyResultPage(ok, message, null, 'Email verified'));
  if (!/^[a-f0-9]{64}$/i.test(token)) return page(false, 'This link is not valid.');
  try {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const [rows] = await q(
      "SELECT id,user_id,email,consumed_at,expires_at FROM email_verifications WHERE token_hash=? AND purpose='EMAIL_VERIFY' ORDER BY id DESC LIMIT 1",
      [tokenHash]
    );
    const row = rows[0];
    if (!row) return page(false, 'This link is not valid.');
    if (row.consumed_at) return page(true, 'This address was already verified.');
    if (new Date(row.expires_at).getTime() < Date.now()) return page(false, 'This link has expired. Ask for a new one from Settings.');
    await q('UPDATE email_verifications SET consumed_at=NOW() WHERE id=?', [row.id]);
    await q('UPDATE users SET email_verified=1 WHERE id=?', [row.user_id]);
    // Read it back: a link that says "verified" while the row still says 0 is the
    // worst outcome, so never answer success without seeing the write land.
    const [check] = await q('SELECT email_verified FROM users WHERE id=? LIMIT 1', [row.user_id]);
    if (!check[0] || Number(check[0].email_verified) !== 1) {
      console.error('Email verify did not stick for user', row.user_id);
      return page(false, 'We could not save the verification. Ask for a new link from Settings.');
    }
    await q("INSERT INTO security_logs(actor_user_id,action,details) VALUES(?,?,?)", [row.user_id, 'EMAIL_VERIFIED', 'Account email verified by link']);
    res.status(200).type('html').send(verifyResultPage(true, 'Your email address is verified.', row.email, 'Email verified'));
  } catch (e) {
    console.error('Email verify link failed:', e.message);
    page(false, 'Could not verify that link right now.');
  }
});

function S_isArabic(req) {
  return String(req.query.lang || req.headers['accept-language'] || '').toLowerCase().startsWith('ar');
}
function verifyResultPage(ok, message, email, heading) {
  const site = process.env.PUBLIC_SITE_URL || 'https://emte7ny-shokran-production.up.railway.app';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + (ok ? (heading || 'Google account verified') : 'Verification link problem') + ' · امتحني شكرا</title>'
    + '<style>'
    + ':root{color-scheme:light dark}'
    + 'body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(120% 90% at 50% 0%,#efe7ff,#f7f5fb 60%);font-family:-apple-system,Segoe UI,Roboto,Cairo,sans-serif;color:#1b1725;padding:24px}'
    + '@media(prefers-color-scheme:dark){body{background:radial-gradient(120% 90% at 50% 0%,#241436,#0d0a13 65%);color:#f4f2f8}}'
    + '.card{width:min(420px,100%);text-align:center;padding:34px 26px;border-radius:30px;background:rgba(255,255,255,.86);border:1px solid rgba(23,19,31,.08);box-shadow:0 30px 80px rgba(23,19,31,.16)}'
    + '@media(prefers-color-scheme:dark){.card{background:rgba(24,20,33,.9);border-color:rgba(255,255,255,.09);box-shadow:0 30px 80px rgba(0,0,0,.55)}}'
    + '.mark{width:78px;height:78px;border-radius:24px;display:grid;place-items:center;margin:0 auto 18px;font-size:38px;font-weight:800}'
    + (ok
      ? '.mark{background:color-mix(in srgb,#0f8a4d 14%,transparent);border:2px solid #0f8a4d;color:#0f8a4d;box-shadow:0 0 38px rgba(15,138,77,.35)}'
      : '.mark{background:color-mix(in srgb,#d92d20 12%,transparent);border:2px solid #d92d20;color:#d92d20}')
    + 'h1{font-size:22px;margin:0 0 10px}p{margin:0 0 8px;font-size:14px;line-height:1.65;opacity:.8}'
    + 'small{display:block;margin-top:6px;font-size:12.5px;opacity:.65;word-break:break-all}'
    + 'a{display:inline-block;margin-top:20px;padding:12px 22px;border-radius:12px;background:linear-gradient(120deg,#7c3aed,#a855f7);color:#fff;text-decoration:none;font-weight:700;font-size:14px}'
    + '</style></head><body><div class="card">'
    + '<div class="mark">' + (ok ? '✓' : '!') + '</div>'
    + '<h1>' + (ok ? (heading || 'Google account verified') : 'This link did not work') + '</h1>'
    + '<p>' + message + '</p>'
    + (email ? '<small>' + email + '</small>' : '')
    + '<p style="margin-top:14px">' + (ok ? 'Go back to Settings and the row now shows Verified.' : 'Open Settings and ask for a new verification email.') + '</p>'
    + '<a href="' + site + '/settings">Back to Settings</a>'
    + '</div></body></html>';
}

/* --- Emailed codes, for the reset flow -------------------------------- */
async function issueEmailCode(user, purpose, extra = {}) {
  if (!mailConfigured()) return { ok: false, status: 503, error: 'Email sending is not configured on the server yet' };
  if (!isDev()) {
    const [recent] = await q(
      'SELECT TIMESTAMPDIFF(SECOND, created_at, NOW()) AS age FROM email_verifications WHERE email=? AND purpose=? ORDER BY id DESC LIMIT 1',
      [user.email, purpose]
    );
    if (recent[0] && Number(recent[0].age) < 45) {
      return { ok: false, status: 429, error: 'An email was just sent to this address. Give it a moment before asking for another one.' };
    }
  }
  const code = String(Math.floor(1000 + Math.random() * 9000));
  await q(
    "INSERT INTO email_verifications(user_id,email,purpose,code_hash,expires_at) VALUES(?,?,?,?,DATE_ADD(NOW(), INTERVAL ? MINUTE))",
    [user.id, user.email, purpose, await bcrypt.hash(code, 10), CODE_TTL_MINUTES]
  );
  const mail = codeEmail({
    code,
    minutes: CODE_TTL_MINUTES,
    purpose,
    ar: Boolean(extra.ar),
    name: extra.name,
    login: extra.login || user.email
  });
  const sent = await sendMail({ to: user.email, subject: mail.subject, html: mail.html, text: mail.text });
  if (!sent.ok) return { ok: false, status: 503, error: sent.error || 'Could not send the email' };
  return { ok: true, code };
}
async function checkEmailCode(userId, purpose, code) {
  const [rows] = await q(
    'SELECT id,code_hash,attempts,expires_at,consumed_at FROM email_verifications WHERE user_id=? AND purpose=? ORDER BY id DESC LIMIT 1',
    [userId, purpose]
  );
  const row = rows[0];
  if (!row || row.consumed_at) return { ok: false, error: 'Request a new code' };
  if (new Date(row.expires_at).getTime() < Date.now()) return { ok: false, error: 'That code has expired. Request a new one.' };
  if (Number(row.attempts) >= 5) return { ok: false, error: 'Too many attempts on that code. Request a new one.' };
  const matches = await bcrypt.compare(String(code || ''), row.code_hash || '');
  await q('UPDATE email_verifications SET attempts=attempts+1 WHERE id=?', [row.id]);
  if (!matches) return { ok: false, error: 'That code is not correct' };
  return { ok: true, id: row.id };
}
function maskEmail(email) {
  const s = String(email || '');
  const at = s.indexOf('@');
  if (at < 1) return s;
  const name = s.slice(0, at);
  const shown = name.length <= 2 ? name[0] + '•' : name.slice(0, 2) + '•'.repeat(Math.min(6, name.length - 2));
  return shown + s.slice(at);
}
// Which channels this account can receive a reset code on.
app.post('/api/auth/password/channels', async (req, res) => {
  const raw = String(req.body?.login || req.body?.phone || req.body?.email || '').trim();
  if (!raw) return res.status(400).json({ error: 'Enter your phone, username or email' });
  try {
    const [rows] = await q(
      "SELECT id,phone,email FROM users WHERE (phone=? OR LOWER(username)=LOWER(?) OR (email IS NOT NULL AND LOWER(email)=?)) AND role<>'TAKER' LIMIT 1",
      [normalizePhone(raw) || '', normalizeUsername(raw), String(raw).toLowerCase()]
    );
    const user = rows[0];
    if (!user) return res.status(404).json({ error: 'No account uses that number, username or email' });
    const channels = [];
    if (user.email) channels.push('email');
    if (user.phone) channels.push('whatsapp');
    if (!channels.length) return res.status(400).json({ error: 'That account has no email or WhatsApp number saved. Ask the site admin for help.' });
    res.json({
      exists: true,
      channels,
      emailHint: user.email ? maskEmail(user.email) : null,
      phoneHint: user.phone ? maskPhone(user.phone) : null
    });
  } catch (e) {
    console.error('Reset channel lookup failed:', e.message);
    res.status(500).json({ error: 'Could not check that account' });
  }
});


;

;

;

;

;

;
;
;
;
;
;

;

;
;

;
;
app.patch('/api/admin/exams/:id',requireCreator,async(req,res)=>{const id=Number(req.params.id);try{await assertOwner(req,'exams',id)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}const {title,description='',startsAt=null,endsAt=null,durationMinutes=null,questions=[]}=req.body||{};if(!title?.trim()||!Array.isArray(questions)||!questions.length)return res.status(400).json({error:'Exam title and questions are required'});if(startsAt&&endsAt&&new Date(endsAt)<=new Date(startsAt))return res.status(400).json({error:'Deadline must be after start time'});const conn=await pool.getConnection();try{await conn.beginTransaction();const startMs=Date.now(),endMs=cairoEpoch(endsAt);if(endsAt&&!Number.isFinite(endMs))throw new Error('Invalid deadline');if(endMs!==null&&endMs<=startMs)throw new Error('Deadline must be after the current time');const [r]=await conn.execute("UPDATE exams SET title=?,description=?,starts_at=?,ends_at=?,timer_started_ms=?,ends_at_ms=?,timer_started_at=CURRENT_TIMESTAMP,duration_minutes=? WHERE id=?",[title.trim(),String(description||'').trim(),startsAt||null,endsAt||null,startMs,endMs,durationMinutes?Number(durationMinutes):null,id]);if(!r.affectedRows)throw new Error('Exam not found');const [existingRows]=await conn.execute('SELECT id FROM exam_questions WHERE exam_id=?',[id]);const existingIds=new Set(existingRows.map(row=>Number(row.id)));const submittedIds=new Set();let inserted=0;for(let i=0;i<questions.length;i++){const qn=questions[i],text=String(qn.questionText||'').trim();if(!text)continue;const type=['MCQ','TRUE_FALSE','SHORT','LONG'].includes(qn.questionType)?qn.questionType:'MCQ';const opts=type==='MCQ'?(Array.isArray(qn.options)?qn.options.map(v=>String(v||'').trim()).filter(Boolean).slice(0,8):[]):null;if(type==='MCQ'&&(!opts||opts.length<2))throw new Error('MCQ needs at least two options');const rawCorrect=String(qn.correctAnswer??'').trim().toUpperCase();const correct=type==='MCQ'?String(qn.correctAnswer||'').trim():(type==='TRUE_FALSE'?rawCorrect:null);if(type==='TRUE_FALSE'&&!['TRUE','FALSE'].includes(correct))throw new Error('True/False questions must have TRUE or FALSE as the correct answer');if(type==='MCQ'&&!opts.includes(correct))throw new Error('Correct answer must be one of the MCQ options');const values=[text,type,opts?JSON.stringify(opts):null,correct,Math.max(.5,Number(qn.points)||1),inserted++];const questionId=Number(qn.id||0);if(questionId){if(!existingIds.has(questionId)||submittedIds.has(questionId))throw new Error('Invalid or duplicate question id. Reload the exam and try again.');submittedIds.add(questionId);await conn.execute('UPDATE exam_questions SET question_text=?,question_type=?,options_json=?,correct_answer=?,points=?,sort_order=? WHERE id=? AND exam_id=?',[...values,questionId,id]);}else{const [created]=await conn.execute('INSERT INTO exam_questions(exam_id,question_text,question_type,options_json,correct_answer,points,sort_order) VALUES(?,?,?,?,?,?,?)',[id,...values]);submittedIds.add(Number(created.insertId));}}if(!inserted)throw new Error('Add at least one valid question');const removedIds=[...existingIds].filter(questionId=>!submittedIds.has(questionId));if(removedIds.length){const placeholders=removedIds.map(()=>'?').join(',');const [answered]=await conn.execute('SELECT DISTINCT question_id FROM exam_answers WHERE question_id IN ('+placeholders+')',[...removedIds]);if(answered.length)throw new Error('Some removed questions already have student answers. Keep those questions in the exam to preserve submissions.');await conn.execute('DELETE FROM exam_questions WHERE exam_id=? AND id IN ('+placeholders+')',[id,...removedIds]);}
const [regradeResult]=await conn.execute(`
  UPDATE exam_answers ea
  JOIN exam_questions qn ON qn.id=ea.question_id
  JOIN exam_attempts a ON a.id=ea.attempt_id
  SET ea.is_correct=CASE
        WHEN TRIM(COALESCE(ea.answer_text,''))<>'' AND LOWER(TRIM(ea.answer_text))=LOWER(TRIM(COALESCE(qn.correct_answer,''))) THEN 1
        ELSE 0
      END,
      ea.points_awarded=CASE
        WHEN TRIM(COALESCE(ea.answer_text,''))<>'' AND LOWER(TRIM(ea.answer_text))=LOWER(TRIM(COALESCE(qn.correct_answer,''))) THEN qn.points
        ELSE 0
      END
  WHERE a.exam_id=? AND a.status='SUBMITTED' AND qn.question_type IN ('MCQ','TRUE_FALSE')
`,[id]);
const [scoreUpdate]=await conn.execute(`
  UPDATE exam_attempts a
  JOIN (
    SELECT a2.id AS attempt_id,
      COALESCE(SUM(CASE WHEN ea.is_correct=1 THEN qn.points ELSE 0 END),0) AS recalculated_score
    FROM exam_attempts a2
    LEFT JOIN exam_questions qn ON qn.exam_id=a2.exam_id
    LEFT JOIN exam_answers ea ON ea.attempt_id=a2.id AND ea.question_id=qn.id
    WHERE a2.exam_id=? AND a2.status='SUBMITTED'
    GROUP BY a2.id
  ) totals ON totals.attempt_id=a.id
  SET a.score=totals.recalculated_score
  WHERE a.exam_id=? AND a.status='SUBMITTED'
`,[id,id]);
const [regradedRows]=await conn.execute("SELECT COUNT(*) AS count FROM exam_attempts WHERE exam_id=? AND status='SUBMITTED'",[id]);
const regradedAttempts=Number(regradedRows[0]?.count||0);
await conn.commit();await audit(req,'EXAM_UPDATED','exam',id,{regradedAttempts,autoAnswersUpdated:Number(regradeResult.affectedRows||0)});pushGlobalEvent('data-changed',{path:'/api/admin/exams/'+id,method:'PATCH',examId:id,regradedAttempts});res.json({ok:true,regradedAttempts,autoAnswersUpdated:Number(regradeResult.affectedRows||0)});}catch(e){await conn.rollback();res.status(400).json({error:e.message})}finally{conn.release()}});
app.delete('/api/admin/exams/:id',requireCreator,async(req,res)=>{const id=Number(req.params.id);try{await assertOwner(req,'exams',id)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}const [r]=await q("DELETE FROM exams WHERE id=?",[id]);if(!r.affectedRows)return res.status(404).json({error:'Exam not found'});await audit(req,'EXAM_DELETED','exam',id);pushGlobalEvent('data-changed',{path:'/api/admin/exams/'+id,method:'DELETE',examId:id});res.json({ok:true});});
app.get('/api/teacher/exam-logs',requireCreator,async(req,res)=>{
  try{
    const [actor]=await q('SELECT role,is_super_admin FROM users WHERE id=? LIMIT 1',[req.session.userId]);
    const isAdmin=Number(actor[0]?.is_super_admin)===1||actor[0]?.role==='ADMIN';
    const where=isAdmin?"(l.action LIKE 'EXAM\\_%' OR l.entity_type IN ('exam','exam_attempt','exam_submission'))":"((l.action LIKE 'EXAM\\_%' OR l.entity_type IN ('exam','exam_attempt','exam_submission')) AND l.entity_id IN (SELECT e.id FROM exams e WHERE e.created_by=?))";
    const args=isAdmin?[]:[req.session.userId];
    const [activity]=await q('SELECT l.id,l.actor_user_id,l.action,l.entity_type,l.entity_id,l.details,l.created_at,COALESCE(u.display_name,\'system\') actor_name FROM activity_logs l LEFT JOIN users u ON u.id=l.actor_user_id WHERE '+where+' ORDER BY l.created_at DESC LIMIT 500',args);
    res.setHeader('Cache-Control','private, no-store');
    res.json({activity,security:[]});
  }catch(e){console.error('Exam logs failed:',e);res.status(500).json({error:'Could not load exam logs'})}
});
app.get('/api/exams/:id/edit',requireCreator,async(req,res)=>{const id=Number(req.params.id);try{await assertOwner(req,'exams',id)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}const [rows]=await q("SELECT id,title,description,starts_at,ends_at,duration_minutes,status,created_by FROM exams WHERE id=? LIMIT 1",[id]);if(!rows[0])return res.status(404).json({error:'Exam not found'});const [questions]=await q('SELECT id,question_text,question_type,options_json,correct_answer,points,sort_order FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[id]);res.json({exam:rows[0],questions:questions.map(x=>({...x,options_json:typeof x.options_json==='string'?(JSON.parse(x.options_json||'[]')):(x.options_json||[])}))});});
app.post('/api/admin/exams/:examId/submissions/:attemptId/unlock',requireCreator,async(req,res)=>{
  const examId=Number(req.params.examId),attemptId=Number(req.params.attemptId);
  if(!Number.isSafeInteger(examId)||!Number.isSafeInteger(attemptId))return res.status(400).json({error:'Invalid submission'});
  const [grader]=await q('SELECT role,is_super_admin FROM users WHERE id=? LIMIT 1',[req.session.userId]);
  if(!grader[0]||(grader[0].role!=='CREATOR'&&grader[0].role!=='ADMIN'&&Number(grader[0].is_super_admin)!==1))return res.status(403).json({error:'Only the exam owner can unlock this attempt'});
  try{await assertOwner(req,'exams',examId)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}
  const conn=await pool.getConnection();
  let userId=null,remainingMs=null;
  try{
    await conn.beginTransaction();
    const [rows]=await conn.execute(`
      SELECT a.id,a.user_id,a.status,a.started_at,a.paused_remaining_ms,a.current_index,a.question_started_ms,
             e.duration_minutes,e.ends_at,e.mode
      FROM exam_attempts a JOIN exams e ON e.id=a.exam_id
      WHERE a.id=? AND a.exam_id=? LIMIT 1 FOR UPDATE
    `,[attemptId,examId]);
    const attempt=rows[0];
    if(!attempt){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
    if(attempt.status!=='LOCKED'){await conn.rollback();return res.status(400).json({error:'This attempt is not locked'});}
    userId=attempt.user_id;
    const frozen=attempt.paused_remaining_ms===null||attempt.paused_remaining_ms===undefined?null:Math.max(0,Number(attempt.paused_remaining_ms)||0);
    if(String(attempt.mode||'NORMAL')==='PER_QUESTION'){
      // Per-question exams freeze the question that was on screen: the question
      // starts again with exactly the time that was left on it.
      const [clockRows]=await conn.execute('SELECT time_limit_seconds FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[examId]);
      const index=Math.min(Math.max(0,Number(attempt.current_index)||0),Math.max(0,clockRows.length-1));
      const secs=questionSeconds(clockRows[index]);
      if(frozen!==null&&secs>0){
        remainingMs=frozen;
        const usedMs=Math.max(0,secs*1000-frozen);
        await conn.execute(`
          UPDATE exam_attempts
          SET status='STARTED',lock_reason=NULL,paused_remaining_ms=NULL,question_started_ms=?
          WHERE id=? AND exam_id=? AND status='LOCKED'
        `,[Date.now()-usedMs,attemptId,examId]);
      }else{
        await conn.execute("UPDATE exam_attempts SET status='STARTED',lock_reason=NULL,paused_remaining_ms=NULL WHERE id=? AND exam_id=? AND status='LOCKED'",[attemptId,examId]);
      }
    }else if(Number(attempt.duration_minutes||0)>0){
      const durationMs=Number(attempt.duration_minutes)*60000;
      if(frozen!==null){
        remainingMs=frozen;
      }else{
        const started=new Date(attempt.started_at).getTime();
        remainingMs=Math.max(0,durationMs-(Date.now()-started));
      }
      const elapsedUs=Math.max(0,Math.round((durationMs-remainingMs)*1000));
      await conn.execute(`
        UPDATE exam_attempts
        SET status='STARTED',lock_reason=NULL,
            started_at=DATE_SUB(NOW(),INTERVAL ? MICROSECOND),
            paused_remaining_ms=NULL
        WHERE id=? AND exam_id=? AND status='LOCKED'
      `,[elapsedUs,attemptId,examId]);
    }else{
      await conn.execute("UPDATE exam_attempts SET status='STARTED',lock_reason=NULL,paused_remaining_ms=NULL WHERE id=? AND exam_id=? AND status='LOCKED'",[attemptId,examId]);
    }
    await conn.commit();
  }catch(e){
    try{await conn.rollback()}catch{}
    console.error('Exam unlock failed:',e);
    return res.status(500).json({error:'Could not unlock this exam attempt'});
  }finally{conn.release();}
  const finalization=await gradeAndMaybeFinalizeExamAttempt(attemptId,false);
  const status=finalization?.status||'STARTED';
  await audit(req,'EXAM_UNLOCKED','exam',examId,{attemptId,userId,remainingMs});
  pushGlobalEvent('data-changed',{path:'/api/admin/exams/'+examId+'/submissions/'+attemptId+'/unlock',method:'POST',examId,attemptId,userId});
  if(status==='STARTED')pushUserEvent(userId,'exam-unlocked',{examId,attemptId,status:'STARTED',remainingMs});
  res.json({ok:true,status,remainingMs});
});

app.get('/api/admin/exams/:id/submissions/:attemptId',requireCreator,async(req,res)=>{
  const examId=Number(req.params.id),attemptId=Number(req.params.attemptId);
  if(!Number.isSafeInteger(examId)||!Number.isSafeInteger(attemptId)) return res.status(400).json({error:'Invalid submission'});
  try{await assertOwner(req,'exams',examId)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}
  const [attemptRows]=await q(`SELECT a.id,a.exam_id,a.user_id,a.taker_name,a.status,a.score,a.started_at,a.submitted_at,a.paused_remaining_ms,a.current_index,a.question_started_ms,e.duration_minutes,e.mode,COALESCE(a.taker_name,u.display_name) display_name,e.title
    FROM exam_attempts a JOIN users u ON u.id=a.user_id JOIN exams e ON e.id=a.exam_id WHERE a.id=? AND a.exam_id=? LIMIT 1`,[attemptId,examId]);
  if(!attemptRows[0]) return res.status(404).json({error:'Submission not found'});
  const [securityCount]=await q("SELECT COUNT(*) screenshot_attempts FROM exam_security_events WHERE attempt_id=? AND event_type IN ('SCREENSHOT_ATTEMPT','SCREENSHOT_KEY_DETECTED')",[attemptId]);
  attemptRows[0].screenshot_attempts=Number(securityCount[0]?.screenshot_attempts||0);
  const [securityEvents]=await q('SELECT event_type,source,created_at FROM exam_security_events WHERE attempt_id=? ORDER BY created_at DESC,id DESC',[attemptId]);
  const [questions]=await q(`SELECT q.id,q.question_text,q.question_type,q.options_json,q.correct_answer,q.correct_answer AS auto_correct_answer,q.points, ans.answer_text,ans.is_correct,ans.points_awarded,ans.teacher_correct_answer,ans.image_size_bytes, CASE WHEN ans.is_correct IS NULL THEN 0 ELSE 1 END AS graded FROM exam_questions q
    LEFT JOIN exam_answers ans ON ans.question_id=q.id AND ans.attempt_id=?
    WHERE q.exam_id=? ORDER BY q.sort_order`,[attemptId,examId]);
  const total=questions.reduce((n,x)=>n+Number(x.points||0),0);
  const currentScore=questions.reduce((n,x)=>n+(x.is_correct===1||x.is_correct===true?Number(x.points||0):0),0);
  attemptRows[0].score=currentScore;
  attemptRows[0].remaining_ms=examAttemptRemainingMs(attemptRows[0],questions);
  res.json({attempt:attemptRows[0],total,percent:total?Math.round(currentScore/total*100):0,securityEvents,
    questions:questions.map(x=>({...x,options_json:typeof x.options_json==='string'?(JSON.parse(x.options_json||'[]')):(x.options_json||[])}))});
});

app.patch('/api/admin/exams/:examId/submissions/:attemptId/questions/:questionId',requireCreator,async(req,res)=>{const examId=Number(req.params.examId),attemptId=Number(req.params.attemptId),questionId=Number(req.params.questionId);if(![examId,attemptId,questionId].every(Number.isSafeInteger))return res.status(400).json({error:'Invalid grading request'});const [graderRows]=await q('SELECT role,is_super_admin FROM users WHERE id=? LIMIT 1',[req.session.userId]);if(!graderRows[0]||(graderRows[0].role!=='CREATOR'&&graderRows[0].role!=='ADMIN'&&Number(graderRows[0].is_super_admin)!==1))return res.status(403).json({error:'Only the exam owner can grade submissions'});try{await assertOwner(req,'exams',examId)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}const correct=!!req.body?.correct,correctAnswer=String(req.body?.correctAnswer||'').trim();const [rows]=await q('SELECT q.id,q.question_type,q.points,ea.id answer_id FROM exam_questions q LEFT JOIN exam_answers ea ON ea.question_id=q.id AND ea.attempt_id=? WHERE q.id=? AND q.exam_id=? LIMIT 1',[attemptId,questionId,examId]);const qn=rows[0];if(!qn)return res.status(404).json({error:'Question answer not found'});if(!['SHORT','LONG'].includes(qn.question_type))return res.status(400).json({error:'Only Short and Long answers can be manually graded'});if(!qn.answer_id)return res.status(404).json({error:'Student did not submit an answer'});if(!correct&&!correctAnswer)return res.status(400).json({error:'Please enter the correct answer'});const savedTeacherAnswer=correct?(correctAnswer||String((await q('SELECT answer_text FROM exam_answers WHERE id=? LIMIT 1',[qn.answer_id]))[0][0]?.answer_text||'Correct')):correctAnswer;
await q('UPDATE exam_answers SET is_correct=?,points_awarded=?,teacher_correct_answer=? WHERE id=?',[correct?1:0,correct?Number(qn.points):0,savedTeacherAnswer||null,qn.answer_id]);
const [savedGradeRows]=await q('SELECT is_correct,points_awarded,teacher_correct_answer FROM exam_answers WHERE id=? LIMIT 1',[qn.answer_id]);
if(!savedGradeRows[0] || savedGradeRows[0].is_correct===null)return res.status(500).json({error:'The teacher grade was not saved'});
const [scoreRows]=await q("SELECT COALESCE(SUM(CASE WHEN ea.is_correct=1 THEN q.points ELSE 0 END),0) score,COALESCE(SUM(q.points),0) total FROM exam_questions q LEFT JOIN exam_answers ea ON ea.question_id=q.id AND ea.attempt_id=? WHERE q.exam_id=?",[attemptId,examId]);const score=Number(scoreRows[0]?.score||0),total=Number(scoreRows[0]?.total||0),percent=total?Math.round(score/total*100):0;await q('UPDATE exam_attempts SET score=? WHERE id=?',[score,attemptId]);await audit(req,'EXAM_ANSWER_GRADED','exam',examId,{attemptId,questionId,correct,score,total,percent});
const [attemptOwner]=await q('SELECT user_id FROM exam_attempts WHERE id=? LIMIT 1',[attemptId]);
if(attemptOwner[0]?.user_id) await createNotification(attemptOwner[0].user_id,{type:'exam_result',title:'Exam Result Updated',body:'Your exam score was updated to '+percent+'%.',entityId:examId,url:'/?view=exams&id='+examId});
res.json({ok:true,correct,correctAnswer:savedGradeRows[0].teacher_correct_answer||null,score,total,percent,graded:true});});

app.get('/api/exams/:id/result',requireAuth,async(req,res)=>{const id=Number(req.params.id),[r]=await q('SELECT a.id,a.status,a.score,a.started_at,a.submitted_at,e.title,e.ends_at,e.duration_minutes FROM exam_attempts a JOIN exams e ON e.id=a.exam_id WHERE a.exam_id=? AND a.user_id=? LIMIT 1',[id,req.session.userId]);if(!r[0])return res.status(404).json({error:'No exam submission yet'});const [tot]=await q("SELECT COALESCE(SUM(q.points),0) total,COALESCE(SUM(CASE WHEN a.is_correct=1 THEN q.points ELSE 0 END),0) score FROM exam_questions q LEFT JOIN exam_answers a ON a.question_id=q.id AND a.attempt_id=? WHERE q.exam_id=?",[r[0].id,id]);const total=Number(tot[0]?.total||0),score=Number(tot[0]?.score||0);r[0].score=score;res.json({attempt:r[0],percent:total?Math.round(score/total*100):0,total});});

app.delete('/api/admin/exams/:examId/submissions/:attemptId',requireCreator,async(req,res)=>{
  const examId=Number(req.params.examId),attemptId=Number(req.params.attemptId);
  if(!Number.isSafeInteger(examId)||!Number.isSafeInteger(attemptId))return res.status(400).json({error:'Invalid submission'});
  const [actor]=await q('SELECT is_super_admin FROM users WHERE id=? AND status=\'ACTIVE\' LIMIT 1',[req.session.userId]);
  if(Number(actor[0]?.is_super_admin)!==1)return res.status(403).json({error:'Only Super Admin can delete exam submissions'});
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const [rows]=await conn.execute('SELECT id,user_id,status FROM exam_attempts WHERE id=? AND exam_id=? LIMIT 1 FOR UPDATE',[attemptId,examId]);
    if(!rows[0]){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
    await conn.execute('DELETE FROM exam_attempts WHERE id=? AND exam_id=?',[attemptId,examId]);
    await conn.commit();
    await audit(req,'EXAM_SUBMISSION_DELETED','exam',examId,{attemptId,userId:rows[0].user_id,status:rows[0].status});
    pushGlobalEvent('data-changed',{path:'/api/admin/exams/'+examId+'/submissions/'+attemptId,method:'DELETE',examId,attemptId});
    res.json({ok:true});
  }catch(e){
    try{await conn.rollback()}catch{}
    console.error('Exam submission deletion failed:',e);
    res.status(500).json({error:'Could not delete this exam submission'});
  }finally{conn.release();}
});

// How much time an attempt has left, in ms, as the server sees it right now.
// A locked attempt reports the time frozen when it locked; a running one reports
// the live remainder of its overall clock, or of its current question.
function examAttemptRemainingMs(attempt,questions){
  const status=String(attempt?.status||'');
  const frozen=attempt?.paused_remaining_ms;
  if(status==='LOCKED')return frozen===null||frozen===undefined?null:Math.max(0,Number(frozen)||0);
  if(status!=='STARTED')return null;
  if(String(attempt.mode||'NORMAL')==='PER_QUESTION'){
    const list=questions||[];
    if(!list.length)return null;
    const index=Math.min(Math.max(0,Number(attempt.current_index)||0),list.length-1);
    const secs=questionSeconds(list[index]);
    if(!secs)return null;
    const startedMs=Number(attempt.question_started_ms)||0;
    if(!startedMs)return secs*1000;
    return Math.max(0,startedMs+secs*1000-Date.now());
  }
  const minutes=Number(attempt.duration_minutes);
  if(!Number.isFinite(minutes)||minutes<=0)return null;
  const startedMs=new Date(attempt.started_at).getTime();
  if(!Number.isFinite(startedMs))return null;
  return Math.max(0,startedMs+minutes*60000-Date.now());
}

app.get('/api/admin/exams/:id/submissions',requireCreator,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)) return res.status(400).json({error:'Invalid exam id'});
  try{await assertOwner(req,'exams',id)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}
  const [rows]=await q(`SELECT a.id,a.user_id,a.taker_name,COALESCE(a.taker_name,u.display_name) display_name,a.status,a.score,a.started_at,a.submitted_at,
    a.paused_remaining_ms,a.current_index,a.question_started_ms,e.duration_minutes,e.mode,
    COALESCE((SELECT SUM(q.points) FROM exam_questions q WHERE q.exam_id=a.exam_id),0) total,
    COALESCE((SELECT SUM(CASE WHEN ea.is_correct=1 THEN q.points ELSE 0 END) FROM exam_questions q LEFT JOIN exam_answers ea ON ea.question_id=q.id AND ea.attempt_id=a.id WHERE q.exam_id=a.exam_id),0) score,
    (SELECT COUNT(*) FROM exam_questions q LEFT JOIN exam_answers ea ON ea.question_id=q.id AND ea.attempt_id=a.id WHERE q.exam_id=a.exam_id AND ea.is_correct=1) correct_questions,
    (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id=a.exam_id) total_questions,
    (SELECT COUNT(*) FROM exam_security_events se WHERE se.attempt_id=a.id AND se.event_type IN ('SCREENSHOT_ATTEMPT','SCREENSHOT_KEY_DETECTED')) screenshot_attempts,
    (SELECT COUNT(*) FROM exam_security_events se WHERE se.attempt_id=a.id) security_event_count
    FROM exam_attempts a JOIN users u ON u.id=a.user_id JOIN exams e ON e.id=a.exam_id WHERE a.exam_id=? ORDER BY a.submitted_at DESC,a.started_at DESC`,[id]);
  const [clockQuestions]=await q('SELECT time_limit_seconds FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[id]);
  res.json({submissions:rows.map(x=>({...x,remaining_ms:examAttemptRemainingMs(x,clockQuestions),percent:Number(x.total)?Math.round(Number(x.score||0)/Number(x.total)*100):0,points_percent:Number(x.total)?Math.round(Number(x.score||0)/Number(x.total)*100):0,correct_percent:Number(x.total_questions)?Math.round(Number(x.correct_questions||0)/Number(x.total_questions)*100):0}))});
});

app.get('/api/admin/exam-draft',requireCreator,async(req,res)=>{
  const [rows]=await q('SELECT draft_json,updated_at,(updated_at < (NOW() - INTERVAL 24 HOUR)) AS expired FROM b4_exam_drafts WHERE user_id=? LIMIT 1',[req.session.userId]);
  if(!rows[0])return res.json({draft:null});
  if(Number(rows[0].expired)===1){
    await q('DELETE FROM b4_exam_drafts WHERE user_id=?',[req.session.userId]);
    return res.json({draft:null,expired:true});
  }
  try{
    await q('UPDATE b4_exam_drafts SET updated_at=CURRENT_TIMESTAMP WHERE user_id=?',[req.session.userId]);
    return res.json({draft:JSON.parse(rows[0].draft_json),updatedAt:rows[0].updated_at});
  }catch{
    await q('DELETE FROM b4_exam_drafts WHERE user_id=?',[req.session.userId]);
    return res.json({draft:null});
  }
});
app.put('/api/admin/exam-draft',requireCreator,async(req,res)=>{
  const draft=req.body?.draft;
  if(!draft||!Array.isArray(draft.questions)||!draft.questions.length)return res.status(400).json({error:'Invalid exam draft'});
  const json=JSON.stringify(draft);
  if(Buffer.byteLength(json,'utf8')>2*1024*1024)return res.status(413).json({error:'Exam draft is too large'});
  await q('INSERT INTO b4_exam_drafts(user_id,draft_json) VALUES(?,?) ON DUPLICATE KEY UPDATE draft_json=VALUES(draft_json),updated_at=CURRENT_TIMESTAMP',[req.session.userId,json]);
  res.json({ok:true});
});
app.delete('/api/admin/exam-draft',requireCreator,async(req,res)=>{
  await q('DELETE FROM b4_exam_drafts WHERE user_id=?',[req.session.userId]);
  res.json({ok:true});
});

app.post('/api/admin/exams', requireCreator, async(req,res)=>{
  const {title,description='',endsAt=null,durationMinutes=null,questions=[]}=req.body||{};
  if(!title?.trim()) return res.status(400).json({error:'Exam title is required'});
  if(!Array.isArray(questions)||!questions.length) return res.status(400).json({error:'Add at least one question'});

  const examCode=await newExamCode();
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const startMs=Date.now(),endMs=cairoEpoch(endsAt);if(endsAt&&!Number.isFinite(endMs))throw new Error('Invalid deadline');if(endMs!==null&&endMs<=startMs)throw new Error('Deadline must be after the current time');const [e]=await conn.execute('INSERT INTO exams(code,title,description,starts_at,ends_at,timer_started_ms,ends_at_ms,duration_minutes,status,created_by) VALUES(?,?,?,NULL,?,?,?,?,\'OPEN\',?)',[examCode,title.trim(),description.trim(),endsAt||null,startMs,endMs,durationMinutes?Number(durationMinutes):null,req.session.userId]);
    let inserted=0;
    for(let i=0;i<questions.length;i++){
      const qn=questions[i]; const text=String(qn.questionText||'').trim(); if(!text) continue;
      const type=['MCQ','TRUE_FALSE','SHORT','LONG'].includes(qn.questionType)?qn.questionType:'MCQ';
      const opts=type==='MCQ'?(Array.isArray(qn.options)?qn.options.map(v=>String(v||'').trim()).filter(Boolean).slice(0,8):[]):null;
      if(type==='MCQ' && (!opts || opts.length<2)) throw new Error('MCQ needs at least two options');
      const rawCorrect=String(qn.correctAnswer??'').trim().toUpperCase();const correct=type==='MCQ'?String(qn.correctAnswer||'').trim():(type==='TRUE_FALSE'?rawCorrect:null);if(type==='TRUE_FALSE'&&!['TRUE','FALSE'].includes(correct))throw new Error('True/False questions must have TRUE or FALSE as the correct answer');
      if(type==='MCQ' && !opts.includes(correct)) throw new Error('Correct answer must be one of the MCQ options');
      await conn.execute('INSERT INTO exam_questions(exam_id,question_text,question_type,options_json,correct_answer,points,sort_order) VALUES(?,?,?,?,?,?,?)',[e.insertId,text,type,opts?JSON.stringify(opts):null,correct,Math.max(.5,Number(qn.points)||1),inserted++]);
    }
    if(!inserted) throw new Error('Add at least one valid question');
    await conn.execute('DELETE FROM b4_exam_drafts WHERE user_id=?',[req.session.userId]);
    await conn.commit();await audit(req,'EXAM_CREATED','exam',e.insertId,{title:title.trim()});await notifyClassExcept(req.session.userId,{type:'exam',title:'New Exam',body:title.trim(),entityId:e.insertId,url:'/?view=exams&id='+e.insertId});pushGlobalEvent('data-changed',{path:'/api/admin/exams/'+e.insertId,method:'POST',examId:e.insertId});res.json({ok:true,id:e.insertId});
  }catch(e){await conn.rollback();res.status(400).json({error:e.message})}finally{conn.release();}
});

app.get('/api/exams/live',requireCreator,async(req,res)=>{
  try{
    const [exams]=await q(`
      SELECT e.id,e.code,e.title,e.description,e.created_by,
        DATE_FORMAT(e.created_at,'%Y-%m-%d %H:%i:%s') created_at,
        e.timer_started_ms,e.ends_at_ms,
        DATE_FORMAT(e.starts_at,'%Y-%m-%d %H:%i:%s') starts_at,
        DATE_FORMAT(e.ends_at,'%Y-%m-%d %H:%i:%s') ends_at,
        e.duration_minutes,
        (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id=e.id) question_count,
        (SELECT COUNT(*) FROM exam_attempts a WHERE a.exam_id=e.id) attempt_count,
        (SELECT COUNT(*) FROM exam_attempts a WHERE a.exam_id=e.id AND a.status IN ('SUBMITTED','REVIEWED')) submitted_count
      FROM exams e
      WHERE e.created_by=?
      ORDER BY e.created_at DESC
    `,[req.session.userId]);
    const nowMs=Date.now();
    for(const exam of exams){
      const startMs=Number(exam.timer_started_ms)||cairoEpoch(exam.created_at);
      const endMs=Number(exam.ends_at_ms)||cairoEpoch(exam.ends_at);
      exam.exam_start_ms=startMs; exam.start_ms=startMs; exam.end_ms=endMs;
      exam.status=endMs!==null&&nowMs>=endMs?'CLOSED':'OPEN';
    }
    res.setHeader('Cache-Control','private, no-store');
    res.json({exams,server_now_ms:nowMs});
  }catch(e){
    console.error('Exam center sync failed:',e);
    res.status(500).json({error:'Could not sync the Exam Center'});
  }
});

// Public: look up an exam by its share code (no account needed).
// A guest who takes an exam gets a throwaway account (no phone, no username).
// When the same browser registers or signs in, the attempts it made move to the
// real account so the person keeps the exams and grades they already have.
async function migrateTakerAttempts(fromUserId,toUserId){
  const from=Number(fromUserId||0),to=Number(toUserId||0);
  if(!from||!to||from===to)return 0;
  const [src]=await q('SELECT id,phone,username,email FROM users WHERE id=? LIMIT 1',[from]);
  if(!src[0]||src[0].phone||src[0].username)return 0;
  const [rows]=await q('SELECT id,exam_id,taker_name FROM exam_attempts WHERE user_id=?',[from]);
  let moved=0;
  for(const row of rows){
    const [clash]=await q('SELECT id FROM exam_attempts WHERE exam_id=? AND user_id=? LIMIT 1',[row.exam_id,to]);
    if(clash[0])continue;
    try{await q('UPDATE exam_attempts SET user_id=? WHERE id=?',[to,row.id]);moved++}
    catch(e){console.error('Could not move exam attempt '+row.id+' to the account:',e.message)}
  }
  const [left]=await q('SELECT COUNT(*) n FROM exam_attempts WHERE user_id=?',[from]);
  if(!Number(left[0]?.n))await q('DELETE FROM users WHERE id=?',[from]);
  return moved;
}

// Counters for the Home page. Public on purpose: the landing page shows them to guests too.
app.get('/api/public/stats',async(req,res)=>{
  try{
    const [exams]=await q('SELECT COUNT(*) AS n FROM exams');
    const [questions]=await q('SELECT COUNT(*) AS n FROM exam_questions');
    // Anonymous takers get a TAKER account per attempt, so they are not counted as users.
    const [users]=await q("SELECT COUNT(*) AS n FROM users WHERE role<>'TAKER' AND status='ACTIVE'");
    res.json({ok:true,exams:Number(exams[0]?.n)||0,questions:Number(questions[0]?.n)||0,users:Number(users[0]?.n)||0});
  }catch(e){
    console.error('Public stats failed:',e.message);
    res.status(500).json({error:'Could not load the numbers'});
  }
});

app.get('/api/public/exams/:code',async(req,res)=>{
  const code=String(req.params.code||'').trim().toUpperCase();
  const [rows]=await q(`SELECT e.id,e.code,e.title,e.description,DATE_FORMAT(e.starts_at,'%Y-%m-%d %H:%i:%s') starts_at,DATE_FORMAT(e.ends_at,'%Y-%m-%d %H:%i:%s') ends_at,e.timer_started_ms,e.ends_at_ms,e.duration_minutes,e.mode,
    (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id=e.id) question_count
    FROM exams e WHERE e.code=? LIMIT 1`,[code]);
  if(!rows[0])return res.status(404).json({error:'No exam matches that code'});
  const exam=rows[0];
  const endMs=Number(exam.ends_at_ms)||cairoEpoch(exam.ends_at);
  const startMs=cairoEpoch(exam.starts_at);
  const now=Date.now();
  const payload={...exam,status:endMs!==null&&now>=endMs?'CLOSED':(startMs!==null&&now<startMs?'SCHEDULED':'OPEN')};
  // Someone who already sat this exam gets their grade back with the exam, so the
  // link shows the result instead of asking for their name a second time.
  let attempt=null;
  const viewerIds=[];
  for(const id of [Number(req.session?.userId||0),Number(req.session?.takerUserId||0)])if(id&&!viewerIds.includes(id))viewerIds.push(id);
  if(viewerIds.length){
    try{
      const [rows2]=await q(`SELECT a.id,a.status,a.started_at,a.submitted_at,a.taker_name,a.paused_remaining_ms,a.current_index,a.question_started_ms,
        (SELECT COALESCE(SUM(qq.points),0) FROM exam_questions qq WHERE qq.exam_id=a.exam_id) total,
        (SELECT COALESCE(SUM(qq.points),0) FROM exam_answers ans JOIN exam_questions qq ON qq.id=ans.question_id WHERE ans.attempt_id=a.id AND ans.is_correct=1) earned,
        (SELECT COUNT(*) FROM exam_answers ans JOIN exam_questions qq ON qq.id=ans.question_id WHERE ans.attempt_id=a.id AND qq.question_type IN ('SHORT','LONG') AND ans.is_correct IS NULL) waiting
        FROM exam_attempts a WHERE a.exam_id=? AND a.user_id IN (${viewerIds.map(()=>'?').join(',')})
        ORDER BY a.submitted_at IS NULL, a.submitted_at DESC, a.id DESC LIMIT 1`,[exam.id,...viewerIds]);
      if(rows2[0]){
        const total=Number(rows2[0].total||0),earned=Number(rows2[0].earned||0);
        // A locked attempt carries the time it froze at, so the page can tell the
        // student exactly how much they still have when the examiner reopens it.
        const clockQuestions=String(exam.mode||'NORMAL')==='PER_QUESTION'?((await q('SELECT time_limit_seconds FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[exam.id]))[0]):[];
        attempt={id:rows2[0].id,status:rows2[0].status,taker_name:rows2[0].taker_name,started_at:rows2[0].started_at,submitted_at:rows2[0].submitted_at,earned,total,percent:total?Math.round(earned/total*100):0,waiting:Number(rows2[0].waiting||0),remaining_ms:examAttemptRemainingMs({status:rows2[0].status,mode:exam.mode,duration_minutes:exam.duration_minutes,started_at:rows2[0].started_at,paused_remaining_ms:rows2[0].paused_remaining_ms,current_index:rows2[0].current_index,question_started_ms:rows2[0].question_started_ms},clockQuestions)};
      }
    }catch(e){console.error('Could not read the viewer attempt:',e.message)}
  }
  res.json({exam:payload,attempt});
});

// The site mark, taken from the same assets/icon.svg the app uses as its icon,
// so the code carries the real logo rather than a copy of it.
// One solid purple for the whole code: the field reads as one colour, and the
// contrast under it is what keeps it scannable.
const INK='#6d28d9';

const examQrLogo=(()=>{
  try{
    const raw=fs.readFileSync(path.join(__dirname,'../../assets/icon.svg'),'utf8');
    return raw.replace(/^[\s\S]*?<svg[^>]*>/,'').replace(/<\/svg>[\s\S]*$/,'');
  }catch(e){console.error('Could not read the exam QR logo:',e.message);return ''}
})();

// Draws an exam QR: the modules are purple glass on a panel of their own, and
// the site mark is carved into the middle of the field instead of sitting on top
// of it. Built from the qrcode package's matrix rather than its rendered SVG so
// the quiet zone stays exact and the mark can cut modules out of the code.
// Level H (30% recoverable) is what leaves room for the mark.
function examQrArt(link){
  const qr=QRCode.create(link,{errorCorrectionLevel:'H'});
  const N=qr.modules.size;
  const Q=4;                      // quiet zone around the symbol, in modules
  const PAD=2.4;                  // dark panel around the light code card
  const CARD=N+2*Q;
  const W=CARD+2*PAD;
  const R=N*0.16;                 // clear circle around the mark, in modules
  const H=R*1.55;                 // mark height, comfortably inside that circle
  const MW=H*630/850;             // the icon art is 630 wide by 850 tall
  const cx=PAD+Q+N/2, cy=PAD+Q+N/2;   // centre of the symbol, in the panel's units
  const ix=cx-MW/2, iy=cy-H/2, sc=H/850;
  const n=v=>Math.round(v*1000)/1000;
  // Nothing is drawn inside the circle: it is the mark's reserved place, so the
  // mark never covers a module and the cut-out edge is a clean circle.
  const inMark=(r,c)=>{
    const dx=(c+Q+PAD+0.5)-cx, dy=(r+Q+PAD+0.5)-cy;
    return Math.sqrt(dx*dx+dy*dy)<R+0.5;
  };
  const dark=(r,c)=>!!qr.modules.get(r,c);
  // The field is drawn as one liquid shape: a round dot in every dark cell plus
  // a round-capped bar between touching neighbours, so a run fuses into a single
  // blob with soft joins instead of reading as separate squares.
  const X=c=>c+Q+PAD+0.5, Y=r=>r+Q+PAD+0.5;
  const finderAt=(r,c)=>[[0,0],[0,N-7],[N-7,0]].some(([fr,fc])=>r>=fr&&r<fr+7&&c>=fc&&c<fc+7);
  const dots=[], links=[];
  for(let r=0;r<N;r++){
    for(let c=0;c<N;c++){
      if(!dark(r,c)||inMark(r,c)||finderAt(r,c))continue;
      dots.push('<rect x="'+(X(c)-0.5)+'" y="'+(Y(r)-0.5)+'" width="1" height="1" rx="0.34"/>');
    }
  }
  // The three finders: a thick rounded-square ring with a solid round dot in the
  // middle, the way the reference draws them.
  const finders=[[0,0],[0,N-7],[N-7,0]].map(([fr,fc])=>{
    const x=fc+Q+PAD, y=fr+Q+PAD;
    return '<rect x="'+(x+0.5)+'" y="'+(y+0.5)+'" width="6" height="6" rx="0.15" fill="none" stroke="'+INK+'" stroke-width="1"/>'
      +'<circle cx="'+(x+3.5)+'" cy="'+(y+3.5)+'" r="1.5" fill="'+INK+'"/>';
  }).join('');
  const n5=v=>Math.round(v*100000)/100000;
  const iconT='translate('+n(ix)+','+n(iy)+') scale('+n5(sc)+') translate(-197,-89)';
  const iconWrap=s=>'<g transform="'+iconT+'">'+s+'</g>';
  const mark=examQrLogo.replace(/url\(#ig\)/g,'url(#markInk)')
    .replace(/#f9efd9/g,'#f7f1ff').replace(/#e6d3ab/g,'#efe6fb').replace(/#cbb489/g,'#d9c9f5');
  const grow=n(0.42/sc), carveDy=n(-0.6/sc), carveBlur=n(0.45/sc);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+n(W)+' '+n(W)+'" width="1024" height="1024" shape-rendering="geometricPrecision">'
  +'<defs>'
  +'<linearGradient id="panel" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="#2a1e47"/><stop offset="0.5" stop-color="#181126"/><stop offset="1" stop-color="#0e0a16"/></linearGradient>'
  +'<radialGradient id="panelGlow" cx="0.18" cy="0" r="0.85"><stop offset="0" stop-color="#a855f7" stop-opacity="0.34"/><stop offset="1" stop-color="#a855f7" stop-opacity="0"/></radialGradient>'
  +'<linearGradient id="ink" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f0f86"/><stop offset="0.42" stop-color="#6d28d9"/><stop offset="0.72" stop-color="#7c3aed"/><stop offset="1" stop-color="#5b21b6"/></linearGradient>'
  +'<linearGradient id="sheen" x1="0" y1="0" x2="0.85" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.28"/><stop offset="0.34" stop-color="#ffffff" stop-opacity="0.06"/><stop offset="0.62" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.05"/></linearGradient>'
  +'<linearGradient id="cardGlass" x1="0.1" y1="0" x2="0.75" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.45" stop-color="#f7f2ff"/><stop offset="1" stop-color="#ece2ff"/></linearGradient>'
  +'<linearGradient id="markInk" x1="0" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#4c1d95"/></linearGradient>'
  +'<filter id="carve" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="'+carveDy+'" stdDeviation="'+carveBlur+'" flood-color="#2b0b52" flood-opacity="0.55"/></filter>'
  +'<clipPath id="cardClip"><rect x="'+n(PAD)+'" y="'+n(PAD)+'" width="'+n(CARD)+'" height="'+n(CARD)+'" rx="'+n(CARD*0.12)+'"/></clipPath>'
  +'</defs>'
  +'<rect x="0" y="0" width="'+n(W)+'" height="'+n(W)+'" rx="'+n(W*0.085)+'" fill="url(#panel)"/>'
  +'<rect x="0" y="0" width="'+n(W)+'" height="'+n(W)+'" rx="'+n(W*0.085)+'" fill="url(#panelGlow)"/>'
  +'<rect x="'+n(PAD)+'" y="'+n(PAD)+'" width="'+n(CARD)+'" height="'+n(CARD)+'" rx="'+n(CARD*0.12)+'" fill="url(#cardGlass)"/>'
  +'<g fill="'+INK+'"><path d="'+links.join('')+'" fill="none" stroke="'+INK+'" stroke-width="1" stroke-linecap="butt"/>'+dots.join('')+'</g>'
  +finders
  +'<circle cx="'+n(cx)+'" cy="'+n(cy)+'" r="'+n(R)+'" fill="none" stroke="#4c1d95" stroke-opacity="0.10" stroke-width="0.16"/>'
  +'<g filter="url(#carve)">'+iconWrap(mark)+'</g>'
  +'<rect x="'+n(PAD)+'" y="'+n(PAD)+'" width="'+n(CARD)+'" height="'+n(CARD)+'" rx="'+n(CARD*0.12)+'" fill="url(#sheen)" clip-path="url(#cardClip)"/>'
  +'<rect x="'+n(PAD+0.18)+'" y="'+n(PAD+0.18)+'" width="'+n(CARD-0.36)+'" height="'+n(CARD-0.36)+'" rx="'+n(CARD*0.11)+'" fill="none" stroke="#ffffff" stroke-opacity="0.75" stroke-width="0.3"/>'
  +'<rect x="0.5" y="0.5" width="'+n(W-1)+'" height="'+n(W-1)+'" rx="'+n(W*0.08)+'" fill="none" stroke="#ffffff" stroke-opacity="0.12" stroke-width="0.16"/>'
  +'</svg>';
}

// Link cards. WhatsApp, Telegram, iMessage and the rest build their preview by
// fetching the page and reading Open Graph tags out of the HTML, and none of
// them will take an SVG. So the same code is drawn again as a PNG at a fixed
// size, with the site mark in the middle exactly where the app puts it.
const shareIcon=(()=>{
  try{
    const png=PNG.sync.read(fs.readFileSync(path.join(__dirname,'../../assets/icon-1024.png')));
    // The mark does not fill its square, so its real content box is measured
    // once and used to draw it at the proportions the sheet's SVG gives it.
    let x0=png.width,x1=-1,y0=png.height,y1=-1;
    for(let y=0;y<png.height;y++)for(let x=0;x<png.width;x++){
      if(png.data[(y*png.width+x)*4+3]>8){
        if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      }
    }
    if(x1<0)return null;
    return {png,x0,y0,w:x1-x0+1,h:y1-y0+1};
  }catch(e){console.error('Could not read the share icon:',e.message);return null}
})();

function examSharePng(link,size=1189){
  const qr=QRCode.create(link,{errorCorrectionLevel:'H'});
  const N=qr.modules.size;
  // The same geometry the sheet's SVG uses, so the picture in a chat is the same
  // drawing as the code in the app: Q quiet modules, then PAD of card.
  const Q=4,PAD=2.4,SPAN=N+2*Q+2*PAD;
  const cell=size/SPAN,W=size;
  const png=new PNG({width:W,height:W});
  const d=png.data;
  const ink=[109,40,217],ground=[252,250,255],rim=[76,29,149];
  for(let i=0;i<W*W;i++){d[i*4]=ground[0];d[i*4+1]=ground[1];d[i*4+2]=ground[2];d[i*4+3]=255}
  const SS=4,step=1/SS;
  // Ink coverage for one shape, sampled four times each way, so rounded edges
  // and the ring come out smooth instead of stepped.
  const paint=(x0,y0,x1,y1,cover,rgb)=>{
    const col=rgb||ink;
    const X0=Math.max(0,Math.floor(x0)),Y0=Math.max(0,Math.floor(y0));
    const X1=Math.min(W,Math.ceil(x1)),Y1=Math.min(W,Math.ceil(y1));
    for(let y=Y0;y<Y1;y++){
      for(let x=X0;x<X1;x++){
        let hit=0;
        for(let sy=0;sy<SS;sy++)for(let sx=0;sx<SS;sx++)if(cover(x+(sx+0.5)*step,y+(sy+0.5)*step))hit++;
        if(!hit)continue;
        const a=hit/(SS*SS),p=(y*W+x)*4;
        for(let k=0;k<3;k++)d[p+k]=Math.round(d[p+k]*(1-a)+col[k]*a);
        d[p+3]=255;
      }
    }
  };
  const inRound=(px,py,x,y,w,h,r)=>{
    const rr=Math.min(r,Math.min(w,h)/2);
    const nx=Math.min(Math.max(px,x+rr),x+w-rr),ny=Math.min(Math.max(py,y+rr),y+h-rr);
    const dx=px-nx,dy=py-ny;
    return dx*dx+dy*dy<=rr*rr;
  };
  const m=v=>v*cell;
  const cx=PAD+Q+N/2;            // centre of the symbol, in modules
  const R=N*0.16;                // clear circle around the mark, in modules
  const inFinder=(r,c)=>(r<7&&c<7)||(r<7&&c>=N-7)||(r>=N-7&&c<7);
  // Nothing is drawn inside the mark's circle, exactly as the SVG leaves it
  // empty: that keeps the cut edge clean instead of clipping modules in half.
  const inMark=(r,c)=>{
    const dx=(c+Q+PAD+0.5)-cx,dy=(r+Q+PAD+0.5)-cx;
    return Math.sqrt(dx*dx+dy*dy)<R+0.5;
  };
  // Data modules: rounded cells the full module wide, so neighbours touch and
  // fuse into one continuous blob with rounded joins, the same as the SVG.
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){
    if(!qr.modules.get(r,c)||inFinder(r,c)||inMark(r,c))continue;
    const x=m(PAD+Q+c),y=m(PAD+Q+r);
    paint(x,y,x+cell,y+cell,(px,py)=>inRound(px,py,x,y,cell,cell,0.34*cell));
  }
  // Finder patterns: a thick ring with a solid dot in the middle, not three
  // nested squares. Same radii the SVG strokes.
  for(const [r0,c0] of [[0,0],[0,N-7],[N-7,0]]){
    const x=m(PAD+Q+c0),y=m(PAD+Q+r0);
    paint(x,y,x+7*cell,y+7*cell,(px,py)=>
      inRound(px,py,x,y,7*cell,7*cell,0.65*cell)&&!inRound(px,py,x+cell,y+cell,5*cell,5*cell,0));
    const dcx=x+3.5*cell,dcy=y+3.5*cell,dr=1.5*cell;
    paint(dcx-dr,dcy-dr,dcx+dr,dcy+dr,(px,py)=>{const dx=px-dcx,dy=py-dcy;return dx*dx+dy*dy<=dr*dr});
  }
  // The faint rim the sheet draws around the mark's clear zone.
  const ccx=m(cx),ccy=ccx,RR=R*cell;
  paint(ccx-RR-2,ccy-RR-2,ccx+RR+2,ccy+RR+2,(px,py)=>{
    const dx=px-ccx,dy=py-ccy,dist=Math.sqrt(dx*dx+dy*dy);
    return Math.abs(dist-RR)<=0.08*cell;
  },rim.map((v,i)=>Math.round(ground[i]*(1-0.10)+v*0.10)));
  // The mark itself, cropped to its content and drawn at the proportions the
  // SVG gives it, so the picture in the chat carries the same logo.
  if(shareIcon){
    const H=R*1.55*cell,Wm=H*(shareIcon.w/shareIcon.h);
    const boxW=Math.round(Wm),boxH=Math.round(H);
    const x0=Math.round(ccx-boxW/2),y0=Math.round(ccy-boxH/2);
    for(let y=0;y<boxH;y++)for(let x=0;x<boxW;x++){
      const sx=shareIcon.x0+Math.min(shareIcon.w-1,Math.floor(x*shareIcon.w/boxW));
      const sy=shareIcon.y0+Math.min(shareIcon.h-1,Math.floor(y*shareIcon.h/boxH));
      const sp=(sy*shareIcon.png.width+sx)*4;
      const a=shareIcon.png.data[sp+3]/255;
      if(!a)continue;
      const X=x0+x,Y=y0+y;
      if(X<0||Y<0||X>=W||Y>=W)continue;
      const p=(Y*W+X)*4;
      for(let k=0;k<3;k++)d[p+k]=Math.round(d[p+k]*(1-a)+shareIcon.png.data[sp+k]*a);
    }
  }
  return {buffer:PNG.sync.write(png),width:W};
}

// The share image for one exam's link, kept for a few minutes so a chat app
// fetching it does not make the server redraw it every time.
const sharePngCache=new Map();
function sharePngFor(link){
  const hit=sharePngCache.get(link);
  if(hit&&Date.now()-hit.at<600000)return hit;
  const drawn=examSharePng(link);
  sharePngCache.set(link,{...drawn,at:Date.now()});
  if(sharePngCache.size>40)sharePngCache.delete(sharePngCache.keys().next().value);
  return sharePngCache.get(link);
}

app.get('/api/public/exams/:code/qr.png',async(req,res)=>{
  const code=String(req.params.code||'').trim().toUpperCase();
  try{
    const [rows]=await q('SELECT code FROM exams WHERE code=? LIMIT 1',[code]);
    if(!rows[0])return res.status(404).json({error:'No exam matches that code'});
    const base=(process.env.PUBLIC_BASE_URL||`${req.protocol}://${req.get('host')}`).replace(/\/+$/,'');
    const drawn=sharePngFor(`${base}/e/${encodeURIComponent(code)}`);
    res.set('Content-Type','image/png');
    res.set('Content-Length',String(drawn.buffer.length));
    res.set('Cache-Control','public, max-age=600');
    res.send(drawn.buffer);
  }catch(e){console.error('Could not build the share image:',e.message);res.status(500).json({error:'Could not build the share image'})}
});

// QR for an exam's share link. The examiner shows it and a student scans it
// straight into the exam, so it encodes the same /e/<code> address the Copy
// link button copies. Built with the qrcode package that is already a
// dependency; the code has to exist, so this is not a general QR printer.
// Level H (30% recoverable) so the mark in the middle cannot stop a scan.
app.get('/api/public/exams/:code/qr.svg',async(req,res)=>{
  const code=String(req.params.code||'').trim().toUpperCase();
  try{
    const [rows]=await q('SELECT code FROM exams WHERE code=? LIMIT 1',[code]);
    if(!rows[0])return res.status(404).json({error:'No exam matches that code'});
    const base=(process.env.PUBLIC_BASE_URL||`${req.protocol}://${req.get('host')}`).replace(/\/+$/,'');
    const link=`${base}/e/${encodeURIComponent(code)}`;
    let svg;
    try{svg=examQrArt(link)}
    catch(err){
      // Never leave the examiner without a code: fall back to a plain one.
      console.error('Could not draw the exam QR artwork:',err.message);
      svg=await QRCode.toString(link,{type:'svg',margin:4,errorCorrectionLevel:'H',color:{dark:'#4c1d95ff',light:'#ffffffff'}});
    }
    res.set('Content-Type','image/svg+xml; charset=utf-8');
    res.set('Cache-Control','public, max-age=600');
    res.send(svg);
  }catch(e){console.error('Could not build the exam QR:',e.message);res.status(500).json({error:'Could not build the QR code'})}
});

// Everything the signed-in person has sat, with the grade for each one.
app.get('/api/my/exams',requireAuth,async(req,res)=>{
  const ids=[Number(req.session.userId)];
  const takerId=Number(req.session.takerUserId||0);
  if(takerId&&!ids.includes(takerId))ids.push(takerId);
  const [rows]=await q(`SELECT a.id,a.exam_id,a.taker_name,a.status,a.score,a.started_at,a.submitted_at,
    e.title,e.code,e.ends_at,
    (SELECT COALESCE(SUM(qq.points),0) FROM exam_questions qq WHERE qq.exam_id=e.id) total,
    (SELECT COALESCE(SUM(qq.points),0) FROM exam_answers ans JOIN exam_questions qq ON qq.id=ans.question_id WHERE ans.attempt_id=a.id AND ans.is_correct=1) earned,
    (SELECT COUNT(*) FROM exam_answers ans JOIN exam_questions qq ON qq.id=ans.question_id WHERE ans.attempt_id=a.id AND qq.question_type IN ('SHORT','LONG') AND ans.is_correct IS NULL) waiting
    FROM exam_attempts a JOIN exams e ON e.id=a.exam_id
    WHERE a.user_id IN (${ids.map(()=>'?').join(',')})
    ORDER BY a.started_at DESC LIMIT 100`,[...ids]);
  res.json({attempts:rows.map(r=>{const total=Number(r.total||0),earned=Number(r.earned||0);return {...r,total,earned,percent:total?Math.round(earned/total*100):0,waiting:Number(r.waiting||0)}})});
});

app.get('/api/exams/:id', requireAuth, async(req,res)=>{
  const id=Number(req.params.id); if(!Number.isSafeInteger(id)) return res.status(400).json({error:'Invalid exam'});
   const [ex]=await q("SELECT e.*,DATE_FORMAT(e.starts_at,'%Y-%m-%d %H:%i:%s') starts_at,DATE_FORMAT(e.ends_at,'%Y-%m-%d %H:%i:%s') ends_at FROM exams e WHERE e.id=? LIMIT 1",[id]);
  if(!ex[0]) return res.status(404).json({error:'Exam not found'});
  const [attempt]=await q('SELECT id,status,started_at,submitted_at,score FROM exam_attempts WHERE exam_id=? AND user_id=? LIMIT 1',[id,req.session.userId]);
  res.json({exam:ex[0],attempt:attempt[0]||null});
});

app.post('/api/exams/:id/start', async(req,res)=>{
  const id=Number(req.params.id),deviceSession=String(req.sessionID||'');
  let takerName=String(req.body?.name||'').trim().replace(/\s+/g,' ').slice(0,120);
  if(!Number.isSafeInteger(id)||!deviceSession)return res.status(400).json({error:'Invalid exam or device session'});
  // A signed-in account keeps its own identity: the attempt belongs to that
  // account, the name comes from the profile, and it shows up under My results.
  let account=null;
  if(req.session.userId){
    try{
      const [me]=await q('SELECT id,display_name,phone,username FROM users WHERE id=? LIMIT 1',[req.session.userId]);
      if(me[0]&&(me[0].phone||me[0].username))account=me[0];
    }catch(e){console.error('Could not read the signed-in account:',e.message)}
  }
  if(account)takerName=String(account.display_name||'').trim().replace(/\s+/g,' ').slice(0,120);
  if(takerName.length<2)return res.status(400).json({error:'Type your name before starting'});
  const now=new Date();
  const conn=await pool.getConnection();
  let exam=null,attempt=null;
  try{
    await conn.beginTransaction();
    const [ex]=await conn.execute('SELECT * FROM exams WHERE id=? LIMIT 1',[id]);
    exam=ex[0];
    if(!exam){await conn.rollback();return res.status(404).json({error:'Exam not found'});}
    const startMs=cairoEpoch(exam.starts_at),endMs=cairoEpoch(exam.ends_at);
    if(startMs!==null&&now.getTime()<startMs){await conn.rollback();return res.status(403).json({error:'This exam is not open yet.',examClosed:true});}
    if(endMs!==null&&now.getTime()>=endMs){await conn.rollback();return res.status(403).json({error:'This exam is closed. You cannot start or submit it now.',examClosed:true});}
    const [existing]=await conn.execute('SELECT * FROM exam_attempts WHERE exam_id=? AND taker_name=? LIMIT 1 FOR UPDATE',[id,takerName]);
    if(existing[0]){
      attempt=existing[0];
      if(account&&Number(attempt.user_id)!==Number(account.id)){
        await conn.rollback();
        return res.status(409).json({error:'An attempt under the name "'+takerName+'" already exists on this exam from another account or device. Ask the examiner to reset it.',nameInUse:true});
      }
      const [deviceRows]=await conn.execute('SELECT session_id FROM exam_attempt_devices WHERE attempt_id=? LIMIT 1 FOR UPDATE',[attempt.id]);
      if(deviceRows[0]&&deviceRows[0].session_id!==deviceSession){
        await conn.rollback();
        return res.status(409).json({error:'This exam is already open on another device for that name. Continue on the device where it was started.',examInUse:true});
      }
      if(!deviceRows[0])await conn.execute('INSERT INTO exam_attempt_devices(attempt_id,session_id) VALUES(?,?)',[attempt.id,deviceSession]);
      if(attempt.status==='LOCKED'){
        await conn.commit();
        return res.status(423).json({error:'Exam Locked. Recorded reason: '+String(attempt.lock_reason||'Security rule triggered')+'. The exam owner must unlock this attempt before you can continue.',examLocked:true,lockReason:attempt.lock_reason||null});
      }
      if(attempt.status!=='STARTED'){
        await conn.commit();
        return res.status(403).json({error:'That name has already submitted this exam',alreadySubmitted:true});
      }
      if(!account){
        req.session.userId=attempt.user_id; req.session.role='TAKER'; req.session.sessionVersion=1;
        req.session.takerUserId=attempt.user_id;
      }
    }else if(account){
      // A signed-in person takes the exam on their own account, so the attempt
      // stays with them and appears in My results after they submit.
      const [created]=await conn.execute("INSERT INTO exam_attempts(exam_id,user_id,taker_name,status) VALUES(?,?,?,'STARTED')",[id,account.id,takerName]);
      const [createdRows]=await conn.execute('SELECT * FROM exam_attempts WHERE id=? LIMIT 1',[created.insertId]);
      attempt=createdRows[0];
      await conn.execute('INSERT INTO exam_attempt_devices(attempt_id,session_id) VALUES(?,?)',[attempt.id,deviceSession]);
    }else{
      const [taker]=await conn.execute("INSERT INTO users(email,display_name,password_hash,role,status) VALUES(NULL,?,?,'TAKER','ACTIVE')",[takerName+' · '+exam.code,crypto.randomBytes(32).toString('hex')]);
      const [created]=await conn.execute("INSERT INTO exam_attempts(exam_id,user_id,taker_name,status) VALUES(?,?,?,'STARTED')",[id,taker.insertId,takerName]);
      const [createdRows]=await conn.execute('SELECT * FROM exam_attempts WHERE id=? LIMIT 1',[created.insertId]);
      attempt=createdRows[0];
      await conn.execute('INSERT INTO exam_attempt_devices(attempt_id,session_id) VALUES(?,?)',[attempt.id,deviceSession]);
      req.session.userId=taker.insertId; req.session.role='TAKER'; req.session.sessionVersion=1;
      // Remember the throwaway account so the attempts move to the real account
      // if this same browser signs up or logs in later.
      req.session.takerUserId=taker.insertId;
    }
    await conn.commit();
  }catch(e){
    try{await conn.rollback()}catch{}
    if(e?.code==='ER_DUP_ENTRY'||e?.code==='ER_LOCK_DEADLOCK')return res.status(409).json({error:'This exam is already being opened for that name. Reload and try again.',examInUse:true});
    console.error('Exam start/device binding failed:',e);
    return res.status(500).json({error:'Could not start this exam'});
  }finally{conn.release();}
  return sendExamStart(res,exam,attempt);
});
;

async function gradeAndMaybeFinalizeExamAttempt(attemptId,forceSubmit=false){
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const [attemptRows]=await conn.execute(`SELECT a.id,a.exam_id,a.user_id,a.status,a.started_at,a.submitted_at,e.ends_at,e.duration_minutes,e.title
      FROM exam_attempts a JOIN exams e ON e.id=a.exam_id WHERE a.id=? FOR UPDATE`,[attemptId]);
    const attempt=attemptRows[0];
    if(!attempt){await conn.rollback();return null;}
    if(attempt.status!=='STARTED'){await conn.commit();return {status:attempt.status,alreadyFinal:true};}
    const started=new Date(attempt.started_at).getTime();
    const deadlines=[attempt.ends_at?cairoEpoch(attempt.ends_at):Infinity,attempt.duration_minutes?started+Number(attempt.duration_minutes)*60000:Infinity];
    const deadline=Math.min(...deadlines);
    const expired=forceSubmit||Date.now()>=deadline;
    const [questions]=await conn.execute('SELECT id,question_type,correct_answer,points FROM exam_questions WHERE exam_id=?',[attempt.exam_id]);
    const [answers]=await conn.execute('SELECT question_id,answer_text,image_size_bytes,is_correct,points_awarded FROM exam_answers WHERE attempt_id=?',[attempt.id]);
    const byQuestion=new Map(answers.map(x=>[Number(x.question_id),x]));
    let score=0,total=0;
    for(const question of questions){
      const saved=byQuestion.get(Number(question.id));
      const answer=String(saved?.answer_text??'').trim();
      if(['MCQ','TRUE_FALSE'].includes(question.question_type)){
        const correct=!!answer&&answer.toLowerCase()===String(question.correct_answer??'').trim().toLowerCase();
        const points=correct?Number(question.points||0):0;
        total+=Number(question.points||0);score+=points;
        await conn.execute(`INSERT INTO exam_answers(attempt_id,question_id,answer_text,is_correct,points_awarded)
          VALUES(?,?,?, ?,?) ON DUPLICATE KEY UPDATE is_correct=VALUES(is_correct),points_awarded=VALUES(points_awarded)`,
          [attempt.id,question.id,answer,correct?1:0,points]);
      }else if(saved&&saved.is_correct!==null){
        total+=Number(question.points||0);score+=saved.is_correct===1||saved.is_correct===true?Number(question.points||0):0;
      }else if(expired&&!saved){
        await conn.execute('INSERT IGNORE INTO exam_answers(attempt_id,question_id,answer_text,is_correct,points_awarded) VALUES(?,?,NULL,NULL,0)',[attempt.id,question.id]);
      }
    }
    if(expired){
      await conn.execute("UPDATE exam_attempts SET status='SUBMITTED',score=?,submitted_at=COALESCE(submitted_at,NOW()) WHERE id=? AND status IN ('STARTED','LOCKED')",[score,attempt.id]);
    }else{
      await conn.execute('UPDATE exam_attempts SET score=? WHERE id=?',[score,attempt.id]);
    }
    await conn.commit();
    if(expired){
      try{await audit({session:{userId:attempt.user_id}},'EXAM_AUTO_SUBMITTED','exam',attempt.exam_id,{attemptId:attempt.id,score,total})}catch{}
      try{
        const [owners]=await q("SELECT created_by FROM exams WHERE id=? LIMIT 1",[attempt.exam_id]);
        await notifyUsers(owners.map(x=>x.created_by).filter(Boolean),{type:'exam_submission',title:'Exam Auto-Submitted',body:(attempt.taker_name||'A taker')+' time expired for '+attempt.title,entityId:attempt.exam_id,url:'/?view=exams&id='+attempt.exam_id});
      }catch{}
      pushGlobalEvent('data-changed',{path:'/api/exams/'+attempt.exam_id+'/auto-submit',method:'POST',examId:attempt.exam_id,attemptId:attempt.id,userId:attempt.user_id});
      pushUserEvent(attempt.user_id,'exam-auto-submitted',{examId:attempt.exam_id,attemptId:attempt.id});
    }else{
      pushGlobalEvent('data-changed',{path:'/api/exams/'+attempt.exam_id+'/autosave-grade',method:'PUT',examId:attempt.exam_id,attemptId:attempt.id,userId:attempt.user_id});
    }
    return {status:expired?'SUBMITTED':attempt.status,score,total,auto:expired};
  }catch(e){try{await conn.rollback()}catch{};throw e}
  finally{conn.release()}
}

let examDeadlineSweepBusy=false;
setInterval(async()=>{
  if(examDeadlineSweepBusy)return;
  examDeadlineSweepBusy=true;
  try{
    const [expired]=await q(`SELECT a.id FROM exam_attempts a JOIN exams e ON e.id=a.exam_id
      WHERE a.status='STARTED' AND (
        (e.duration_minutes IS NOT NULL AND a.started_at + INTERVAL e.duration_minutes MINUTE <= NOW())
        OR (e.ends_at IS NOT NULL AND e.ends_at <= NOW())
      ) ORDER BY a.id LIMIT 100`);
    for(const row of expired)try{await gradeAndMaybeFinalizeExamAttempt(row.id,false)}catch(e){console.error('Exam auto-submit failed for attempt '+row.id,e)}
  }catch(e){console.error('Exam deadline sweep failed:',e)}
  finally{examDeadlineSweepBusy=false}
},10000);

let examDraftCleanupBusy=false;
setInterval(async()=>{
  if(examDraftCleanupBusy)return;
  examDraftCleanupBusy=true;
  try{await q('DELETE FROM b4_exam_drafts WHERE updated_at < (NOW() - INTERVAL 24 HOUR)')}
  catch(e){console.error('Exam draft cleanup failed:',e)}
  finally{examDraftCleanupBusy=false}
},10*60*1000);

// --- Per-question timing ---------------------------------------------------
// The server owns the clock: every question has its own window, the taker can
// never go back, and a closed tab keeps losing time because the state is
// recomputed from the attempt start on every request.
async function examModeOf(examId){
  try{
    const [rows]=await q('SELECT mode FROM exams WHERE id=? LIMIT 1',[examId]);
    return rows[0]?.mode==='PER_QUESTION'?'PER_QUESTION':'NORMAL';
  }catch(e){return 'NORMAL'}
}
function questionSeconds(question){
  const n=Number(question?.time_limit_seconds||0);
  return Number.isFinite(n)&&n>0?Math.round(n):0;
}
async function perQuestionState(attempt,questions){
  const list=questions||[];
  const total=list.length;
  if(!total)return {index:0,deadlineMs:null,finished:true,total:0};
  let index=Math.max(0,Math.min(total-1,Number(attempt.current_index)||0));
  let startedMs=Number(attempt.question_started_ms)||0;
  const now=Date.now();
  if(!startedMs)startedMs=now;
  // Catch up: whole question windows may have passed while nobody was looking.
  let guard=0;
  while(guard++<total+2){
    const secs=questionSeconds(list[index]);
    const endMs=startedMs+secs*1000;
    if(secs>0&&now>=endMs&&index<total-1){startedMs=endMs;index+=1;continue}
    break;
  }
  const secs=questionSeconds(list[index]);
  const deadlineMs=secs>0?startedMs+secs*1000:null;
  const finished=index>=total-1&&secs>0&&now>=(deadlineMs||0);
  if(Number(attempt.current_index)!==index||Number(attempt.question_started_ms)!==startedMs){
    await q('UPDATE exam_attempts SET current_index=?,question_started_ms=? WHERE id=?',[index,startedMs,attempt.id]);
    attempt.current_index=index;
    attempt.question_started_ms=startedMs;
  }
  return {index,deadlineMs,finished,total};
}
async function sendExamStart(res,exam,attempt){
  const [questions]=await q('SELECT id,question_text,question_type,options_json,points,sort_order,time_limit_seconds FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[exam.id]);
  const mode=await examModeOf(exam.id);
  const start=new Date(attempt.started_at).getTime();
  const durationDeadline=mode==='PER_QUESTION'?null:(exam.duration_minutes?start+Number(exam.duration_minutes)*60000:null);
  const endDeadline=cairoEpoch(exam.ends_at);
  const deadlines=[durationDeadline,endDeadline].filter(Boolean);
  const deadline=deadlines.length?new Date(Math.min(...deadlines)).toISOString():null;
  const [savedRows]=await q('SELECT question_id,answer_text,image_size_bytes FROM exam_answers WHERE attempt_id=?',[attempt.id]);
  const savedAnswers=Object.fromEntries(savedRows.map(x=>[String(x.question_id),String(x.answer_text??'')]));
  const savedImageIds=savedRows.filter(x=>Number(x.image_size_bytes)>0).map(x=>String(x.question_id));
  let perQuestion=null;
  if(mode==='PER_QUESTION'){
    const state=await perQuestionState(attempt,questions);
    perQuestion={index:state.index,total:questions.length,questionDeadlineMs:state.deadlineMs,finished:!!state.finished};
  }
  res.json({exam:{...exam,duration_minutes:mode==='PER_QUESTION'?null:exam.duration_minutes,mode},attempt:{id:attempt.id,started_at:attempt.started_at,deadline},answers:savedAnswers,imageQuestionIds:savedImageIds,perQuestion,questions:questions.map(q=>({...q,options_json:typeof q.options_json==='string'?(JSON.parse(q.options_json||'[]')):(q.options_json||[])}))});
}

// Move a per-question attempt to the next question (Skip, Next, or the timer running out).
app.post('/api/exams/:id/advance',requireAuth,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid exam'});
  try{
    const mode=await examModeOf(id);
    if(mode!=='PER_QUESTION')return res.status(400).json({error:'This exam does not use per-question timing'});
    const [rows]=await q('SELECT * FROM exam_attempts WHERE exam_id=? AND user_id=? LIMIT 1',[id,req.session.userId]);
    const attempt=rows[0];
    if(!attempt)return res.status(404).json({error:'Exam attempt not found'});
    if(attempt.status!=='STARTED')return res.status(409).json({error:'This attempt is no longer active',examLocked:attempt.status==='LOCKED'});
    const [device]=await q('SELECT session_id FROM exam_attempt_devices WHERE attempt_id=? LIMIT 1',[attempt.id]);
    if(device[0]&&device[0].session_id!==String(req.sessionID||''))return res.status(409).json({error:'This exam is active on another device.',examInUse:true});
    const [questions]=await q('SELECT id,time_limit_seconds FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[id]);
    const state=await perQuestionState(attempt,questions);
    const last=questions.length-1;
    if(state.index>=last&&state.finished)return res.json({ok:true,index:state.index,total:questions.length,deadlineMs:null,finished:true});
    const nextIndex=Math.min(last,state.index+1);
    const started=Date.now();
    await q('UPDATE exam_attempts SET current_index=?,question_started_ms=? WHERE id=?',[nextIndex,started,attempt.id]);
    const secs=questionSeconds(questions[nextIndex]);
    res.json({ok:true,index:nextIndex,total:questions.length,deadlineMs:secs>0?started+secs*1000:null,finished:false});
  }catch(e){
    console.error('Exam advance failed:',e.message);
    res.status(500).json({error:'Could not move to the next question'});
  }
});

// The exam owner picks the timing style and, for per-question exams, the seconds per question.
app.get('/api/exams/:id/mode',requireCreator,async(req,res)=>{
  const id=Number(req.params.id);
  try{await assertOwner(req,'exams',id)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}
  try{
    const mode=await examModeOf(id);
    const [rows]=await q('SELECT id,time_limit_seconds FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[id]);
    res.json({mode,seconds:rows.map(r=>Number(r.time_limit_seconds)||0)});
  }catch(e){
    console.error('Exam mode read failed:',e.message);
    res.status(500).json({error:'Could not load the exam mode'});
  }
});
app.post('/api/exams/:id/mode',requireCreator,async(req,res)=>{
  const id=Number(req.params.id);
  try{await assertOwner(req,'exams',id)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}
  const mode=String(req.body?.mode||'').toUpperCase()==='PER_QUESTION'?'PER_QUESTION':'NORMAL';
  const seconds=Array.isArray(req.body?.seconds)?req.body.seconds:[];
  try{
    const [rows]=await q('SELECT id FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[id]);
    if(mode==='PER_QUESTION'){
      for(let i=0;i<rows.length;i++){
        const raw=Number(seconds[i]);
        if(!Number.isFinite(raw)||raw<60||raw>3600)return res.status(400).json({error:'Give every question a time between 1 and 60 minutes'});
      }
    }
    await q('UPDATE exams SET mode=? WHERE id=?',[mode,id]);
    // Per-question exams have no overall time limit; the clock lives on each question.
    if(mode==='PER_QUESTION')await q('UPDATE exams SET duration_minutes=NULL WHERE id=?',[id]);
    for(let i=0;i<rows.length;i++){
      const secs=mode==='PER_QUESTION'?Math.round(Number(seconds[i])):null;
      await q('UPDATE exam_questions SET time_limit_seconds=? WHERE id=?',[secs,rows[i].id]);
    }
    res.json({ok:true,mode});
  }catch(e){
    console.error('Exam mode save failed:',e.message);
    res.status(500).json({error:'Could not save the exam mode'});
  }
});

app.post('/api/exams/:id/security-event',requireAuth,async(req,res)=>{
  const examId=Number(req.params.id),eventType=String(req.body?.eventType||'').toUpperCase(),source=String(req.body?.source||'').slice(0,60);
  if(!Number.isSafeInteger(examId)||eventType!=='SCREENSHOT_ATTEMPT')return res.status(400).json({error:'Invalid security event'});
  try{
    const [rows]=await q("SELECT a.id,a.status,d.session_id FROM exam_attempts a LEFT JOIN exam_attempt_devices d ON d.attempt_id=a.id WHERE a.exam_id=? AND a.user_id=? LIMIT 1",[examId,req.session.userId]);
    const attempt=rows[0];if(!attempt)return res.status(404).json({error:'Exam attempt not found'});
    if(attempt.status!=='STARTED')return res.status(409).json({error:'Exam attempt is not active'});
    if(attempt.session_id&&attempt.session_id!==String(req.sessionID||''))return res.status(409).json({error:'Exam is active on another device'});
    const [recent]=await q("SELECT id FROM exam_security_events WHERE attempt_id=? AND event_type=? AND created_at>=DATE_SUB(NOW(),INTERVAL 2 SECOND) LIMIT 1",[attempt.id,eventType]);
    if(recent.length)return res.json({ok:true,recorded:false});
    await q('INSERT INTO exam_security_events(attempt_id,exam_id,user_id,event_type,source) VALUES(?,?,?,?,?)',[attempt.id,examId,req.session.userId,eventType,source||null]);
    await audit(req,'EXAM_SCREENSHOT_ATTEMPT','exam_attempt',attempt.id,{examId,eventType,source});
    res.json({ok:true,recorded:true});
  }catch(e){console.error('Exam security event failed:',e);res.status(500).json({error:'Could not record exam security event'});}
});

app.post('/api/exams/:id/lock',requireAuth,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid exam'});
  const reason=String(req.body?.reason||'LEFT_EXAM').slice(0,60);
  const answers=req.body?.answers&&typeof req.body.answers==='object'&&!Array.isArray(req.body.answers)?req.body.answers:{};
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const [rows]=await conn.execute(`
      SELECT a.id,a.user_id,a.status,a.started_at,a.current_index,a.question_started_ms,e.duration_minutes,e.mode
      FROM exam_attempts a JOIN exams e ON e.id=a.exam_id
      WHERE a.exam_id=? AND a.user_id=? LIMIT 1 FOR UPDATE
    `,[id,req.session.userId]);
    const attempt=rows[0];
    if(!attempt){await conn.rollback();return res.status(404).json({error:'Exam attempt not found'});}
    const [deviceRows]=await conn.execute('SELECT session_id FROM exam_attempt_devices WHERE attempt_id=? LIMIT 1',[attempt.id]);
    if(deviceRows[0]&&deviceRows[0].session_id!==String(req.sessionID||'')){
      await conn.rollback();
      return res.status(409).json({error:'This exam is active on another device.',examInUse:true});
    }
    if(attempt.status!=='STARTED'){
      await conn.commit();
      return res.json({ok:true,status:attempt.status});
    }
    const [questions]=await conn.execute('SELECT id FROM exam_questions WHERE exam_id=?',[id]);
    const validIds=new Set(questions.map(x=>String(x.id)));
    for(const [questionId,value] of Object.entries(answers)){
      if(!validIds.has(String(questionId)))continue;
      const answer=String(value??'').slice(0,20000);
      await conn.execute('INSERT INTO exam_answers(attempt_id,question_id,answer_text,is_correct,points_awarded) VALUES(?,?,?,NULL,0) ON DUPLICATE KEY UPDATE answer_text=VALUES(answer_text)',[attempt.id,Number(questionId),answer]);
    }
    // Freeze the clock at this moment. The remaining time is written to the
    // attempt and nothing burns while it is locked; the unlock spends it again.
    let frozenMs=null;
    if(String(attempt.mode||'NORMAL')==='PER_QUESTION'){
      const [clockRows]=await conn.execute('SELECT time_limit_seconds FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[id]);
      const list=clockRows;
      if(list.length){
        let index=Math.max(0,Math.min(list.length-1,Number(attempt.current_index)||0));
        let startedMs=Number(attempt.question_started_ms)||Date.now();
        const nowMs=Date.now();
        let guard=0;
        // Whole question windows may have passed before the lock arrived.
        while(guard++<list.length+2){
          const secs=questionSeconds(list[index]);
          if(secs<=0)break;
          const endMs=startedMs+secs*1000;
          if(nowMs>=endMs&&index<list.length-1){startedMs=endMs;index+=1;continue}
          break;
        }
        const secs=questionSeconds(list[index]);
        frozenMs=secs>0?Math.max(0,startedMs+secs*1000-nowMs):null;
        await conn.execute('UPDATE exam_attempts SET current_index=?,question_started_ms=? WHERE id=?',[index,startedMs,attempt.id]);
      }
    }else if(attempt.duration_minutes!==null&&attempt.duration_minutes!==undefined){
      const startedMs=new Date(attempt.started_at).getTime();
      frozenMs=Math.max(0,Number(attempt.duration_minutes)*60000-(Date.now()-startedMs));
    }
    const [locked]=await conn.execute(
      "UPDATE exam_attempts SET status='LOCKED',lock_reason=?,paused_remaining_ms=? WHERE id=? AND status='STARTED'",
      [reason,frozenMs,attempt.id]);
    await conn.commit();
    if(Number(locked?.affectedRows||0)){
      await q('INSERT INTO exam_security_events(attempt_id,exam_id,user_id,event_type,source) VALUES(?,?,?,?,?)',[attempt.id,id,attempt.user_id,reason,'AUTO_LOCK']);
      await audit(req,'EXAM_LOCKED','exam',id,{attemptId:attempt.id,reason});
      pushGlobalEvent('data-changed',{path:'/api/exams/'+id+'/lock',method:'POST',examId:id,attemptId:attempt.id});
      pushUserEvent(attempt.user_id,'exam-locked',{examId:id,attemptId:attempt.id,status:'LOCKED',reason});
    }
    res.json({ok:true,status:'LOCKED'});
  }catch(e){
    try{await conn.rollback()}catch{}
    console.error('Exam lock failed:',e);
    res.status(500).json({error:'Could not lock this exam attempt'});
  }finally{conn.release();}
});

const examPhotoUpload=multer({storage:multer.memoryStorage(),limits:{fileSize:2*1024*1024},fileFilter:(req,file,cb)=>cb(null,['image/jpeg','image/webp','image/png'].includes(file.mimetype))});
app.post('/api/exams/:id/questions/:questionId/image',requireAuth,examPhotoUpload.single('image'),async(req,res)=>{
  const examId=Number(req.params.id),questionId=Number(req.params.questionId);
  if(!req.file)return res.status(400).json({error:'Please take or choose a photo'});
  const [attemptRows]=await q("SELECT a.id,a.status,d.session_id FROM exam_attempts a LEFT JOIN exam_attempt_devices d ON d.attempt_id=a.id WHERE a.exam_id=? AND a.user_id=? LIMIT 1",[examId,req.session.userId]);
  const attempt=attemptRows[0];
  if(attempt?.session_id&&attempt.session_id!==String(req.sessionID||''))return res.status(409).json({error:'This exam is active on another device.',examInUse:true});
  if(!attempt||attempt.status!=='STARTED')return res.status(403).json({error:'Exam attempt is locked or no longer editable'});
  const [questionRows]=await q("SELECT id FROM exam_questions WHERE id=? AND exam_id=? AND question_type='LONG' LIMIT 1",[questionId,examId]);
  if(!questionRows[0])return res.status(404).json({error:'Long-answer question not found'});
  await q("INSERT INTO exam_answers(attempt_id,question_id,answer_text,image_data,image_mime_type,image_size_bytes,is_correct,points_awarded) VALUES(?,?,NULL,?,?,?,NULL,0) ON DUPLICATE KEY UPDATE image_data=VALUES(image_data),image_mime_type=VALUES(image_mime_type),image_size_bytes=VALUES(image_size_bytes)",[attempt.id,questionId,req.file.buffer,req.file.mimetype,req.file.size]);
  res.json({ok:true,sizeBytes:req.file.size});
});
app.get('/api/exams/:id/questions/:questionId/image',requireAuth,async(req,res)=>{
  const [rows]=await q("SELECT ea.image_data,ea.image_mime_type FROM exam_answers ea JOIN exam_attempts a ON a.id=ea.attempt_id JOIN exam_questions qn ON qn.id=ea.question_id WHERE a.exam_id=? AND a.user_id=? AND qn.id=? LIMIT 1",[Number(req.params.id),req.session.userId,Number(req.params.questionId)]);
  if(!rows[0]?.image_data)return res.status(404).end();
  res.setHeader('Content-Type',rows[0].image_mime_type||'image/jpeg');res.setHeader('Cache-Control','private,no-store');res.send(rows[0].image_data);
});
app.get('/api/admin/exams/:examId/submissions/:attemptId/questions/:questionId/image',requireAuth,async(req,res)=>{
  const examId=Number(req.params.examId),attemptId=Number(req.params.attemptId),questionId=Number(req.params.questionId);
  try{await assertOwner(req,'exams',examId)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}
  const [rows]=await q("SELECT ea.image_data,ea.image_mime_type FROM exam_answers ea JOIN exam_attempts a ON a.id=ea.attempt_id WHERE a.exam_id=? AND a.id=? AND ea.question_id=? LIMIT 1",[examId,attemptId,questionId]);
  if(!rows[0]?.image_data)return res.status(404).end();
  res.setHeader('Content-Type',rows[0].image_mime_type||'image/jpeg');res.setHeader('Cache-Control','private,no-store');res.send(rows[0].image_data);
});

app.put('/api/exams/:id/save',requireAuth,async(req,res)=>{
  const id=Number(req.params.id),answers=req.body?.answers||{};
  if(!Number.isSafeInteger(id)||!answers||typeof answers!=='object'||Array.isArray(answers))return res.status(400).json({error:'Invalid answers'});
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const [rows]=await conn.execute('SELECT id,status FROM exam_attempts WHERE exam_id=? AND user_id=? LIMIT 1 FOR UPDATE',[id,req.session.userId]);
    const attempt=rows[0];
    if(!attempt){await conn.rollback();return res.status(404).json({error:'Exam attempt not found'});}
    const [device]=await conn.execute('SELECT session_id FROM exam_attempt_devices WHERE attempt_id=? LIMIT 1',[attempt.id]);
    if(device[0]&&device[0].session_id!==String(req.sessionID||'')){await conn.rollback();return res.status(409).json({error:'This exam is active on another device.',examInUse:true});}
    if(attempt.status!=='STARTED'){await conn.rollback();return res.status(403).json({error:'This exam is locked or no longer editable',examLocked:attempt.status==='LOCKED'});}
    const [questions]=await conn.execute('SELECT id FROM exam_questions WHERE exam_id=?',[id]);
    const validIds=new Set(questions.map(x=>String(x.id)));
    for(const [questionId,value] of Object.entries(answers)){
      if(!validIds.has(String(questionId)))continue;
      const answer=String(value??'').slice(0,20000);
      await conn.execute('INSERT INTO exam_answers(attempt_id,question_id,answer_text,is_correct,points_awarded) VALUES(?,?,?,NULL,0) ON DUPLICATE KEY UPDATE answer_text=VALUES(answer_text)',[attempt.id,Number(questionId),answer]);
    }
    await conn.commit();
    const grading=await gradeAndMaybeFinalizeExamAttempt(attempt.id,false);
    res.json({ok:true,savedAt:new Date().toISOString(),status:grading?.status||attempt.status,score:grading?.score??null,autoSubmitted:!!grading?.auto});
  }catch(e){
    try{await conn.rollback()}catch{}
    console.error('Exam autosave failed:',e);
    res.status(500).json({error:'Could not save exam answers'});
  }finally{conn.release();}
});

app.post('/api/exams/:id/submit',requireAuth,async(req,res)=>{
  const id=Number(req.params.id),answers=req.body?.answers||{};
  if(!Number.isSafeInteger(id)||!answers||typeof answers!=='object'||Array.isArray(answers))return res.status(400).json({error:'Invalid submission'});
  const conn=await pool.getConnection();
  let attempt=null,score=0,total=0,percent=0;
  try{
    await conn.beginTransaction();
    const [rows]=await conn.execute(`
      SELECT a.*,e.ends_at,e.duration_minutes
      FROM exam_attempts a JOIN exams e ON e.id=a.exam_id
      WHERE a.exam_id=? AND a.user_id=? LIMIT 1 FOR UPDATE
    `,[id,req.session.userId]);
    attempt=rows[0];
    if(!attempt){await conn.rollback();return res.status(404).json({error:'Exam attempt not found'});}
    const [device]=await conn.execute('SELECT session_id FROM exam_attempt_devices WHERE attempt_id=? LIMIT 1',[attempt.id]);
    if(device[0]&&device[0].session_id!==String(req.sessionID||'')){await conn.rollback();return res.status(409).json({error:'This exam is active on another device.',examInUse:true});}
    if(attempt.status==='LOCKED'){await conn.rollback();return res.status(423).json({error:'Exam is locked. The exam owner must unlock it before submission.',examLocked:true});}
    if(attempt.status!=='STARTED'){await conn.rollback();return res.status(400).json({error:'Exam already submitted'});}
    const started=new Date(attempt.started_at).getTime();
    const deadline=Math.min(...[
      attempt.ends_at?cairoEpoch(attempt.ends_at):Infinity,
      attempt.duration_minutes?started+Number(attempt.duration_minutes)*60000:Infinity
    ]);
    if(Date.now()>=deadline){
      await conn.rollback();
      await gradeAndMaybeFinalizeExamAttempt(attempt.id,false);
      return res.status(403).json({error:'Time is over. The exam was submitted automatically.'});
    }
    const [questions]=await conn.execute('SELECT * FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[id]);
    const [savedRows]=await conn.execute('SELECT question_id,answer_text,image_size_bytes FROM exam_answers WHERE attempt_id=?',[attempt.id]);
    const mergedAnswers=Object.fromEntries(savedRows.map(x=>[String(x.question_id),String(x.answer_text??'')]));
    const photoAnswerIds=new Set(savedRows.filter(x=>Number(x.image_size_bytes)>0).map(x=>Number(x.question_id)));
    Object.assign(mergedAnswers,answers);
    for(const qn of questions){
      const answer=String(mergedAnswers[String(qn.id)]??'').trim();
      let correct=null,awarded=0;
      const hasAnswer=!!answer||(qn.question_type==='LONG'&&photoAnswerIds.has(Number(qn.id)));
      if(!hasAnswer)correct=false;
      if((qn.question_type==='MCQ'||qn.question_type==='TRUE_FALSE')&&qn.correct_answer!==null){
        correct=answer?answer.toLowerCase()===String(qn.correct_answer).trim().toLowerCase():false;
        awarded=correct?Number(qn.points):0;
      }
      await conn.execute('INSERT INTO exam_answers(attempt_id,question_id,answer_text,is_correct,points_awarded) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE answer_text=VALUES(answer_text),is_correct=VALUES(is_correct),points_awarded=VALUES(points_awarded)',[attempt.id,qn.id,answer,correct,awarded]);
      score+=awarded;
    }
    total=questions.reduce((n,x)=>n+Number(x.points||0),0);
    percent=total?Math.round(score/total*100):0;
    const [updated]=await conn.execute("UPDATE exam_attempts SET status='SUBMITTED',score=?,submitted_at=NOW() WHERE id=? AND status='STARTED'",[score,attempt.id]);
    if(!Number(updated?.affectedRows||0)){await conn.rollback();return res.status(409).json({error:'Exam state changed. Please reopen the Exam Center.'});}
    await conn.commit();
  }catch(e){
    try{await conn.rollback()}catch{}
    console.error('Exam submission failed:',e);
    return res.status(500).json({error:'Could not submit the exam'});
  }finally{conn.release();}
  await audit(req,'EXAM_SUBMITTED','exam',id,{score,total,percent});
  const [examOwner]=await q('SELECT title FROM exams WHERE id=? LIMIT 1',[id]);
  if(examOwner[0]){
    const [owners]=await q("SELECT created_by FROM exams WHERE id=? LIMIT 1",[id]);
    await notifyUsers(owners.map(x=>x.created_by).filter(Boolean),{type:'exam_submission',title:'Exam Submission',body:((await userById(req.session.userId))?.display_name||'A taker')+' submitted '+examOwner[0].title,entityId:id,url:'/?view=exams&id='+id});
  }
  pushGlobalEvent('data-changed',{path:'/api/exams/'+id+'/submit',method:'POST',examId:id,attemptId:attempt.id,userId:req.session.userId});
  pushUserEvent(req.session.userId,'exam-submitted',{examId:id,attemptId:attempt.id,status:'SUBMITTED'});
  res.json({ok:true,score,total,percent});
});

app.get('/api/exams/:id/answers',requireAuth,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid exam'});
  const [attemptRows]=await q('SELECT a.id,a.status,a.score,a.submitted_at,e.title FROM exam_attempts a JOIN exams e ON e.id=a.exam_id WHERE a.exam_id=? AND a.user_id=? ORDER BY a.submitted_at DESC,a.started_at DESC,a.id DESC LIMIT 1',[id,req.session.userId]);
  if(!attemptRows[0])return res.status(404).json({error:'No exam submission yet'});
  if(attemptRows[0].status!=='SUBMITTED')return res.status(400).json({error:'Exam has not been submitted yet'});
  const [questions]=await q(`SELECT q.id,q.question_text,q.question_type,q.options_json,q.correct_answer,q.correct_answer AS auto_correct_answer,q.points, ans.answer_text,ans.is_correct,ans.points_awarded,ans.teacher_correct_answer,ans.image_size_bytes, CASE WHEN ans.is_correct IS NULL THEN 0 ELSE 1 END AS graded
    FROM exam_questions q LEFT JOIN exam_answers ans ON ans.question_id=q.id AND ans.attempt_id=?
    WHERE q.exam_id=? ORDER BY q.sort_order`,[attemptRows[0].id,id]);
  const total=questions.reduce((n,x)=>n+Number(x.points||0),0);
  const score=questions.reduce((n,x)=>n+(x.is_correct===1||x.is_correct===true?Number(x.points||0):0),0);
  // Short and Long answers stay ungraded until the examiner marks them, so the
  // student sees "Waiting For Correct" instead of a wrong answer.
  const waiting=questions.filter(x=>['SHORT','LONG'].includes(String(x.question_type||'').toUpperCase())&&x.is_correct===null).length;
  res.json({attempt:attemptRows[0],score,total,waiting,percent:total?Math.round(score/total*100):0,questions:questions.map(x=>({...x,options_json:typeof x.options_json==='string'?(JSON.parse(x.options_json||'[]')):(x.options_json||[])}))});
});


/* ===== B4 RESET / ACCOUNTS / ATTENDANCE / BADGES / DEVELOPERS / TEACHER CHAT ===== */
app.get('/api/admin/whatsapp',requireSuperAdmin,async(req,res)=>{
  res.json({whatsapp:whatsappStatus()});
});
// The QR code to scan from WhatsApp (Admin Center -> WhatsApp -> Pair number).
app.get('/api/admin/whatsapp/qr',requireSuperAdmin,async(req,res)=>{
  try{
    const wait=String(req.query.wait||'')==='1';
    const out=await whatsappQrImage(wait?15000:0);
    res.json({ok:Boolean(out.ok),qr:out.qr||null,error:out.error||null,pending:Boolean(out.pending),alreadyConnected:Boolean(out.alreadyConnected),whatsapp:whatsappStatus()});
  }catch(e){
    console.error('WhatsApp QR failed:',e.message);
    res.status(500).json({error:'Could not get the QR code'});
  }
});
app.post('/api/admin/whatsapp/pair',requireSuperAdmin,async(req,res)=>{
  try{
    const out=await whatsappBaileys.pairNow({force:Boolean(req.body&&req.body.force)});
    res.json({ok:Boolean(out.ok),pairingCode:out.pairingCode||null,error:out.error||null,whatsapp:whatsappStatus()});
  }catch(e){res.status(500).json({error:'Could not start pairing'});}
});

// ---- WhatsApp messages from the admin center --------------------------------
// The sender is an ordinary WhatsApp number, not an official business account.
// A burst of messages is what gets such a number banned, so sends are spaced out,
// capped per run and capped per day, and a bulk send has to be confirmed first.
const WA_SEND_DELAY_MS=Math.max(1200,Number(process.env.WHATSAPP_SEND_DELAY_MS||2500));
const WA_MAX_RECIPIENTS=Math.max(1,Number(process.env.WHATSAPP_BULK_MAX||100));
const WA_DAILY_CAP=Math.max(1,Number(process.env.WHATSAPP_BULK_DAILY||200));
const waJobs=new Map();
// Button id -> the reply the sender wrote for it. A tap can arrive hours later, so
// this outlives the job that sent the message; it is trimmed to the newest 500.
const waAutoReplies=new Map();
function waRememberAutoReply(buttonId,entry){
  waAutoReplies.set(buttonId,entry);
  if(waAutoReplies.size>500){const oldest=waAutoReplies.keys().next().value;if(oldest)waAutoReplies.delete(oldest)}
}
whatsappBaileys.onMessageButton(({id})=>{const entry=waAutoReplies.get(String(id));return entry?entry.text:null});
const waSleep=ms=>new Promise(r=>setTimeout(r,ms));
const waDigits=v=>String(v||'').replace(/[^0-9]/g,'');
function waJobView(job){
  return {id:job.id,status:job.status,total:job.total,sent:job.sent,failed:job.failed,startedAt:job.startedAt,finishedAt:job.finishedAt,
    text:job.text,buttonLabel:job.buttonLabel||null,results:job.results.slice(0,400)};
}
async function waAudience(){
  const [rows]=await q("SELECT id,display_name,username,phone,role FROM users WHERE phone IS NOT NULL AND phone<>'' AND status<>'SUSPENDED' ORDER BY id");
  return rows;
}
async function waSentToday(){
  const [rows]=await q("SELECT COUNT(*) n FROM activity_logs WHERE action='WHATSAPP_MESSAGE' AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)");
  return Number(rows[0]?.n||0);
}

app.get('/api/admin/whatsapp/messages',requireSuperAdmin,async(req,res)=>{
  try{
    const audience=await waAudience();
    const sentToday=await waSentToday();
    res.setHeader('Cache-Control','private, no-store');
    res.json({
      connected:Boolean(whatsappStatus()?.connected),
      phone:whatsappStatus()?.phone||null,
      audience:{count:audience.length,sample:audience.slice(0,8).map(u=>({name:u.display_name||u.username||'',phone:u.phone}))},
      limits:{delayMs:WA_SEND_DELAY_MS,maxPerRun:WA_MAX_RECIPIENTS,dailyCap:WA_DAILY_CAP,sentToday,leftToday:Math.max(0,WA_DAILY_CAP-sentToday)},
      jobs:[...waJobs.values()].slice(-5).map(waJobView)
    });
  }catch(e){console.error('WhatsApp messages panel failed:',e.message);res.status(500).json({error:'Could not load the WhatsApp panel'});}
});

app.post('/api/admin/whatsapp/messages',requireSuperAdmin,async(req,res)=>{
  try{
    const text=String(req.body?.text||'').trim();
    const buttonLabel=String(req.body?.buttonLabel||'').trim();
    const audience=String(req.body?.audience||'one')==='all'?'all':'one';
    const onePhone=waDigits(req.body?.phone);
    if(text.length<2)return res.status(400).json({error:'Write the message first'});
    if(text.length>900)return res.status(400).json({error:'Keep the message under 900 characters'});
    if(buttonLabel&&buttonLabel.length>20)return res.status(400).json({error:'A button label has to be 20 characters or fewer'});
    if(!whatsappStatus()?.connected)return res.status(409).json({error:'The WhatsApp sender is not connected right now'});
    let recipients=[];
    if(audience==='all'){
      const people=await waAudience();
      recipients=people.map(u=>({phone:waDigits(u.phone),name:u.display_name||u.username||''}));
    }else{
      if(onePhone.length<8)return res.status(400).json({error:'Type a phone number with its country code'});
      recipients=[{phone:onePhone,name:req.body?.name?String(req.body.name).slice(0,80):''}];
    }
    recipients=recipients.filter(r=>r.phone.length>=8);
    const seen=new Set();
    recipients=recipients.filter(r=>{if(seen.has(r.phone))return false;seen.add(r.phone);return true});
    if(!recipients.length)return res.status(400).json({error:'There is nobody to send to'});
    const wanted=recipients.length;
    const sentToday=await waSentToday();
    const room=Math.max(0,WA_DAILY_CAP-sentToday);
    if(!room)return res.status(429).json({error:'The daily WhatsApp limit is used up ('+WA_DAILY_CAP+' messages in 24 hours). Try again later.'});
    if(recipients.length>WA_MAX_RECIPIENTS)recipients=recipients.slice(0,WA_MAX_RECIPIENTS);
    if(recipients.length>room)recipients=recipients.slice(0,room);
    // Dry run: everything up to the send is checked, nothing leaves the server.
    // This is the only way to try a send from a test, so a test can never reach
    // a real phone by accident.
    if(req.body?.dryRun){
      return res.json({ok:true,dryRun:true,wouldSend:recipients.length,trimmed:Math.max(0,wanted-recipients.length),
        recipients:recipients.slice(0,20),
        limits:{delayMs:WA_SEND_DELAY_MS,maxPerRun:WA_MAX_RECIPIENTS,dailyCap:WA_DAILY_CAP,sentToday,leftToday:room}});
    }
    const autoReply=String(req.body?.autoReply||'').trim().slice(0,600);
    const actor={session:{userId:req.session.userId}};
    const id='wa-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
    const job={id,status:'running',total:recipients.length,sent:0,failed:0,results:[],text,buttonLabel:buttonLabel||'',startedAt:new Date().toISOString(),finishedAt:null};
    waJobs.set(id,job);
    (async()=>{
      for(let i=0;i<recipients.length;i++){
        const person=recipients[i];
        const buttonId=buttonLabel?('msg:'+id+':'+i):'';
        if(buttonId&&autoReply)waRememberAutoReply(buttonId,{text:autoReply,at:Date.now(),jobId:id});
        let out={ok:false,error:'not sent'};
        try{
          out=buttonLabel
            ? await whatsappBaileys.sendVerification(person.phone,text,buttonLabel,buttonId)
            : await whatsappBaileys.sendText(person.phone,text);
        }catch(e){out={ok:false,error:e.message}}
        if(out?.ok){job.sent+=1;await audit(actor,'WHATSAPP_MESSAGE','whatsapp',null,{jobId:id,to:person.phone,button:Boolean(buttonLabel)})}
        else job.failed+=1;
        job.results.push({phone:person.phone,name:person.name||'',ok:Boolean(out?.ok),error:out?.ok?null:(out?.error||'failed'),at:new Date().toISOString()});
        if(i<recipients.length-1)await waSleep(WA_SEND_DELAY_MS);
      }
      job.status='done';
      job.finishedAt=new Date().toISOString();
    })().catch(e=>{job.status='done';job.finishedAt=new Date().toISOString();console.error('WhatsApp job failed:',e.message)});
    res.json({ok:true,job:waJobView(job),limits:{delayMs:WA_SEND_DELAY_MS,maxPerRun:WA_MAX_RECIPIENTS,dailyCap:WA_DAILY_CAP,sentToday,leftToday:room},trimmed:Math.max(0,wanted-recipients.length)});
  }catch(e){console.error('WhatsApp send failed:',e.message);res.status(500).json({error:'Could not start the send'});}
});

app.get('/api/admin/whatsapp/messages/:id',requireSuperAdmin,async(req,res)=>{
  const job=waJobs.get(String(req.params.id));
  if(!job)return res.status(404).json({error:'That send is no longer in memory'});
  res.setHeader('Cache-Control','private, no-store');
  res.json({job:waJobView(job)});
});

app.get('/api/admin/accounts',requireSuperAdmin,async(req,res)=>{
  const [rows]=await q(`SELECT u.id,u.email,u.email_verified,u.phone,u.phone_verified,u.username,u.display_name,u.role,u.is_super_admin,u.status,u.created_at,
    u.google_email,u.google_verified,
    NULL identity_code
    FROM users u WHERE u.role IN ('CREATOR','ADMIN')
    ORDER BY u.created_at DESC`);
  res.json({accounts:rows});
});
;
;

app.delete('/api/admin/accounts/:id',requireSuperAdmin,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)) return res.status(400).json({error:'Invalid account'});
  const [rows]=await q('SELECT id,role,is_super_admin,display_name FROM users WHERE id=? LIMIT 1',[id]);
  if(!rows[0]) return res.status(404).json({error:'Account not found'});
  if(Number(id)===Number(req.session.userId)) return res.status(400).json({error:'You cannot delete your own account'});
  if(Number(rows[0].is_super_admin)===1){
    const [actor]=await q('SELECT is_super_admin FROM users WHERE id=? LIMIT 1',[req.session.userId]);
    if(!Number(actor[0]?.is_super_admin)) return res.status(403).json({error:'Only Super Admin can delete a Super Admin account'});
  }
  await audit(req,'ACCOUNT_DELETED','user',id,{display_name:rows[0].display_name});
  await q('DELETE FROM users WHERE id=?',[id]);
  res.json({ok:true});
});

app.post('/api/admin/accounts/:id/reset-password',requireSuperAdmin,async(req,res)=>{
  const id=Number(req.params.id);
  const newPassword=String(req.body?.newPassword||'');
  if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid account'});
  if(newPassword.length<8)return res.status(400).json({error:'Password must be at least 8 characters'});
  const [u]=await q('SELECT id,display_name FROM users WHERE id=? LIMIT 1',[id]);
  if(!u[0])return res.status(404).json({error:'Account not found'});
  await q('UPDATE users SET password_hash=?,session_version=session_version+1 WHERE id=?',[await bcrypt.hash(newPassword,12),id]);
  await audit(req,'PASSWORD_RESET','user',id,{display_name:u[0].display_name});
  res.json({ok:true});
});
// ---- Admin center (ADMIN / super admin only) ----
// One row per browser session, updated on each visit: who came, from where, on
// what. The panel in the Admin center reads it back.
// The user agent is not a reliable version number any more: Chrome 110 froze every
// Android phone at "Android 10" on model "K", Windows 11 reports the same
// "Windows NT 10.0" as Windows 10, and Safari freezes macOS at 10.15.7. Rows
// recorded before the panel stopped trusting that text are relabelled once from
// the device details already stored on them, so an old row does not keep saying a
// version the browser never had.
async function relabelVisitorRows(){
  try{
    const [rows]=await q("SELECT id,operating_system,device_info,device_model,platform_version,architecture FROM b4_visitors WHERE operating_system IS NOT NULL AND (operating_system LIKE 'Android%' OR operating_system LIKE 'Windows%' OR operating_system LIKE 'Linux%' OR operating_system LIKE 'Mac OS X%')");
    let changed=0;
    for(const r of rows){
      const os=String(r.operating_system||'');
      let model=r.device_model||null,version=r.platform_version||null,arch=r.architecture||null;
      const parts=String(r.device_info||'').split('·').map(x=>x.trim()).filter(Boolean);
      if(!version)version=parts.find(x=>/^\d+(\.\d+)*$/.test(x))||null;
      if(!model)model=parts.find(x=>!/^\d+(\.\d+)*$/.test(x)&&!/^(arm|arm64|x86|x86_64|Desktop|Mobile|Tablet)$/i.test(x))||null;
      if(!arch)arch=parts.find(x=>/^(arm|arm64|x86|x86_64)$/i.test(x))||null;
      const major=Number(String(version||'').split('.')[0])||0;
      let next=os;
      if(/^Android/i.test(os))next=major?'Android '+major:'Android';
      else if(/^Windows NT/i.test(os))next=major>=13?'Windows 11':(major===10?'Windows 10':'Windows');
      else if(/^Linux/i.test(os))next='Linux';
      else if(/^Mac OS X/i.test(os))next='macOS';
      if(next!==os||model!==r.device_model||version!==r.platform_version||arch!==r.architecture){
        await q('UPDATE b4_visitors SET operating_system=?,device_model=?,platform_version=?,architecture=? WHERE id=?',[next,model,version,arch,r.id]);
        changed++;
      }
    }
    if(changed)console.log('Visitor rows relabelled from stored device details:',changed);
  }catch(e){console.error('Visitor relabel failed:',e.message);}
}

app.post('/api/visitors/track',async(req,res)=>{
  try{
    req.session.visitorSession=true;
    const sessionKey=crypto.createHash('sha256').update(String(req.sessionID||'anonymous')).digest('hex');
    const body=req.body||{};
    const clip=(v,n)=>String(v==null?'':v).trim().slice(0,n)||null;
    const ua=clip(req.get('user-agent'),2000);
    const browser=clip(body.browser,120),os=clip(body.operatingSystem,120);
    const deviceType=clip(body.deviceType,80),deviceInfo=clip(body.deviceInfo,255);
    const deviceModel=clip(body.deviceModel,120),platformVersion=clip(body.platformVersion,40),architecture=clip(body.architecture,40);
    const screen=clip(body.screenResolution,40),language=clip(body.language,80),timezone=clip(body.timezone,100);
    const referrer=clip(body.referrer,1000),platform=clip(body.platform,120);
    const cores=Number(body.hardwareConcurrency),memory=Number(body.deviceMemory),touch=Number(body.touchPoints);
    const ip=clip(req.ip||req.socket?.remoteAddress,64);
    // A session keeps the browser and device it was first seen with. Only the
    // address, the account and the last-seen time move on a repeat visit, so one
    // row cannot read as an iPhone at one hour and Windows at the next.
    await q(`INSERT INTO b4_visitors(session_key,user_id,ip_address,user_agent,browser,operating_system,device_type,device_info,device_model,platform_version,architecture,screen_resolution,language,timezone,referrer,cookies_enabled,platform,hardware_concurrency,device_memory,touch_points,first_seen,last_seen)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW(),NOW())
      ON DUPLICATE KEY UPDATE user_id=COALESCE(VALUES(user_id),user_id),ip_address=VALUES(ip_address),last_seen=NOW()`,
      [sessionKey,req.session.userId||null,ip,ua,browser,os,deviceType,deviceInfo,deviceModel,platformVersion,architecture,screen,language,timezone,referrer,body.cookiesEnabled?1:0,platform,Number.isFinite(cores)&&cores>0?Math.min(cores,1024):null,Number.isFinite(memory)&&memory>0?Math.min(memory,1024):null,Number.isFinite(touch)&&touch>=0?Math.min(touch,1024):null]);
    res.json({ok:true});
  }catch(e){console.error('Visitor tracking failed:',e.message);res.status(500).json({error:'Could not record visit'});}
});

app.get('/api/admin/visitors',requireSuperAdmin,async(req,res)=>{
  try{
    const [visitors]=await q(`SELECT v.id,v.ip_address,v.user_agent,v.browser,v.operating_system,v.device_type,v.device_info,v.device_model,v.platform_version,v.architecture,v.screen_resolution,v.language,v.timezone,v.referrer,v.cookies_enabled,v.platform,v.hardware_concurrency,v.device_memory,v.touch_points,v.first_seen,v.last_seen,u.display_name account_name,u.phone account_phone,u.google_email
      FROM b4_visitors v LEFT JOIN users u ON u.id=v.user_id
      ORDER BY v.last_seen DESC LIMIT 1000`);
    const [summary]=await q(`SELECT COUNT(*) sessions,
      SUM(CASE WHEN last_seen >= CURDATE() THEN 1 ELSE 0 END) today,
      SUM(CASE WHEN user_id IS NULL THEN 1 ELSE 0 END) guests,
      COUNT(DISTINCT ip_address) addresses FROM b4_visitors`);
    res.setHeader('Cache-Control','private, no-store');
    res.json({visitors,summary:summary[0]||{}});
  }catch(e){console.error('Visitors list failed:',e.message);res.status(500).json({error:'Could not load visitors'});}
});

// A visit to the Developers page. Public: the page is public, and the point is to
// know who looked at it, signed in or not. One row per visit, with a two-minute
// guard so a page refresh or a quick back-and-forth is not counted twice.
app.post('/api/developers/visit',async(req,res)=>{
  try{
    const clip=(v,n)=>String(v==null?'':v).trim().slice(0,n)||null;
    const body=req.body||{};
    const visitorKey=crypto.createHash('sha256').update(String(req.sessionID||'anonymous')).digest('hex');
    const [recent]=await q("SELECT id FROM developer_visits WHERE visitor_key=? AND created_at > DATE_SUB(NOW(), INTERVAL 2 MINUTE) ORDER BY id DESC LIMIT 1",[visitorKey]);
    if(recent.length){res.json({ok:true,counted:false});return;}
    await q(`INSERT INTO developer_visits(user_id,visitor_key,ip_address,user_agent,browser,operating_system,device_type,device_info,language,referrer)
      VALUES(?,?,?,?,?,?,?,?,?,?)`,[
      req.session.userId||null,
      visitorKey,
      clip(req.ip||req.socket?.remoteAddress,64),
      clip(req.get('user-agent'),2000),
      clip(body.browser,120),
      clip(body.operatingSystem,120),
      clip(body.deviceType,80),
      clip(body.deviceInfo,255),
      clip(body.language,80),
      clip(body.referrer,1000)
    ]);
    res.json({ok:true,counted:true});
  }catch(e){console.error('Developer visit tracking failed:',e.message);res.status(500).json({error:'Could not record the visit'});}
});

app.delete('/api/admin/developer-visits/:id',requireSuperAdmin,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid record'});
  try{await q('DELETE FROM developer_visits WHERE id=?',[id]);res.json({ok:true})}
  catch(e){console.error('Developer visit delete failed:',e.message);res.status(500).json({error:'Could not delete the record'});}
});

app.get('/api/admin/developer-visits',requireSuperAdmin,async(req,res)=>{
  try{
    const [visits]=await q(`SELECT v.id,v.created_at,v.ip_address,v.browser,v.operating_system,v.device_type,v.device_info,v.language,v.referrer,
        u.display_name account_name,u.phone account_phone,u.email account_email,u.username account_username
      FROM developer_visits v LEFT JOIN users u ON u.id=v.user_id
      ORDER BY v.created_at DESC LIMIT 500`);
    const [summary]=await q(`SELECT COUNT(*) visits,
        COUNT(DISTINCT visitor_key) people,
        SUM(CASE WHEN created_at >= CURDATE() THEN 1 ELSE 0 END) today,
        SUM(CASE WHEN user_id IS NULL THEN 1 ELSE 0 END) guests,
        COUNT(DISTINCT user_id) accounts
      FROM developer_visits`);
    res.setHeader('Cache-Control','private, no-store');
    res.json({visits,summary:summary[0]||{}});
  }catch(e){console.error('Developer visits list failed:',e.message);res.status(500).json({error:'Could not load developer visits'});}
});

app.get('/api/admin/overview',requireSuperAdmin,async(req,res)=>{
  const one=async(sql,args=[])=>{try{const [r]=await q(sql,args);return r[0]||{}}catch(e){return {}}};
  const accounts=await one("SELECT COUNT(*) total, SUM(CASE WHEN role='ADMIN' OR is_super_admin=1 THEN 1 ELSE 0 END) admins FROM users WHERE role IN ('CREATOR','ADMIN')");
  const exams=await one('SELECT COUNT(*) total, SUM(CASE WHEN ends_at_ms IS NULL OR ends_at_ms>? THEN 1 ELSE 0 END) live FROM exams',[Date.now()]);
  const submissions=await one("SELECT COUNT(*) total, SUM(CASE WHEN status='STARTED' THEN 1 ELSE 0 END) running, SUM(CASE WHEN status IN ('SUBMITTED','REVIEWED') THEN 1 ELSE 0 END) submitted FROM exam_attempts");
  const codes=await one('SELECT COUNT(*) today FROM phone_verifications WHERE created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)');
  const activity=await one('SELECT COUNT(*) n FROM activity_logs WHERE created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)');
  res.json({accounts,exams,submissions,codes,activity});
});

app.get('/api/admin/exams',requireSuperAdmin,async(req,res)=>{
  const [rows]=await q(`SELECT e.id,e.code,e.title,e.status,e.created_at,e.ends_at_ms,e.duration_minutes,
    COALESCE(u.display_name,u.username,u.phone,'—') owner,
    (SELECT COUNT(*) FROM exam_questions qq WHERE qq.exam_id=e.id) questions,
    (SELECT COUNT(*) FROM exam_attempts a WHERE a.exam_id=e.id) attempts
    FROM exams e LEFT JOIN users u ON u.id=e.created_by
    ORDER BY e.created_at DESC LIMIT 200`);
  res.json({exams:rows});
});

app.get('/api/admin/submissions',requireSuperAdmin,async(req,res)=>{
  const [rows]=await q(`SELECT a.id,a.exam_id,a.taker_name,a.status,a.score,a.started_at,a.submitted_at,
    e.title exam_title,e.code exam_code
    FROM exam_attempts a JOIN exams e ON e.id=a.exam_id
    ORDER BY a.started_at DESC LIMIT 200`);
  res.json({submissions:rows});
});

app.get('/api/admin/activity',requireSuperAdmin,async(req,res)=>{
  const [rows]=await q(`SELECT l.id,l.actor_user_id,l.action,l.entity_type,l.entity_id,l.details,l.created_at,
    COALESCE(u.display_name,u.username,u.phone,'system') actor
    FROM activity_logs l LEFT JOIN users u ON u.id=l.actor_user_id
    ORDER BY l.created_at DESC LIMIT 200`);
  res.json({activity:rows});
});

app.post('/api/admin/accounts/:id/end-session',requireSuperAdmin,async(req,res)=>{
  const id=Number(req.params.id); const [r]=await q('UPDATE users SET session_version=session_version+1 WHERE id=?',[id]); if(!r.affectedRows)return res.status(404).json({error:'Account not found'}); await audit(req,'SESSION_ENDED','user',id); res.json({ok:true});
});

// ---- Bug reports: anyone signed in can send one, the admin reads them ----
const reportUpload=multer({storage:multer.memoryStorage(),limits:{fileSize:15*1024*1024,files:5}});
const REPORT_MIME=new Set(['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime']);
app.post('/api/reports',requireAuth,reportUpload.array('files',5),async(req,res)=>{
  const description=String(req.body?.description||'').trim();
  if(description.length<10||description.length>5000)return res.status(400).json({error:'Please describe the problem in 10 to 5000 characters'});
  const files=req.files||[];
  if(files.some(f=>!REPORT_MIME.has(String(f.mimetype||'').toLowerCase())))return res.status(400).json({error:'Only image and video attachments are allowed'});
  const [users]=await q("SELECT display_name,role FROM users WHERE id=? AND status='ACTIVE' LIMIT 1",[req.session.userId]);
  if(!users[0])return res.status(401).json({error:'Please sign in again'});
  try{
    const [created]=await q('INSERT INTO bug_reports(user_id,reporter_name,reporter_role,description) VALUES(?,?,?,?)',[req.session.userId,users[0].display_name,users[0].role,description]);
    for(const f of files){
      const filename=String(f.originalname||'attachment').replace(/[\/\\\x00-\x1f]/g,'_').slice(0,255)||'attachment';
      await q('INSERT INTO bug_report_files(report_id,filename,mime_type,data,size_bytes) VALUES(?,?,?,?,?)',[created.insertId,filename,f.mimetype,f.buffer,f.size]);
    }
    await audit(req,'BUG_REPORT_CREATED','bug_report',created.insertId,{attachment_count:files.length});
    res.status(201).json({ok:true,id:created.insertId});
  }catch(e){console.error('Bug report failed:',e);res.status(500).json({error:'Could not send the report'})}
});
app.get('/api/admin/reports',requireSuperAdmin,async(req,res)=>{
  const [reports]=await q('SELECT id,user_id,reporter_name,reporter_role,description,status,resolved_at,created_at FROM bug_reports ORDER BY CASE status WHEN \'OPEN\' THEN 0 WHEN \'IN_PROGRESS\' THEN 1 ELSE 2 END,created_at DESC LIMIT 200');
  let attachments=[];
  if(reports.length){
    const ids=reports.map(r=>Number(r.id));
    const [rows]=await q('SELECT id,report_id,filename,mime_type,size_bytes,created_at FROM bug_report_files WHERE report_id IN ('+ids.map(()=>'?').join(',')+') ORDER BY id',[...ids]);
    attachments=rows;
  }
  res.json({reports:reports.map(r=>({...r,files:attachments.filter(f=>Number(f.report_id)===Number(r.id))}))});
});
app.patch('/api/admin/reports/:id/status',requireSuperAdmin,async(req,res)=>{
  const id=Number(req.params.id),status=String(req.body?.status||'').toUpperCase();
  if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:'Invalid report'});
  if(!['OPEN','IN_PROGRESS','RESOLVED'].includes(status))return res.status(400).json({error:'Invalid report status'});
  const [found]=await q('SELECT id,status FROM bug_reports WHERE id=? LIMIT 1',[id]);
  if(!found[0])return res.status(404).json({error:'Report not found'});
  await q('UPDATE bug_reports SET status=?,resolved_by=?,resolved_at=? WHERE id=?',[status,status==='RESOLVED'?req.session.userId:null,status==='RESOLVED'?new Date():null,id]);
  await audit(req,'BUG_REPORT_STATUS_CHANGED','bug_report',id,{from:found[0].status,to:status});
  res.json({ok:true,status});
});
app.delete('/api/admin/reports/:id',requireSuperAdmin,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:'Invalid report'});
  const [found]=await q('SELECT id,reporter_name,status FROM bug_reports WHERE id=? LIMIT 1',[id]);
  if(!found[0])return res.status(404).json({error:'Report not found'});
  await q('DELETE FROM bug_reports WHERE id=?',[id]);
  await audit(req,'BUG_REPORT_DELETED','bug_report',id,{reporter:found[0].reporter_name,status:found[0].status});
  res.json({ok:true});
});
// ---- Suggestions: the report form's twin, without attachments ----
app.post('/api/suggestions',requireAuth,async(req,res)=>{
  const body=String(req.body?.body||req.body?.description||'').trim();
  if(body.length<10||body.length>5000)return res.status(400).json({error:'Write your suggestion in 10 to 5000 characters'});
  const [users]=await q("SELECT display_name,role FROM users WHERE id=? AND status='ACTIVE' LIMIT 1",[req.session.userId]);
  if(!users[0])return res.status(401).json({error:'Please sign in again'});
  try{
    const [created]=await q('INSERT INTO suggestions(user_id,author_name,author_role,body) VALUES(?,?,?,?)',[req.session.userId,users[0].display_name,users[0].role,body]);
    await audit(req,'SUGGESTION_CREATED','suggestion',created.insertId,{length:body.length});
    res.status(201).json({ok:true,id:created.insertId});
  }catch(e){console.error('Suggestion failed:',e);res.status(500).json({error:'Could not send the suggestion'})}
});
app.get('/api/suggestions/mine',requireAuth,async(req,res)=>{
  const [rows]=await q('SELECT id,body,status,created_at FROM suggestions WHERE user_id=? ORDER BY created_at DESC LIMIT 20',[req.session.userId]);
  res.json({suggestions:rows});
});
app.get('/api/admin/suggestions',requireSuperAdmin,async(req,res)=>{
  const [rows]=await q('SELECT id,user_id,author_name,author_role,body,status,created_at FROM suggestions ORDER BY created_at DESC LIMIT 200');
  res.json({suggestions:rows});
});
app.patch('/api/admin/suggestions/:id',requireSuperAdmin,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:'Invalid suggestion'});
  const status=String(req.body?.status||'').toUpperCase();
  if(!['OPEN','REVIEWED','DONE'].includes(status))return res.status(400).json({error:'Unknown state'});
  try{
    const [rows]=await q('SELECT id FROM suggestions WHERE id=? LIMIT 1',[id]);
    if(!rows[0])return res.status(404).json({error:'Suggestion not found'});
    await q('UPDATE suggestions SET status=? WHERE id=?',[status,id]);
    await audit(req,'SUGGESTION_STATUS','suggestion',id,{status});
    res.json({ok:true,id,status});
  }catch(e){console.error('Suggestion update failed:',e.message);res.status(500).json({error:'Could not update the suggestion'})}
});
app.delete('/api/admin/suggestions/:id',requireSuperAdmin,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:'Invalid suggestion'});
  try{
    await q('DELETE FROM suggestions WHERE id=?',[id]);
    await audit(req,'SUGGESTION_DELETED','suggestion',id,{});
    res.json({ok:true});
  }catch(e){console.error('Suggestion delete failed:',e.message);res.status(500).json({error:'Could not delete the suggestion'})}
});

app.get('/api/admin/reports/:reportId/files/:fileId',requireSuperAdmin,async(req,res)=>{
  const reportId=Number(req.params.reportId),fileId=Number(req.params.fileId);
  if(!Number.isSafeInteger(reportId)||!Number.isSafeInteger(fileId))return res.status(400).end();
  const [rows]=await q('SELECT filename,mime_type,data FROM bug_report_files WHERE id=? AND report_id=? LIMIT 1',[fileId,reportId]);
  if(!rows[0])return res.status(404).end();
  res.setHeader('Content-Type',rows[0].mime_type);
  res.setHeader('Content-Disposition',"inline; filename*=UTF-8''"+encodeURIComponent(rows[0].filename));
  res.setHeader('X-Content-Type-Options','nosniff');
  res.send(rows[0].data);
});
app.use((err,req,res,next)=>{
  if(err instanceof multer.MulterError){
    return res.status(400).json({error:err.code==='LIMIT_FILE_SIZE'?'Each file must be 15 MB or smaller':'Check the number and size of the attachments'});
  }
  next(err);
});

// ---- Reading an exam paper out of a PDF -------------------------------------
// The teacher uploads the paper, an AI reads it, and the questions come back in
// the builder's own shape so they can be checked and edited before anything is
// saved. Gemini reads first; Groq takes over when Gemini's quota is gone.
const examImportUpload=multer({storage:multer.memoryStorage(),limits:{fileSize:15*1024*1024,files:1}});
const EXAM_IMPORT_DAILY_LIMIT=Number(process.env.EXAM_IMPORT_DAILY_LIMIT||20);
app.post('/api/admin/exam-import',requireCreator,examImportUpload.single('file'),async(req,res)=>{
  const typedText=String(req.body?.text||'').trim();
  if(!req.file&&!typedText)return res.status(400).json({error:'Choose a PDF or a Word file, take a photo, or write the exam out first'});
  if(typedText&&typedText.length<40)return res.status(400).json({error:'That is too short to be an exam. Paste the questions, or upload the paper.'});
  // Three kinds of paper come in: a PDF, a Word file, and a photo taken with the
  // phone. The name decides when the browser sends a vague type.
  const fileName=String(req.file?.originalname||'');
  const fileMime=String(req.file?.mimetype||'');
  let fileKind='';
  if(req.file){
    if(/^image\//i.test(fileMime)) fileKind='image';
    else if(/\.docx$/i.test(fileName)||/wordprocessingml/i.test(fileMime)) fileKind='docx';
    else if(fileMime==='application/pdf'||/\.pdf$/i.test(fileName)) fileKind='pdf';
    else if(/\.doc$/i.test(fileName)) return res.status(400).json({error:'Old .doc files cannot be read. Save the paper as .docx or PDF and try again.'});
    if(!fileKind)return res.status(400).json({error:'That file cannot be read. Upload a PDF, a Word file, or a photo of the paper.'});
    if(fileKind==='image'&&!/^image\/(jpeg|jpg|png|webp|heic|heif)$/i.test(fileMime))return res.status(400).json({error:'That photo cannot be read. Use a JPG, PNG or HEIC photo.'});
  }
  try{
    const [recent]=await q("SELECT COUNT(*) n FROM activity_logs WHERE actor_user_id=? AND action='EXAM_IMPORT' AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)",[req.session.userId]);
    if(Number(recent[0]?.n||0)>=EXAM_IMPORT_DAILY_LIMIT)return res.status(429).json({error:'You have used all '+EXAM_IMPORT_DAILY_LIMIT+' PDF imports for today. Try again tomorrow.'});
    const result=await extractExamFromSource({buffer:req.file?req.file.buffer:null,text:typedText,mimeType:fileMime,kind:fileKind});
    await audit(req,'EXAM_IMPORT','exam',null,{provider:result.provider,model:result.model,questions:result.questions.length,pages:result.pages,scanned:result.scanned,missingAnswers:result.missingAnswers,workedOut:result.workedOutAnswers,source:fileKind||'text',file:String(req.file?.originalname||'').slice(0,120),sample:result.sample||''});
    res.json({questions:result.questions,provider:result.provider,pages:result.pages,scanned:result.scanned,missingAnswers:result.missingAnswers,workedOutAnswers:result.workedOutAnswers,source:fileKind||'text',remainingToday:EXAM_IMPORT_DAILY_LIMIT-Number(recent[0]?.n||0)-1});
  }catch(e){
    console.error('Exam import failed:',e.message);
    const status=Number(e.statusCode)||502;
    res.status(status).json({error:e.message||'The PDF could not be read'});
  }
});

// ---- Developers: a public page anyone can read, managed from the admin center ----
const developerPhotoUpload=multer({storage:multer.memoryStorage(),limits:{fileSize:2*1024*1024},fileFilter:(req,file,cb)=>cb(null,['image/jpeg','image/png','image/webp'].includes(file.mimetype))});
const DEVELOPER_COLUMNS="id,name,title,title2,link_url,bio,stack,created_at,IF(image_data IS NULL,NULL,CONCAT('/api/developers/',id,'/avatar')) avatar_url,IF(banner_data IS NULL,NULL,CONCAT('/api/developers/',id,'/banner')) banner_url";
app.get('/api/developers',async(req,res)=>{
  try{const [rows]=await q('SELECT '+DEVELOPER_COLUMNS+' FROM developers ORDER BY id DESC');res.json({developers:rows})}
  catch(e){console.error('Could not load developers:',e.message);res.json({developers:[]})}
});
app.get('/api/developers/:id/avatar',async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).end();
  const [rows]=await q('SELECT image_mime,image_data FROM developers WHERE id=? LIMIT 1',[id]);
  if(!rows[0]||!rows[0].image_data)return res.status(404).end();
  res.setHeader('Content-Type',rows[0].image_mime||'image/jpeg');
  res.setHeader('Cache-Control','public, max-age=300');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.send(rows[0].image_data);
});
app.get('/api/developers/:id/banner',async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).end();
  const [rows]=await q('SELECT banner_mime,banner_data FROM developers WHERE id=? LIMIT 1',[id]);
  if(!rows[0]||!rows[0].banner_data)return res.status(404).end();
  res.setHeader('Content-Type',rows[0].banner_mime||'image/jpeg');
  res.setHeader('Cache-Control','public, max-age=300');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.send(rows[0].banner_data);
});
app.get('/api/admin/developers',requireSuperAdmin,async(req,res)=>{
  const [rows]=await q('SELECT '+DEVELOPER_COLUMNS+' FROM developers ORDER BY id DESC');
  res.json({developers:rows});
});
app.post('/api/admin/developers',requireSuperAdmin,async(req,res)=>{
  const name=String(req.body?.name||'').trim(),title=String(req.body?.title||'').trim(),title2=String(req.body?.title2||'').trim(),linkUrl=String(req.body?.linkUrl||'').trim();
  const bio=String(req.body?.bio||'').trim(),stack=String(req.body?.stack||'').trim();
  if(!name)return res.status(400).json({error:'Developer name is required'});
  if(name.length>120||title.length>120||title2.length>120)return res.status(400).json({error:'Keep the name and titles under 120 characters'});
  if(bio.length>300||stack.length>300)return res.status(400).json({error:'Keep the bio and the stack under 300 characters'});
  if(linkUrl&&!/^https?:\/\//i.test(linkUrl))return res.status(400).json({error:'The link must start with http:// or https://'});
  const [created]=await q('INSERT INTO developers(name,title,title2,link_url,bio,stack) VALUES(?,?,?,?,?,?)',[name,title||null,title2||null,linkUrl||null,bio||null,stack||null]);
  await audit(req,'DEVELOPER_CREATED','developer',created.insertId,{name});
  res.status(201).json({ok:true,id:created.insertId});
});
app.patch('/api/admin/developers/:id',requireSuperAdmin,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid developer'});
  const name=String(req.body?.name||'').trim(),title=String(req.body?.title||'').trim(),title2=String(req.body?.title2||'').trim(),linkUrl=String(req.body?.linkUrl||'').trim();
  const bio=String(req.body?.bio||'').trim(),stack=String(req.body?.stack||'').trim();
  if(!name)return res.status(400).json({error:'Developer name is required'});
  if(bio.length>300||stack.length>300)return res.status(400).json({error:'Keep the bio and the stack under 300 characters'});
  if(linkUrl&&!/^https?:\/\//i.test(linkUrl))return res.status(400).json({error:'The link must start with http:// or https://'});
  const [r]=await q('UPDATE developers SET name=?,title=?,title2=?,link_url=?,bio=?,stack=? WHERE id=?',[name,title||null,title2||null,linkUrl||null,bio||null,stack||null,id]);
  if(!r.affectedRows)return res.status(404).json({error:'Developer not found'});
  await audit(req,'DEVELOPER_UPDATED','developer',id,{name});
  res.json({ok:true});
});
app.delete('/api/admin/developers/:id',requireSuperAdmin,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid developer'});
  const [r]=await q('DELETE FROM developers WHERE id=?',[id]);
  if(!r.affectedRows)return res.status(404).json({error:'Developer not found'});
  await audit(req,'DEVELOPER_DELETED','developer',id);
  res.json({ok:true});
});
app.post('/api/admin/developers/:id/banner',requireSuperAdmin,developerPhotoUpload.single('file'),async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid developer'});
  if(!req.file)return res.status(400).json({error:'Choose a banner image first'});
  const [r]=await q('UPDATE developers SET banner_mime=?,banner_data=? WHERE id=?',[req.file.mimetype,req.file.buffer,id]);
  if(!r.affectedRows)return res.status(404).json({error:'Developer not found'});
  await audit(req,'DEVELOPER_BANNER_UPDATED','developer',id);
  res.json({ok:true});
});
app.delete('/api/admin/developers/:id/banner',requireSuperAdmin,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid developer'});
  await q('UPDATE developers SET banner_mime=NULL,banner_data=NULL WHERE id=?',[id]);
  res.json({ok:true});
});
app.post('/api/admin/developers/:id/avatar',requireSuperAdmin,developerPhotoUpload.single('file'),async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid developer'});
  if(!req.file)return res.status(400).json({error:'Choose a photo first'});
  const [r]=await q('UPDATE developers SET image_mime=?,image_data=? WHERE id=?',[req.file.mimetype,req.file.buffer,id]);
  if(!r.affectedRows)return res.status(404).json({error:'Developer not found'});
  res.json({ok:true});
});

async function migratePushDefaultOff(){
  await q("CREATE TABLE IF NOT EXISTS b4_notification_migrations(migration_key VARCHAR(100) PRIMARY KEY,applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  const [r]=await q("INSERT IGNORE INTO b4_notification_migrations(migration_key) VALUES('push_default_off_v1')");
  if(Number(r.affectedRows)===1){
    await q("UPDATE notification_settings SET push_enabled=0");
    await q("DELETE FROM push_subscriptions");
    console.log('Notification migration: push notifications reset to OFF for all users');
  }
}


const assetsPath = path.resolve(__dirname, '../../assets');
app.use('/assets', express.static(assetsPath, { extensions: ['svg','png','jpg','jpeg','webp'] }));

// Serve frontend assets explicitly before the SPA fallback.
// This supports both the normal root paths (/app.js, /style.css) and the
// older /frontend/* paths that may still exist in a local browser cache.
const frontendPath = path.resolve(__dirname, '../../frontend');

// The app is one page, so /e/<code> is index.html plus whatever the client does
// with the path. A chat app never runs that client: it only reads the tags in
// the head. Without these, a shared exam link shows no card at all, which is
// what the missing preview was. The exam's own name, its question count and its
// own code image go in per link; everything else gets the site's card.
const indexTemplate=(()=>{
  try{return fs.readFileSync(path.join(frontendPath,'index.html'),'utf8')}
  catch(e){console.error('Could not read index.html for the share tags:',e.message);return ''}
})();

const escAttr=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/\s+/g,' ').trim();

function shareTags(o){
  const t=escAttr(o.title),d=escAttr(o.description),u=escAttr(o.url),i=escAttr(o.image);
  return '<meta property="og:type" content="website"/>\n'
  +'<meta property="og:site_name" content="امتحني شكرا"/>\n'
  +'<meta property="og:locale" content="en_US"/>\n'
  +'<meta property="og:locale:alternate" content="ar_EG"/>\n'
  +'<meta property="og:title" content="'+t+'"/>\n'
  +'<meta property="og:description" content="'+d+'"/>\n'
  +'<meta property="og:url" content="'+u+'"/>\n'
  +'<meta property="og:image" content="'+i+'"/>\n'
  +'<meta property="og:image:type" content="image/png"/>\n'
  +(o.imageWidth?'<meta property="og:image:width" content="'+escAttr(o.imageWidth)+'"/>\n<meta property="og:image:height" content="'+escAttr(o.imageHeight||o.imageWidth)+'"/>\n':'')
  +'<meta property="og:image:alt" content="'+t+'"/>\n'
  +'<meta name="twitter:card" content="summary"/>\n'
  +'<meta name="twitter:title" content="'+t+'"/>\n'
  +'<meta name="twitter:description" content="'+d+'"/>\n'
  +'<meta name="twitter:image" content="'+i+'"/>\n'
  +'<link rel="canonical" href="'+u+'"/>\n'
  +(o.jsonLd?'<script type="application/ld+json">'+o.jsonLd+'</script>\n':'');
}

// The site's own head lives in frontend/index.html: title, description, canonical,
// Open Graph, Twitter and the JSON-LD graph. A shared exam link needs its own card,
// so a route that supplies tags takes the template's copies out first instead of
// leaving the page with two og:titles, where the generic one could win.
const ROUTE_OWNED_HEAD=[
  /<meta\s+property="og:[^"]*"[^>]*>\s*/gi,
  /<meta\s+name="twitter:[^"]*"[^>]*>\s*/gi,
  /<link\s+rel="canonical"[^>]*>\s*/gi
];

function taggedPage(tags,title){
  if(!indexTemplate)return null;
  const headEnd=indexTemplate.indexOf('</head>');
  if(headEnd<0)return null;
  let head=indexTemplate.slice(0,headEnd);
  for(const re of ROUTE_OWNED_HEAD)head=head.replace(re,'');
  let html=head+tags+indexTemplate.slice(headEnd);
  if(title)html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>'+escAttr(title)+'</title>');
  return html;
}

const publicBase=req=>(process.env.PUBLIC_BASE_URL||`${req.protocol}://${req.get('host')}`).replace(/\/+$/,'');

// The home page and every in-app route serve index.html unchanged: the head in that
// file already names the site, its canonical URL and its structured data.
function sendSiteCard(req,res){
  res.set('Cache-Control','public, max-age=300');
  res.sendFile(path.join(frontendPath,'index.html'));
}

app.get('/e/:code',async(req,res)=>{
  const code=String(req.params.code||'').trim().toUpperCase();
  const base=publicBase(req);
  const url=`${base}/e/${encodeURIComponent(code)}`;
  let exam=null;
  try{
    const [rows]=await q(`SELECT e.title,e.description,e.duration_minutes,
      (SELECT COUNT(*) FROM exam_questions qq WHERE qq.exam_id=e.id) question_count
      FROM exams e WHERE e.code=? LIMIT 1`,[code]);
    exam=rows[0]||null;
  }catch(e){console.error('Could not read the exam for its share card:',e.message)}
  if(!exam)return sendSiteCard(req,res);
  const questions=Number(exam.question_count||0),minutes=Number(exam.duration_minutes||0);
  // Arabic counts change shape at one, two, three and eleven, so the fallback
  // sentence uses the right word rather than a bare number.
  const arCount=(n,one,two,few,many)=>n===1?one:n===2?two:(n>=3&&n<=10?n+' '+few:n+' '+many);
  const facts=[];
  if(questions)facts.push(arCount(questions,'سؤال واحد','سؤالين','أسئلة','سؤال'));
  if(minutes)facts.push(arCount(minutes,'دقيقة واحدة','دقيقتين','دقايق','دقيقة'));
  const own=String(exam.description||'').trim().replace(/\s+/g,' ').slice(0,150);
  const description=own||('امتحان على امتحني شكرا'+(facts.length?' · '+facts.join(' · '):'')+'. افتح اللينك وابدأ.');
  const title=String(exam.title||code).trim();
  const pageTitle=title+' · امتحني شكرا';
  // The page says what it is and points back at the site's own entity, so a search
  // engine ties the exam to the platform instead of meeting a stray page.
  const jsonLd=JSON.stringify({
    '@context':'https://schema.org',
    '@type':'WebPage',
    name:pageTitle,
    description,
    url,
    inLanguage:'ar',
    isPartOf:{'@id':base+'/#website'},
    mainEntity:{
      '@type':'Quiz',
      name:title,
      ...(questions?{numberOfQuestions:questions}:{}),
      ...(minutes?{timeRequired:'PT'+minutes+'M'}:{})
    }
  });
  const html=taggedPage(shareTags({
    title:pageTitle,
    description,
    url,
    image:`${base}/api/public/exams/${encodeURIComponent(code)}/qr.png`,
    jsonLd
  }),pageTitle);
  if(!html)return sendSiteCard(req,res);
  res.set('Content-Type','text/html; charset=utf-8');
  res.set('Cache-Control','public, max-age=60');
  res.send(html);
});

// The home page and every other client route get the site's card, so a link to
// the site itself previews too and not only an exam link.
app.get('/',sendSiteCard);

// The developers page is a real page of the site, so it carries its own title,
// description and canonical instead of the home page's. Same client, same look.
app.get('/developers',(req,res)=>{
  const base=publicBase(req);
  const pageTitle='المطورون · Developers · امتحني شكرا';
  const description='فريق تطوير امتحني شكرا: مين بنى المنصة، والتقنيات اللي شغالة عليها.';
  const html=taggedPage(shareTags({
    title:pageTitle,
    description,
    url:base+'/developers',
    image:`${base}/assets/icon-1024.png`
  }),pageTitle);
  if(!html)return sendSiteCard(req,res);
  res.set('Content-Type','text/html; charset=utf-8');
  res.set('Cache-Control','public, max-age=300');
  res.send(html);
});

// The sitemap is built from what actually exists: the site's own public pages,
// plus every exam that is not a draft and has not ended yet. Its own file in
// frontend/ went stale the moment an exam was created, so it is generated here.
const SITEMAP_PAGES=[
  {path:'/',changefreq:'daily',priority:'1.0'},
  {path:'/about.html',changefreq:'monthly',priority:'0.6'},
  {path:'/developers',changefreq:'monthly',priority:'0.4'}
];
const xmlEscape=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
app.get('/sitemap.xml',async(req,res)=>{
  const base=publicBase(req);
  const today=new Date().toISOString().slice(0,10);
  const urls=SITEMAP_PAGES.map(p=>({loc:base+p.path,lastmod:today,changefreq:p.changefreq,priority:p.priority}));
  try{
    const [rows]=await q("SELECT code FROM exams WHERE status<>'DRAFT' AND code IS NOT NULL AND code<>'' AND (ends_at_ms IS NULL OR ends_at_ms > ?) ORDER BY id DESC LIMIT 200",[Date.now()]);
    for(const row of rows){
      const code=String(row.code||'').trim().toUpperCase();
      if(!code)continue;
      urls.push({loc:base+'/e/'+encodeURIComponent(code),lastmod:today,changefreq:'weekly',priority:'0.7'});
    }
  }catch(e){console.error('Could not list the exams for the sitemap:',e.message)}
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    +urls.map(u=>'  <url>\n    <loc>'+xmlEscape(u.loc)+'</loc>\n    <lastmod>'+u.lastmod+'</lastmod>\n    <changefreq>'+u.changefreq+'</changefreq>\n    <priority>'+u.priority+'</priority>\n  </url>').join('\n')
    +'\n</urlset>\n';
  res.set('Content-Type','application/xml; charset=utf-8');
  res.set('Cache-Control','public, max-age=600');
  res.send(xml);
});

app.use('/frontend', express.static(frontendPath, { extensions: ['html'] }));
app.use(express.static(frontendPath, { extensions: ['html'] }));

// The pages the client actually routes to. Anything else is a real 404: answering
// an unknown address with the home page at status 200 made every wrong link, and
// every probe, look like a live page to a crawler.
const APP_ROUTES=new Set(['/','/join','/reset-password','/exam','/results','/report-bug','/suggestions','/developers','/admin','/settings','/admin/accounts','/admin/exams','/admin/submissions','/admin/activity','/admin/reports','/admin/suggestions','/admin/developers','/admin/whatsapp','/admin/visitors','/admin/developer-visits','/admin/whatsapp-messages','/exam-logs','/exam/builder']);

// The examiner's own pages need an account. A visitor with no session who opens one
// of these links gets the site's sign-in page with 401 instead of an empty "my
// exams" screen. The public exam link /e/<code> is not in this set on purpose: a
// student opens the link and sits the exam without an account, which is what the
// site promises.
const ACCOUNT_ROUTES=new Set(['/exam','/results','/exam-logs']);
const signinTemplate=(()=>{
  try{return fs.readFileSync(path.join(frontendPath,'signin.html'),'utf8')}
  catch(e){console.error('Could not read signin.html:',e.message);return ''}
})();
async function accountPageStatus(req){
  if(!req.session||!req.session.userId)return 401;
  try{
    const [rows]=await q('SELECT session_version,status FROM users WHERE id=? LIMIT 1',[req.session.userId]);
    if(!rows[0]||rows[0].status!=='ACTIVE'||Number(rows[0].session_version)!==Number(req.session.sessionVersion||0))return 401;
    return 0;
  }catch(e){console.error('Account page check failed:',e.message);return 401;}
}

// /admin belongs to an account, not to the public. A page there is answered only
// for the super admin; everyone else gets the site's own permission page with the
// status that matches, 401 when nobody is signed in and 403 when the account is
// signed in but is not the admin. The app behind those addresses is never handed
// to someone who cannot use it, and the API behind it answers 401/403 on its own.
async function adminPageStatus(req){
  if(!req.session||!req.session.userId)return 401;
  try{
    const [rows]=await q('SELECT is_super_admin,status FROM users WHERE id=? LIMIT 1',[req.session.userId]);
    if(!rows[0]||rows[0].status!=='ACTIVE')return 401;
    return Number(rows[0].is_super_admin)===1?0:403;
  }catch(e){console.error('Admin page check failed:',e.message);return 403;}
}

app.get(/^(?!\/api(?:\/|$)).*/, async (req, res) => {
  if(req.path==='/index.html')return res.sendFile(path.join(frontendPath, 'index.html'));
  // A path that names a file (it ends in an extension) and matched nothing above
  // is not a page of this app. Answering it with the home page made every probe,
  // /.env included, look like a live 200.
  const looksLikeFile=/\.[a-z0-9]{1,8}$/i.test(req.path)||req.path.split('/').some(part=>part.startsWith('.'));
  if(looksLikeFile)return res.status(404).type('text/plain').send('Not found');
  const route=req.path.replace(/\/+$/,'')||'/';
  // An address that is not a page of this app gets the site's own 404, with the
  // status to match, so a visitor who mistyped a link lands somewhere that looks
  // like the site and offers a way back.
  if(!APP_ROUTES.has(route))return res.status(404).sendFile(path.join(frontendPath,'404.html'));
  if(ACCOUNT_ROUTES.has(route)){
    const denied=await accountPageStatus(req);
    if(denied){
      res.set('Cache-Control','private, no-store').type('html');
      return res.status(denied).send(signinTemplate.replace(/next=%2Fexam/g,'next='+encodeURIComponent(route)));
    }
  }
  if(route==='/admin'||route.startsWith('/admin/')){
    const denied=await adminPageStatus(req);
    if(denied){
      res.set('Cache-Control','private, no-store');
      return res.status(denied).sendFile(path.join(frontendPath,'403.html'));
    }
  }
  return sendSiteCard(req,res);
});

// Columns the per-question exam mode needs. Added in place so an existing
// database keeps working without a manual migration.
async function ensureExamModeSchema(){
  const columnsOf=async(table)=>{
    try{const [rows]=await q('SHOW COLUMNS FROM '+table);return new Set(rows.map(r=>String(r.Field)))}catch(e){return new Set()}
  };
  try{
    const examCols=await columnsOf('exams');
    if(!examCols.has('mode'))await q("ALTER TABLE exams ADD COLUMN mode ENUM('NORMAL','PER_QUESTION') NOT NULL DEFAULT 'NORMAL'");
    const questionCols=await columnsOf('exam_questions');
    if(!questionCols.has('time_limit_seconds'))await q('ALTER TABLE exam_questions ADD COLUMN time_limit_seconds SMALLINT UNSIGNED NULL');
    const attemptCols=await columnsOf('exam_attempts');
    if(!attemptCols.has('current_index'))await q('ALTER TABLE exam_attempts ADD COLUMN current_index INT NOT NULL DEFAULT 0');
    if(!attemptCols.has('question_started_ms'))await q('ALTER TABLE exam_attempts ADD COLUMN question_started_ms BIGINT UNSIGNED NULL');
    console.log('Per-question exam mode schema ready');
  }catch(e){console.error('Per-question exam mode migration failed:',e.message)}
}

configureWhatsApp({ query: q });

// Someone pressed "لم أطلب الكود" on a WhatsApp code message. Either the code went
// to the wrong number or somebody is trying to open or reset an account that is not
// theirs, so this does three real things and not just a friendly reply:
//   1. opens a support ticket, which lands in Admin Center -> Reports as OPEN
//   2. closes every session already open on that account (session_version + 1),
//      so anyone signed in as that person is signed out at once
//   3. leaves a notification for the account and a line in the activity log
onCodeNotRequested(async ({ phone, purpose }) => {
  const clean = String(phone || '').replace(/[^0-9]/g, '');
  if (!clean) return;
  const [rows] = await q('SELECT id,display_name,username,role FROM users WHERE phone=? LIMIT 1', [clean]);
  const user = rows[0] || null;
  const label = user ? (user.display_name || user.username || ('+' + clean)) : ('+' + clean);
  const when = new Date().toISOString();
  const description = 'لم يطلب صاحب الرقم كود التحقق'
    + '\nPhone: +' + clean
    + '\nPurpose: ' + (purpose || 'SIGNUP')
    + '\nAccount: ' + (user ? ('#' + user.id + ' ' + label) : 'no account on this number yet')
    + '\nOpen sessions closed: ' + (user ? 'yes' : 'no account yet')
    + '\nPressed the button in WhatsApp at ' + when;
  await q('INSERT INTO bug_reports(user_id,reporter_name,reporter_role,description,status) VALUES(?,?,?,?,?)',
    [user ? user.id : null, label, user ? String(user.role || 'STUDENT') : 'GUEST', description, 'OPEN']);
  if (user) {
    await q('UPDATE users SET session_version=session_version+1 WHERE id=?', [user.id]);
    await q('INSERT INTO notifications(user_id,title,body) VALUES(?,?,?)', [
      user.id,
      'تم تفعيل الحماية على حسابك',
      'لو حد طلب كود تحقق على رقمك، اتقفلت كل الجلسات المفتوحة على حسابك. لو مش انت اللي طلبته، غيّر كلمة السر وفريق الدعم هيتواصل معاك.'
    ]).catch(() => {});
  }
  await q('INSERT INTO activity_logs(actor_user_id,action,entity_type,entity_id) VALUES(?,?,?,?)',
    [user ? user.id : null, 'CODE_NOT_REQUESTED', 'user', user ? user.id : null]).catch(() => {});
  try { pushGlobalEvent('data-changed', { path: '/api/admin/reports', method: 'GET' }); } catch (e) {}
  console.log('[whatsapp] "not requested" pressed for +' + clean + ' (' + (purpose || 'SIGNUP') + ')');
});
ensureBaseSchema().then(()=>ensurePermissionSchema()).then(()=>migratePushDefaultOff()).then(()=>ensureExamModeSchema()).then(()=>ensureSchema(pool)).catch(e=>console.error('[schema] account migration failed:',e.message)).then(()=>app.listen(PORT,()=>{
  console.log('امتحني شكرا backend + frontend listening on '+PORT);
  console.log('WhatsApp provider: '+providerName()+(isConfigured()?'':' (not configured)'));
  startWhatsApp().catch(e=>console.error('[whatsapp] start failed:',e.message));
})).catch(e=>{console.error('Startup schema/migration failed:',e);process.exit(1)});