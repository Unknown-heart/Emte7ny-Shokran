import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import MySQLStoreFactory from 'express-mysql-session';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import mysql from 'mysql2/promise';
import multer from 'multer';
import webpush from 'web-push';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
if (process.env.NODE_ENV === 'production' && (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32)) {
  throw new Error('SESSION_SECRET must be set to at least 32 characters in production');
}
const PORT = Number(process.env.PORT || 3000);

const mysqlUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
const pool = mysqlUrl
  ? mysql.createPool({ uri: mysqlUrl, charset: 'utf8mb4' })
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
    sameSite: process.env.FRONTEND_URL ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 30
  }
}));

const q = (sql, args = []) => pool.execute(sql, args);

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
  const defaults={chat_messages:1,class_chat_messages:1,class_chat_reply:1,teacher_chat_messages:1,teacher_chat_reply:1,exam_notifications:1,exam_results:1,announcement_notifications:1,assignment_notifications:1,resource_notifications:1,system_notifications:1,push_enabled:0};
  if(!userId)return defaults;
  try{
    await q("CREATE TABLE IF NOT EXISTS notification_settings(user_id BIGINT UNSIGNED PRIMARY KEY,chat_messages TINYINT(1) NOT NULL DEFAULT 1,class_chat_messages TINYINT(1) NOT NULL DEFAULT 1,class_chat_reply TINYINT(1) NOT NULL DEFAULT 1,teacher_chat_messages TINYINT(1) NOT NULL DEFAULT 1,teacher_chat_reply TINYINT(1) NOT NULL DEFAULT 1,exam_notifications TINYINT(1) NOT NULL DEFAULT 1,exam_results TINYINT(1) NOT NULL DEFAULT 1,announcement_notifications TINYINT(1) NOT NULL DEFAULT 1,assignment_notifications TINYINT(1) NOT NULL DEFAULT 1,resource_notifications TINYINT(1) NOT NULL DEFAULT 1,system_notifications TINYINT(1) NOT NULL DEFAULT 1,push_enabled TINYINT(1) NOT NULL DEFAULT 0,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    const [chatSettingCol]=await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='notification_settings' AND COLUMN_NAME='chat_messages' LIMIT 1");
    if(!chatSettingCol.length) await q("ALTER TABLE notification_settings ADD COLUMN chat_messages TINYINT(1) NOT NULL DEFAULT 1 AFTER teacher_chat_reply");
    await q('INSERT INTO notification_settings(user_id) VALUES(?) ON DUPLICATE KEY UPDATE user_id=user_id',[userId]);
    for(const [name,def] of Object.entries({class_chat_messages:1,teacher_chat_messages:1,exam_results:1,resource_notifications:1})){
      const [col]=await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='notification_settings' AND COLUMN_NAME=? LIMIT 1",[name]);
      if(!col.length) await q("ALTER TABLE notification_settings ADD COLUMN "+name+" TINYINT(1) NOT NULL DEFAULT "+def);
    }
    const [rows]=await q('SELECT chat_messages,class_chat_messages,class_chat_reply,teacher_chat_messages,teacher_chat_reply,exam_notifications,exam_results,announcement_notifications,assignment_notifications,resource_notifications,system_notifications,push_enabled FROM notification_settings WHERE user_id=? LIMIT 1',[userId]);
    return rows[0]||defaults;
  }catch(e){
    console.error('Notification settings bootstrap failed:',e.message);
    return defaults;
  }
}
async function sendPushToUser(userId,{title='B4 Class — Test Notification',body='If you can see this, device Push Notifications are working ✓',url='/?view=settings',type='system'}={}){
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
async function assertTeacherOwner(req, table, id) {
  const [actor]=await q('SELECT role FROM users WHERE id=? LIMIT 1',[req.session.userId]);
  if(actor[0]?.role!=='TEACHER') return;
  const [rows]=await q(`SELECT created_by FROM ${table} WHERE id=? LIMIT 1`,[id]);
  if(!rows[0]||Number(rows[0].created_by)!==Number(req.session.userId)) throw Object.assign(new Error('Teachers can only manage their own content'),{statusCode:403});
}

const PERMISSION_DEFS = [
  ['MANAGE_ADMINS','Manage admins'],
  ['MANAGE_ACCOUNTS','Manage accounts'],
  ['MANAGE_KEYS','Manage activation keys'],
  ['MANAGE_TEACHERS','Manage teachers'],
  ['MANAGE_STUDENTS','Manage students'],
  ['MANAGE_ROLES','Manage roles'],
  ['MANAGE_PERMISSIONS','Manage permissions'],
  ['VIEW_ADMIN_CENTER','View Admin Center'],
  ['MANAGE_SUBJECTS','Manage subjects'],
  ['MANAGE_SCHEDULE','Manage schedule'],
  ['MANAGE_ASSIGNMENTS','Manage assignments'],
  ['MANAGE_RESOURCES','Manage resources'],
  ['MANAGE_EXAMS','Manage exams'],
  ['MANAGE_ATTENDANCE','Manage attendance'],
  ['MANAGE_ANNOUNCEMENTS','Manage announcements'],
  ['MANAGE_CHAT','Moderate chat'],
  ['VIEW_LOGS','View security/activity logs'],
  ['USE_AI','Use B4 AI'],
  ['VIEW_CLASS','View class'],
  ['MANAGE_BADGES','Manage badges'],
  ['MANAGE_DEVELOPERS','Manage developers'],
  ['MANAGE_REPORTS','Manage Bug Reports'],
  ['MANAGE_TEACHER_CHAT','Teacher chat'],
  ['MANAGE_ANALYTICS','View attendance analytics'],
  ['MANAGE_SITE','Manage Site'],
  ['ADMINISTRATOR','Administrator']
];

async function ensurePermissionSchema() {
  await q("CREATE TABLE IF NOT EXISTS b4_account_link_tokens(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id BIGINT UNSIGNED NOT NULL,token_hash CHAR(64) NOT NULL UNIQUE,expires_at DATETIME NOT NULL,used_at DATETIME NULL,created_by BIGINT UNSIGNED NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,FOREIGN KEY(created_by) REFERENCES users(id) ON DELETE CASCADE,INDEX idx_account_link_expiry(expires_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  await q("CREATE TABLE IF NOT EXISTS exam_security_events(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,attempt_id BIGINT UNSIGNED NOT NULL,exam_id BIGINT UNSIGNED NOT NULL,user_id BIGINT UNSIGNED NOT NULL,event_type VARCHAR(40) NOT NULL,source VARCHAR(60) NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,INDEX idx_exam_security_attempt(attempt_id,event_type,created_at),INDEX idx_exam_security_exam(exam_id,created_at),FOREIGN KEY(attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE,FOREIGN KEY(exam_id) REFERENCES exams(id) ON DELETE CASCADE,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  await q("CREATE TABLE IF NOT EXISTS b4_exam_drafts(user_id BIGINT UNSIGNED PRIMARY KEY,draft_json LONGTEXT NOT NULL,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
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
  const [studentAvatarCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='students' AND COLUMN_NAME='avatar_url' LIMIT 1");
  if (!studentAvatarCol.length) await q("ALTER TABLE students ADD COLUMN avatar_url VARCHAR(500) NULL");

  const [teacherAvatarCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='teachers' AND COLUMN_NAME='avatar_url' LIMIT 1");
  if (!teacherAvatarCol.length) await q("ALTER TABLE teachers ADD COLUMN avatar_url VARCHAR(500) NULL");

  const [sessionVersionCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND COLUMN_NAME='session_version' LIMIT 1");
  if (!sessionVersionCol.length) await q("ALTER TABLE users ADD COLUMN session_version INT NOT NULL DEFAULT 1");
  const [superFlagCol] = await q("SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='users' AND COLUMN_NAME='is_super_admin' LIMIT 1");
  if (!superFlagCol.length) await q("ALTER TABLE users ADD COLUMN is_super_admin TINYINT(1) NOT NULL DEFAULT 0 AFTER role");
  await q("UPDATE users SET is_super_admin=1, role='STUDENT' WHERE role='SUPER_ADMIN'");
  await q("UPDATE users SET role='STUDENT' WHERE role='ADMIN'");
  try {
    await q("DELETE FROM role_permissions WHERE role IN ('ADMIN','SUPER_ADMIN')");
    await q("ALTER TABLE role_permissions MODIFY role ENUM('STUDENT','TEACHER') NOT NULL");
  } catch(e) { /* Existing installations may already have the reduced enum. */ }
  try {
    await q("ALTER TABLE users MODIFY role ENUM('STUDENT','TEACHER') NOT NULL DEFAULT 'STUDENT'");
  } catch(e) { /* Existing installations can keep the legacy enum until their next schema migration. */ }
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

  const teacherPerms=['VIEW_CLASS','MANAGE_EXAMS','MANAGE_SUBJECTS'];
  for(const code of teacherPerms) await q("INSERT IGNORE INTO role_permissions(role,permission_id) SELECT 'TEACHER',id FROM permissions WHERE code=?",[code]);

  for(const code of ['VIEW_CLASS']) await q("INSERT IGNORE INTO role_permissions(role,permission_id) SELECT 'STUDENT',id FROM permissions WHERE code=?",[code]);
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
    `SELECT id,display_name,official_name,role,is_super_admin,status,student_id,teacher_id,avatar_url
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
    res.json({ ok: true, service: 'B4 backend', database: true });
  } catch (e) {
    console.error('Database health check failed:', e.message);
    res.status(500).json({ ok: false, database: false, error: 'Database connection failed' });
  }
});

async function getBootstrap(req) {
  const [students] = await q(`
    SELECT s.id,s.student_code,s.official_name,u.id user_id,
           COALESCE(u.display_name,s.display_name) display_name,COALESCE(u.avatar_url,s.avatar_url) avatar_url
    FROM students s
    LEFT JOIN users u ON u.student_id=s.id AND u.status='ACTIVE'
    WHERE s.class_name='B4'
    ORDER BY s.display_name
  `);
  const [teachers] = await q(`SELECT t.id,t.teacher_code,t.official_name,u.id user_id,COALESCE(u.display_name,t.display_name) display_name,COALESCE(u.avatar_url,t.avatar_url) avatar_url FROM teachers t LEFT JOIN users u ON u.teacher_id=t.id AND u.status='ACTIVE' WHERE t.class_name='B4' ORDER BY t.display_name`);
  const [subjects] = await q(`SELECT id,name,teacher_name,progress FROM subjects WHERE class_name='B4' ORDER BY name`);
  const [exams] = await q(`
    SELECT e.id,e.title,e.description,e.subject_id,e.created_by,DATE_FORMAT(e.created_at,'%Y-%m-%d %H:%i:%s') created_at,e.timer_started_ms,e.ends_at_ms,s.name subject_name,DATE_FORMAT(e.starts_at,'%Y-%m-%d %H:%i:%s') starts_at,DATE_FORMAT(e.ends_at,'%Y-%m-%d %H:%i:%s') ends_at,e.duration_minutes,
           ea.status attempt_status,ea.score attempt_score,ea.submitted_at attempt_submitted_at
    FROM exams e LEFT JOIN subjects s ON s.id=e.subject_id
    LEFT JOIN exam_attempts ea ON ea.exam_id=e.id AND ea.user_id=?
    WHERE e.class_name='B4' ORDER BY e.starts_at IS NULL,e.starts_at
  `,[req.session.userId ?? null]);
  const nowMs = Date.now();
  for (const exam of exams) {
    const startMs = Number(exam.timer_started_ms) || cairoEpoch(exam.timer_started_at || exam.created_at);
    const endMs = Number(exam.ends_at_ms) || cairoEpoch(exam.ends_at);
    exam.exam_start_ms = startMs;
    exam.start_ms = startMs;
    exam.end_ms = endMs;
    exam.status = endMs !== null && nowMs >= endMs ? 'CLOSED' : 'OPEN';
  }
  let notifications=[];
  if(req.session.userId) {
    [notifications]=await q(`
      SELECT id,type,entity_id,title,body,target_url,read_at,created_at FROM notifications
      WHERE user_id=? OR user_id IS NULL ORDER BY created_at DESC LIMIT 30
    `,[req.session.userId]);
  }
  if(!req.session.userId) return {students,teachers,subjects,exams:[],notifications:[]};
  return {server_now_ms:Date.now(),students,teachers,subjects,exams,notifications};
}

app.get('/api/notifications/settings',requireAuth,async(req,res)=>{
  const settings=await ensureNotificationSettings(req.session.userId);
  res.json({settings,vapidPublicKey:VAPID_READY?process.env.VAPID_PUBLIC_KEY:null});
});
app.patch('/api/notifications/settings',requireAuth,async(req,res)=>{
  try{
    const current=await ensureNotificationSettings(req.session.userId);
    const allowed=['chat_messages','class_chat_messages','class_chat_reply','teacher_chat_messages','teacher_chat_reply','exam_notifications','exam_results','announcement_notifications','assignment_notifications','resource_notifications','system_notifications','push_enabled'];
    const next={}; for(const key of allowed)next[key]=req.body?.[key]===undefined?Number(current[key])?1:0:(req.body[key]?1:0);
    await q('UPDATE notification_settings SET chat_messages=?,class_chat_messages=?,class_chat_reply=?,teacher_chat_messages=?,teacher_chat_reply=?,exam_notifications=?,exam_results=?,announcement_notifications=?,assignment_notifications=?,resource_notifications=?,system_notifications=?,push_enabled=? WHERE user_id=?',[next.chat_messages,next.class_chat_messages,next.class_chat_reply,next.teacher_chat_messages,next.teacher_chat_reply,next.exam_notifications,next.exam_results,next.announcement_notifications,next.assignment_notifications,next.resource_notifications,next.system_notifications,next.push_enabled,req.session.userId]);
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

app.post('/api/auth/login', async (req, res) => {
  const { login, password } = req.body || {};
  const [rows] = await q(
    `SELECT * FROM users WHERE LOWER(display_name)=LOWER(?) AND status='ACTIVE' LIMIT 1`,
    [login || '']
  );
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password || '', u.password_hash))) {
    return res.status(401).json({ error: 'Invalid login or password' });
  }
  req.session.userId = u.id;
  req.session.role = u.role;
  req.session.sessionVersion = Number(u.session_version||1);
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

app.get('/api/admin/permissions', requireAnyPermission(['MANAGE_PERMISSIONS','MANAGE_ROLES','MANAGE_ADMINS']), async (req,res)=>{
  const [permissions]=await q('SELECT id,code,label FROM permissions ORDER BY code');
  res.json({permissions});
});

app.get('/api/admin/users', requireAnyPermission(['MANAGE_ROLES','MANAGE_ADMINS']), async (req,res)=>{
  const [users]=await q('SELECT u.id,u.display_name,u.official_name,u.role,u.is_super_admin,u.status,u.student_id,u.teacher_id,s.student_code,t.teacher_code FROM users u LEFT JOIN students s ON s.id=u.student_id LEFT JOIN teachers t ON t.id=u.teacher_id ORDER BY u.display_name');
  const result=[];
  for(const u of users){
    const [direct]=await q('SELECT p.code FROM user_permissions up JOIN permissions p ON p.id=up.permission_id WHERE up.user_id=? ORDER BY p.code',[u.id]);
    result.push({...u,direct_permissions:direct.map(x=>x.code),effective_permissions:await getPermissionCodes(u.id)});
  }
  res.json({users:result});
});

app.put('/api/admin/users/:id/permissions', requireAnyPermission(['MANAGE_PERMISSIONS','MANAGE_ROLES','MANAGE_ADMINS']), async (req,res)=>{
  const targetId=Number(req.params.id);
  const codes=Array.isArray(req.body?.permissionCodes)
    ? [...new Set(req.body.permissionCodes.map(x=>String(x).trim()).filter(Boolean))]
    : [];
  if(!Number.isSafeInteger(targetId)) return res.status(400).json({error:'Invalid user id'});
  const [targetRows]=await q('SELECT id,role,is_super_admin,status FROM users WHERE id=? LIMIT 1',[targetId]);
  const target=targetRows[0];
  if(!target) return res.status(404).json({error:'User not found'});
  if(Number(target.is_super_admin)===1) return res.status(403).json({error:'Super Admin always has every permission'});

  // Validate against the canonical server-side permission catalog.
  const invalid=codes.filter(code=>!PERMISSION_DEFS.some(def=>def[0]===code));
  if(invalid.length) return res.status(400).json({error:'One or more permissions are invalid',invalid});

  // Self-heal older databases so every current permission exists.
  for(const [code,label] of PERMISSION_DEFS){
    await q('INSERT IGNORE INTO permissions(code,label) VALUES(?,?)',[code,label]);
  }

  // mysql2 does not expand an array passed to a single IN (?) placeholder.
  // Use one placeholder per code so the validation works correctly.
  const [valid]=codes.length
    ? await q('SELECT id,code FROM permissions WHERE code IN ('+codes.map(()=>'?').join(',')+')',[...codes])
    : [[]];
  const validCodes=new Set(valid.map(x=>x.code));
  if(valid.length!==codes.length || codes.some(code=>!validCodes.has(code))){
    return res.status(400).json({error:'One or more permissions are invalid',invalid:codes.filter(code=>!validCodes.has(code))});
  }
  await q('DELETE FROM user_permissions WHERE user_id=?',[targetId]);
  for(const p of valid) await q('INSERT INTO user_permissions(user_id,permission_id,granted_by) VALUES(?,?,?)',[targetId,p.id,req.session.userId]);
  await q('INSERT INTO security_logs(actor_user_id,action,details) VALUES(?,?,?)',[req.session.userId,'PERMISSIONS_UPDATED',JSON.stringify({target_user_id:targetId,permissions:codes})]);
  await audit(req,'PERMISSIONS_UPDATED','user',targetId,{permissions:codes});
  const effectivePermissions=await getPermissionCodes(targetId);
  pushUserEvent(targetId,'permissions-changed',{userId:targetId,permissions:effectivePermissions});
  res.json({ok:true,permissions:effectivePermissions});
});

app.patch('/api/admin/users/:id/role', requireAnyPermission(['MANAGE_ROLES','MANAGE_ACCOUNTS','MANAGE_ADMINS']), async (req,res)=>{
  const targetId=Number(req.params.id), role=String(req.body?.role||'').toUpperCase();
  const studentId=req.body?.studentId?Number(req.body.studentId):null;
  const teacherId=req.body?.teacherId?Number(req.body.teacherId):null;
  if(!Number.isSafeInteger(targetId)||!['STUDENT','TEACHER'].includes(role)) return res.status(400).json({error:'Role must be STUDENT or TEACHER'});
  const [target]=await q('SELECT id,role,is_super_admin FROM users WHERE id=? LIMIT 1',[targetId]);
  if(!target[0]) return res.status(404).json({error:'User not found'});
  if(Number(target[0].is_super_admin)===1) return res.status(403).json({error:'Super Admin is a system flag, not an assignable role'});
  if(role==='TEACHER'){
    if(!Number.isSafeInteger(teacherId)) return res.status(400).json({error:'Select the teacher profile to link to this account'});
    const [p]=await q("SELECT id FROM teachers WHERE id=? AND class_name='B4' LIMIT 1",[teacherId]);
    if(!p[0]) return res.status(400).json({error:'Teacher profile not found'});
    const [used]=await q('SELECT id FROM users WHERE teacher_id=? AND id<>? LIMIT 1',[teacherId,targetId]);
    if(used[0]) return res.status(400).json({error:'That teacher profile is already linked to another account'});
    await q('UPDATE users SET role=?,teacher_id=?,student_id=NULL WHERE id=?',['TEACHER',teacherId,targetId]);
  }else{
    if(!Number.isSafeInteger(studentId)) return res.status(400).json({error:'Select the student profile to link to this account'});
    const [p]=await q("SELECT id FROM students WHERE id=? AND class_name='B4' LIMIT 1",[studentId]);
    if(!p[0]) return res.status(400).json({error:'Student profile not found'});
    const [used]=await q('SELECT id FROM users WHERE student_id=? AND id<>? LIMIT 1',[studentId,targetId]);
    if(used[0]) return res.status(400).json({error:'That student profile is already linked to another account'});
    await q('UPDATE users SET role=?,student_id=?,teacher_id=NULL WHERE id=?',['STUDENT',studentId,targetId]);
  }
  await audit(req,'ROLE_UPDATED','user',targetId,{role,studentId,teacherId});
  res.json({ok:true,user:await userById(targetId)});
});

app.patch('/api/admin/users/:id/identity', requireAnyPermission(['MANAGE_ACCOUNTS','MANAGE_ROLES','MANAGE_ADMINS']), async (req,res)=>{
  const targetId=Number(req.params.id), type=String(req.body?.type||'').toUpperCase();
  const identityId=Number(req.body?.identityId);
  if(!Number.isSafeInteger(targetId)||!['STUDENT','TEACHER','NONE'].includes(type)) return res.status(400).json({error:'Invalid identity type'});
  const [target]=await q('SELECT id,is_super_admin FROM users WHERE id=? LIMIT 1',[targetId]);
  if(!target[0]) return res.status(404).json({error:'User not found'});
  if(type==='NONE'){
    await q('UPDATE users SET student_id=NULL,teacher_id=NULL WHERE id=?',[targetId]);
  }else if(type==='STUDENT'){
    if(!Number.isSafeInteger(identityId))return res.status(400).json({error:'Student profile is required'});
    const [p]=await q("SELECT id FROM students WHERE id=? AND class_name='B4' LIMIT 1",[identityId]);if(!p[0])return res.status(400).json({error:'Student profile not found'});
    const [used]=await q('SELECT id FROM users WHERE student_id=? AND id<>? LIMIT 1',[identityId,targetId]);if(used[0])return res.status(400).json({error:'That student profile is already linked to another account'});
    await q('UPDATE users SET student_id=?,teacher_id=NULL WHERE id=?',[identityId,targetId]);
  }else{
    if(!Number.isSafeInteger(identityId))return res.status(400).json({error:'Teacher profile is required'});
    const [p]=await q("SELECT id FROM teachers WHERE id=? AND class_name='B4' LIMIT 1",[identityId]);if(!p[0])return res.status(400).json({error:'Teacher profile not found'});
    const [used]=await q('SELECT id FROM users WHERE teacher_id=? AND id<>? LIMIT 1',[identityId,targetId]);if(used[0])return res.status(400).json({error:'That teacher profile is already linked to another account'});
    await q('UPDATE users SET teacher_id=?,student_id=NULL WHERE id=?',[identityId,targetId]);
  }
  await audit(req,'IDENTITY_LINK_UPDATED','user',targetId,{type,identityId:type==='NONE'?null:identityId});
  res.json({ok:true,user:await userById(targetId)});
});

app.post('/api/admin/teachers',requirePermission('MANAGE_TEACHERS'),async(req,res)=>{
  const {teacherCode,officialName,displayName}=req.body||{};if(!teacherCode||!officialName||!displayName)return res.status(400).json({error:'Teacher code, official name and display name are required'});
  try{const [r]=await q("INSERT INTO teachers(teacher_code,official_name,display_name,class_name) VALUES(?,?,?,'B4')",[teacherCode.trim(),officialName.trim(),displayName.trim()]);await audit(req,'TEACHER_CREATED','teacher',r.insertId,{teacherCode:teacherCode.trim()});res.json({ok:true,id:r.insertId});}catch(e){res.status(400).json({error:e.code==='ER_DUP_ENTRY'?'Teacher code already exists':e.message});}
});
app.patch('/api/admin/teachers/:id',requirePermission('MANAGE_TEACHERS'),async(req,res)=>{const id=Number(req.params.id),{teacherCode,officialName,displayName}=req.body||{};if(!teacherCode||!officialName||!displayName)return res.status(400).json({error:'Teacher code, official name and display name are required'});try{const [r]=await q("UPDATE teachers SET teacher_code=?,official_name=?,display_name=? WHERE id=? AND class_name='B4'",[String(teacherCode).trim(),String(officialName).trim(),String(displayName).trim(),id]);if(!r.affectedRows)return res.status(404).json({error:'Teacher not found'});await audit(req,'TEACHER_UPDATED','teacher',id);res.json({ok:true});}catch(e){res.status(400).json({error:e.code==='ER_DUP_ENTRY'?'Teacher code already exists':e.message})}});
app.delete('/api/admin/teachers/:id',requirePermission('MANAGE_TEACHERS'),async(req,res)=>{const id=Number(req.params.id);const [r]=await q("DELETE FROM teachers WHERE id=? AND class_name='B4'",[id]);if(!r.affectedRows)return res.status(404).json({error:'Teacher not found'});await audit(req,'TEACHER_DELETED','teacher',id);res.json({ok:true});});
app.post('/api/admin/subjects',requirePermission('MANAGE_SUBJECTS'),async(req,res)=>{
  const {name,teacherName='',progress=0}=req.body||{};if(!name?.trim())return res.status(400).json({error:'Subject name is required'});
  try{const [r]=await q("INSERT INTO subjects(name,class_name,teacher_name,progress) VALUES(?,'B4',?,?)",[name.trim(),String(teacherName||'').trim()||null,Math.max(0,Math.min(100,Number(progress)||0))]);await audit(req,'SUBJECT_CREATED','subject',r.insertId,{name:name.trim()});res.json({ok:true,id:r.insertId});}catch(e){res.status(400).json({error:e.code==='ER_DUP_ENTRY'?'Subject already exists':e.message});}
});
app.patch('/api/admin/subjects/:id',requirePermission('MANAGE_SUBJECTS'),async(req,res)=>{const id=Number(req.params.id),{name,teacherName='',progress=0}=req.body||{};const [r]=await q("UPDATE subjects SET name=?,teacher_name=?,progress=? WHERE id=? AND class_name='B4'",[String(name||'').trim(),String(teacherName||'').trim()||null,Math.max(0,Math.min(100,Number(progress)||0)),id]);if(!r.affectedRows)return res.status(404).json({error:'Subject not found'});await audit(req,'SUBJECT_UPDATED','subject',id);res.json({ok:true});});
app.delete('/api/admin/subjects/:id',requirePermission('MANAGE_SUBJECTS'),async(req,res)=>{const id=Number(req.params.id),[r]=await q("DELETE FROM subjects WHERE id=? AND class_name='B4'",[id]);if(!r.affectedRows)return res.status(404).json({error:'Subject not found'});await audit(req,'SUBJECT_DELETED','subject',id);res.json({ok:true});});

app.get('/api/admin/people', requireAnyPermission(['MANAGE_ACCOUNTS','MANAGE_ADMINS','MANAGE_STUDENTS','MANAGE_TEACHERS','MANAGE_KEYS']), async (req,res) => {
  const [students] = await q(`SELECT id,student_code,official_name,display_name,avatar_url FROM students WHERE class_name='B4' ORDER BY display_name`);
  const [teachers] = await q(`SELECT id,teacher_code,official_name,display_name,avatar_url FROM teachers WHERE class_name='B4' ORDER BY display_name`);
  res.json({ students, teachers });
});

app.post('/api/admin/students', requirePermission('MANAGE_STUDENTS'), async (req,res) => {
  const { studentCode, officialName, displayName, specialization='Telecommunication' } = req.body || {};
  if (!studentCode || !officialName || !displayName) return res.status(400).json({error:'Student code, official name and display name are required'});
  try {
    const [r] = await q(`INSERT INTO students(student_code,official_name,display_name,class_name,specialization) VALUES(?,?,?,'B4',?)`,
      [studentCode.trim(),officialName.trim(),displayName.trim(),specialization.trim()]);
    await q(`INSERT INTO activity_logs(actor_user_id,action,entity_type,entity_id,details) VALUES(?,?,?,?,?)`,
      [req.session.userId,'STUDENT_CREATED','student',r.insertId,studentCode.trim()]);
    res.json({ok:true,id:r.insertId});
  } catch(e) {
    res.status(400).json({error:e.code==='ER_DUP_ENTRY'?'Student code already exists':e.message});
  }
});
app.patch('/api/admin/students/:id',requirePermission('MANAGE_STUDENTS'),async(req,res)=>{const id=Number(req.params.id),{studentCode,officialName,displayName}=req.body||{};if(!studentCode||!officialName||!displayName)return res.status(400).json({error:'Student code, official name and display name are required'});try{const [r]=await q("UPDATE students SET student_code=?,official_name=?,display_name=? WHERE id=? AND class_name='B4'",[String(studentCode).trim(),String(officialName).trim(),String(displayName).trim(),id]);if(!r.affectedRows)return res.status(404).json({error:'Student not found'});await audit(req,'STUDENT_UPDATED','student',id);res.json({ok:true});}catch(e){res.status(400).json({error:e.code==='ER_DUP_ENTRY'?'Student code already exists':e.message})}});

app.delete('/api/admin/students/:id',requirePermission('MANAGE_STUDENTS'),async(req,res)=>{const id=Number(req.params.id);const [r]=await q("DELETE FROM students WHERE id=? AND class_name='B4'",[id]);if(!r.affectedRows)return res.status(404).json({error:'Student not found'});await audit(req,'STUDENT_DELETED','student',id);res.json({ok:true});});
app.get('/api/profile-images/:type/:id',async(req,res)=>{const type=String(req.params.type),id=Number(req.params.id);if(!['user','student','teacher'].includes(type)||!Number.isSafeInteger(id))return res.status(400).end();const [r]=await q('SELECT mime_type,data FROM profile_images WHERE entity_type=? AND entity_id=? LIMIT 1',[type,id]);if(!r[0])return res.status(404).end();res.setHeader('Content-Type',r[0].mime_type);res.setHeader('Cache-Control','public,max-age=300');res.send(r[0].data);});
app.patch('/api/admin/exams/:id',requirePermission('MANAGE_EXAMS'),async(req,res)=>{const id=Number(req.params.id);try{await assertTeacherOwner(req,'exams',id)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}const {title,description='',subjectId=null,startsAt=null,endsAt=null,durationMinutes=null,questions=[]}=req.body||{};if(!title?.trim()||!Array.isArray(questions)||!questions.length)return res.status(400).json({error:'Exam title and questions are required'});if(startsAt&&endsAt&&new Date(endsAt)<=new Date(startsAt))return res.status(400).json({error:'Deadline must be after start time'});const conn=await pool.getConnection();try{await conn.beginTransaction();const startMs=Date.now(),endMs=cairoEpoch(endsAt);if(endsAt&&!Number.isFinite(endMs))throw new Error('Invalid deadline');if(endMs!==null&&endMs<=startMs)throw new Error('Deadline must be after the current time');const [r]=await conn.execute("UPDATE exams SET title=?,description=?,subject_id=?,starts_at=?,ends_at=?,timer_started_ms=?,ends_at_ms=?,timer_started_at=CURRENT_TIMESTAMP,duration_minutes=? WHERE id=? AND class_name='B4'",[title.trim(),String(description||'').trim(),subjectId||null,startsAt||null,endsAt||null,startMs,endMs,durationMinutes?Number(durationMinutes):null,id]);if(!r.affectedRows)throw new Error('Exam not found');const [existingRows]=await conn.execute('SELECT id FROM exam_questions WHERE exam_id=?',[id]);const existingIds=new Set(existingRows.map(row=>Number(row.id)));const submittedIds=new Set();let inserted=0;for(let i=0;i<questions.length;i++){const qn=questions[i],text=String(qn.questionText||'').trim();if(!text)continue;const type=['MCQ','TRUE_FALSE','SHORT','LONG'].includes(qn.questionType)?qn.questionType:'MCQ';const opts=type==='MCQ'?(Array.isArray(qn.options)?qn.options.map(v=>String(v||'').trim()).filter(Boolean).slice(0,8):[]):null;if(type==='MCQ'&&(!opts||opts.length<2))throw new Error('MCQ needs at least two options');const rawCorrect=String(qn.correctAnswer??'').trim().toUpperCase();const correct=type==='MCQ'?String(qn.correctAnswer||'').trim():(type==='TRUE_FALSE'?rawCorrect:null);if(type==='TRUE_FALSE'&&!['TRUE','FALSE'].includes(correct))throw new Error('True/False questions must have TRUE or FALSE as the correct answer');if(type==='MCQ'&&!opts.includes(correct))throw new Error('Correct answer must be one of the MCQ options');const values=[text,type,opts?JSON.stringify(opts):null,correct,Math.max(.5,Number(qn.points)||1),inserted++];const questionId=Number(qn.id||0);if(questionId){if(!existingIds.has(questionId)||submittedIds.has(questionId))throw new Error('Invalid or duplicate question id. Reload the exam and try again.');submittedIds.add(questionId);await conn.execute('UPDATE exam_questions SET question_text=?,question_type=?,options_json=?,correct_answer=?,points=?,sort_order=? WHERE id=? AND exam_id=?',[...values,questionId,id]);}else{const [created]=await conn.execute('INSERT INTO exam_questions(exam_id,question_text,question_type,options_json,correct_answer,points,sort_order) VALUES(?,?,?,?,?,?,?)',[id,...values]);submittedIds.add(Number(created.insertId));}}if(!inserted)throw new Error('Add at least one valid question');const removedIds=[...existingIds].filter(questionId=>!submittedIds.has(questionId));if(removedIds.length){const placeholders=removedIds.map(()=>'?').join(',');const [answered]=await conn.execute('SELECT DISTINCT question_id FROM exam_answers WHERE question_id IN ('+placeholders+')',[...removedIds]);if(answered.length)throw new Error('Some removed questions already have student answers. Keep those questions in the exam to preserve submissions.');await conn.execute('DELETE FROM exam_questions WHERE exam_id=? AND id IN ('+placeholders+')',[id,...removedIds]);}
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
app.delete('/api/admin/exams/:id',requirePermission('MANAGE_EXAMS'),async(req,res)=>{const id=Number(req.params.id);try{await assertTeacherOwner(req,'exams',id)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}const [r]=await q("DELETE FROM exams WHERE id=? AND class_name='B4'",[id]);if(!r.affectedRows)return res.status(404).json({error:'Exam not found'});await audit(req,'EXAM_DELETED','exam',id);pushGlobalEvent('data-changed',{path:'/api/admin/exams/'+id,method:'DELETE',examId:id});res.json({ok:true});});
app.get('/api/teacher/exam-logs',requirePermission('MANAGE_EXAMS'),async(req,res)=>{try{const [actor]=await q('SELECT role,is_super_admin FROM users WHERE id=? LIMIT 1',[req.session.userId]);const isSuper=Number(actor[0]?.is_super_admin)===1;if(actor[0]?.role!=='TEACHER'&&!isSuper)return res.status(403).json({error:'Teacher access required'});const where=isSuper?'(l.action LIKE \'EXAM\\_%\' OR l.entity_type IN (\'exam\',\'exam_attempt\',\'exam_submission\'))':'((l.action LIKE \'EXAM\\_%\' OR l.entity_type IN (\'exam\',\'exam_attempt\',\'exam_submission\')) AND l.entity_id IN (SELECT e.id FROM exams e WHERE e.created_by=?))';const args=isSuper?[]:[req.session.userId];const [activity]=await q('SELECT l.id,l.actor_user_id,l.action,l.entity_type,l.entity_id,l.details,l.created_at,u.display_name actor_name FROM activity_logs l LEFT JOIN users u ON u.id=l.actor_user_id WHERE '+where+' ORDER BY l.created_at DESC LIMIT 500',args);res.setHeader('Cache-Control','private, no-store');res.json({activity,security:[]});}catch(e){console.error('Teacher exam logs failed:',e);res.status(500).json({error:'Could not load exam logs'});}});
app.get('/api/exams/:id/edit',requirePermission('MANAGE_EXAMS'),async(req,res)=>{const id=Number(req.params.id);try{await assertTeacherOwner(req,'exams',id)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}const [rows]=await q("SELECT id,title,description,subject_id,starts_at,ends_at,duration_minutes,status,created_by FROM exams WHERE id=? AND class_name='B4' LIMIT 1",[id]);if(!rows[0])return res.status(404).json({error:'Exam not found'});const [questions]=await q('SELECT id,question_text,question_type,options_json,correct_answer,points,sort_order FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[id]);res.json({exam:rows[0],questions:questions.map(x=>({...x,options_json:typeof x.options_json==='string'?(JSON.parse(x.options_json||'[]')):(x.options_json||[])}))});});
app.post('/api/admin/exams/:examId/submissions/:attemptId/unlock',requirePermission('MANAGE_EXAMS'),async(req,res)=>{
  const examId=Number(req.params.examId),attemptId=Number(req.params.attemptId);
  if(!Number.isSafeInteger(examId)||!Number.isSafeInteger(attemptId))return res.status(400).json({error:'Invalid submission'});
  const [grader]=await q('SELECT role,is_super_admin FROM users WHERE id=? LIMIT 1',[req.session.userId]);
  if(grader[0]?.role!=='TEACHER'&&Number(grader[0]?.is_super_admin)!==1)return res.status(403).json({error:'Only Teachers can unlock exams'});
  try{await assertTeacherOwner(req,'exams',examId)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}
  const conn=await pool.getConnection();
  let userId=null,remainingMs=null;
  try{
    await conn.beginTransaction();
    const [rows]=await conn.execute(`
      SELECT a.id,a.user_id,a.status,a.started_at,a.paused_remaining_ms,
             e.duration_minutes,e.ends_at
      FROM exam_attempts a JOIN exams e ON e.id=a.exam_id
      WHERE a.id=? AND a.exam_id=? LIMIT 1 FOR UPDATE
    `,[attemptId,examId]);
    const attempt=rows[0];
    if(!attempt){await conn.rollback();return res.status(404).json({error:'Submission not found'});}
    if(attempt.status!=='LOCKED'){await conn.rollback();return res.status(400).json({error:'This attempt is not locked'});}
    userId=attempt.user_id;
    const durationMs=Number(attempt.duration_minutes||0)*60000;
    if(durationMs>0){
      if(attempt.paused_remaining_ms!==null&&attempt.paused_remaining_ms!==undefined){
        remainingMs=Math.max(0,Number(attempt.paused_remaining_ms)||0);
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

app.get('/api/admin/exams/:id/submissions/:attemptId',requirePermission('MANAGE_EXAMS'),async(req,res)=>{
  const examId=Number(req.params.id),attemptId=Number(req.params.attemptId);
  if(!Number.isSafeInteger(examId)||!Number.isSafeInteger(attemptId)) return res.status(400).json({error:'Invalid submission'});
  try{await assertTeacherOwner(req,'exams',examId)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}
  const [attemptRows]=await q(`SELECT a.id,a.exam_id,a.user_id,a.status,a.score,a.started_at,a.submitted_at,u.display_name,u.official_name,e.title,e.subject_id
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
  res.json({attempt:attemptRows[0],total,percent:total?Math.round(currentScore/total*100):0,securityEvents,
    questions:questions.map(x=>({...x,options_json:typeof x.options_json==='string'?(JSON.parse(x.options_json||'[]')):(x.options_json||[])}))});
});

app.patch('/api/admin/exams/:examId/submissions/:attemptId/questions/:questionId',requirePermission('MANAGE_EXAMS'),async(req,res)=>{const examId=Number(req.params.examId),attemptId=Number(req.params.attemptId),questionId=Number(req.params.questionId);if(![examId,attemptId,questionId].every(Number.isSafeInteger))return res.status(400).json({error:'Invalid grading request'});const [graderRows]=await q('SELECT role,is_super_admin FROM users WHERE id=? LIMIT 1',[req.session.userId]);if(graderRows[0]?.role!=='TEACHER'&&Number(graderRows[0]?.is_super_admin)!==1)return res.status(403).json({error:'Only Teachers can grade submissions'});try{await assertTeacherOwner(req,'exams',examId)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}const correct=!!req.body?.correct,correctAnswer=String(req.body?.correctAnswer||'').trim();const [rows]=await q('SELECT q.id,q.question_type,q.points,ea.id answer_id FROM exam_questions q LEFT JOIN exam_answers ea ON ea.question_id=q.id AND ea.attempt_id=? WHERE q.id=? AND q.exam_id=? LIMIT 1',[attemptId,questionId,examId]);const qn=rows[0];if(!qn)return res.status(404).json({error:'Question answer not found'});if(!['SHORT','LONG'].includes(qn.question_type))return res.status(400).json({error:'Only Short and Long answers can be manually graded'});if(!qn.answer_id)return res.status(404).json({error:'Student did not submit an answer'});if(!correct&&!correctAnswer)return res.status(400).json({error:'Please enter the correct answer'});const savedTeacherAnswer=correct?(correctAnswer||String((await q('SELECT answer_text FROM exam_answers WHERE id=? LIMIT 1',[qn.answer_id]))[0][0]?.answer_text||'Correct')):correctAnswer;
await q('UPDATE exam_answers SET is_correct=?,points_awarded=?,teacher_correct_answer=? WHERE id=?',[correct?1:0,correct?Number(qn.points):0,savedTeacherAnswer||null,qn.answer_id]);
const [savedGradeRows]=await q('SELECT is_correct,points_awarded,teacher_correct_answer FROM exam_answers WHERE id=? LIMIT 1',[qn.answer_id]);
if(!savedGradeRows[0] || savedGradeRows[0].is_correct===null)return res.status(500).json({error:'The teacher grade was not saved'});
const [scoreRows]=await q("SELECT COALESCE(SUM(CASE WHEN ea.is_correct=1 THEN q.points ELSE 0 END),0) score,COALESCE(SUM(q.points),0) total FROM exam_questions q LEFT JOIN exam_answers ea ON ea.question_id=q.id AND ea.attempt_id=? WHERE q.exam_id=?",[attemptId,examId]);const score=Number(scoreRows[0]?.score||0),total=Number(scoreRows[0]?.total||0),percent=total?Math.round(score/total*100):0;await q('UPDATE exam_attempts SET score=? WHERE id=?',[score,attemptId]);await audit(req,'EXAM_ANSWER_GRADED','exam',examId,{attemptId,questionId,correct,score,total,percent});
const [attemptOwner]=await q('SELECT user_id FROM exam_attempts WHERE id=? LIMIT 1',[attemptId]);
if(attemptOwner[0]?.user_id) await createNotification(attemptOwner[0].user_id,{type:'exam_result',title:'Exam Result Updated',body:'Your exam score was updated to '+percent+'%.',entityId:examId,url:'/?view=exams&id='+examId});
res.json({ok:true,correct,correctAnswer:savedGradeRows[0].teacher_correct_answer||null,score,total,percent,graded:true});});

app.get('/api/exams/:id/result',requireAuth,async(req,res)=>{const id=Number(req.params.id),[r]=await q('SELECT a.id,a.status,a.score,a.started_at,a.submitted_at,e.title,e.ends_at,e.duration_minutes FROM exam_attempts a JOIN exams e ON e.id=a.exam_id WHERE a.exam_id=? AND a.user_id=? LIMIT 1',[id,req.session.userId]);if(!r[0])return res.status(404).json({error:'No exam submission yet'});const [tot]=await q("SELECT COALESCE(SUM(q.points),0) total,COALESCE(SUM(CASE WHEN a.is_correct=1 THEN q.points ELSE 0 END),0) score FROM exam_questions q LEFT JOIN exam_answers a ON a.question_id=q.id AND a.attempt_id=? WHERE q.exam_id=?",[r[0].id,id]);const total=Number(tot[0]?.total||0),score=Number(tot[0]?.score||0);r[0].score=score;res.json({attempt:r[0],percent:total?Math.round(score/total*100):0,total});});

app.delete('/api/admin/exams/:examId/submissions/:attemptId',requireAuth,async(req,res)=>{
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

app.get('/api/admin/exams/:id/submissions',requirePermission('MANAGE_EXAMS'),async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)) return res.status(400).json({error:'Invalid exam id'});
  try{await assertTeacherOwner(req,'exams',id)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}
  const [rows]=await q(`SELECT a.id,a.user_id,a.status,a.score,a.started_at,a.submitted_at,u.display_name,u.official_name,
    COALESCE((SELECT SUM(q.points) FROM exam_questions q WHERE q.exam_id=a.exam_id),0) total,
    COALESCE((SELECT SUM(CASE WHEN ea.is_correct=1 THEN q.points ELSE 0 END) FROM exam_questions q LEFT JOIN exam_answers ea ON ea.question_id=q.id AND ea.attempt_id=a.id WHERE q.exam_id=a.exam_id),0) score,
    (SELECT COUNT(*) FROM exam_questions q LEFT JOIN exam_answers ea ON ea.question_id=q.id AND ea.attempt_id=a.id WHERE q.exam_id=a.exam_id AND ea.is_correct=1) correct_questions,
    (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id=a.exam_id) total_questions,
    (SELECT COUNT(*) FROM exam_security_events se WHERE se.attempt_id=a.id AND se.event_type IN ('SCREENSHOT_ATTEMPT','SCREENSHOT_KEY_DETECTED')) screenshot_attempts,
    (SELECT COUNT(*) FROM exam_security_events se WHERE se.attempt_id=a.id) security_event_count
    FROM exam_attempts a JOIN users u ON u.id=a.user_id WHERE a.exam_id=? ORDER BY a.submitted_at DESC,a.started_at DESC`,[id]);
  res.json({submissions:rows.map(x=>({...x,percent:Number(x.total)?Math.round(Number(x.score||0)/Number(x.total)*100):0,points_percent:Number(x.total)?Math.round(Number(x.score||0)/Number(x.total)*100):0,correct_percent:Number(x.total_questions)?Math.round(Number(x.correct_questions||0)/Number(x.total_questions)*100):0}))});
});

app.get('/api/admin/exam-draft',requirePermission('MANAGE_EXAMS'),async(req,res)=>{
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
app.put('/api/admin/exam-draft',requirePermission('MANAGE_EXAMS'),async(req,res)=>{
  const draft=req.body?.draft;
  if(!draft||!Array.isArray(draft.questions)||!draft.questions.length)return res.status(400).json({error:'Invalid exam draft'});
  const json=JSON.stringify(draft);
  if(Buffer.byteLength(json,'utf8')>2*1024*1024)return res.status(413).json({error:'Exam draft is too large'});
  await q('INSERT INTO b4_exam_drafts(user_id,draft_json) VALUES(?,?) ON DUPLICATE KEY UPDATE draft_json=VALUES(draft_json),updated_at=CURRENT_TIMESTAMP',[req.session.userId,json]);
  res.json({ok:true});
});
app.delete('/api/admin/exam-draft',requirePermission('MANAGE_EXAMS'),async(req,res)=>{
  await q('DELETE FROM b4_exam_drafts WHERE user_id=?',[req.session.userId]);
  res.json({ok:true});
});

app.post('/api/admin/exams', requirePermission('MANAGE_EXAMS'), async(req,res)=>{
  const {title,description='',subjectId=null,endsAt=null,durationMinutes=null,questions=[]}=req.body||{};
  if(!title?.trim()) return res.status(400).json({error:'Exam title is required'});
  if(!Array.isArray(questions)||!questions.length) return res.status(400).json({error:'Add at least one question'});

  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const startMs=Date.now(),endMs=cairoEpoch(endsAt);if(endsAt&&!Number.isFinite(endMs))throw new Error('Invalid deadline');if(endMs!==null&&endMs<=startMs)throw new Error('Deadline must be after the current time');const [e]=await conn.execute('INSERT INTO exams(title,description,subject_id,class_name,starts_at,ends_at,timer_started_ms,ends_at_ms,duration_minutes,status,created_by) VALUES(?,?,?,?,NULL,?,?,?, ?,\'OPEN\',?)',[title.trim(),description.trim(),subjectId||null,'B4',endsAt||null,startMs,endMs,durationMinutes?Number(durationMinutes):null,req.session.userId]);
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

app.get('/api/exams/live',requireAuth,async(req,res)=>{
  try{
    const [exams]=await q(`
      SELECT e.id,e.title,e.description,e.subject_id,e.created_by,
        DATE_FORMAT(e.created_at,'%Y-%m-%d %H:%i:%s') created_at,
        e.timer_started_ms,e.ends_at_ms,s.name subject_name,
        DATE_FORMAT(e.starts_at,'%Y-%m-%d %H:%i:%s') starts_at,
        DATE_FORMAT(e.ends_at,'%Y-%m-%d %H:%i:%s') ends_at,
        e.duration_minutes,ea.status attempt_status,
        ea.score attempt_score,ea.submitted_at attempt_submitted_at
      FROM exams e
      LEFT JOIN subjects s ON s.id=e.subject_id
      LEFT JOIN exam_attempts ea ON ea.exam_id=e.id AND ea.user_id=?
      WHERE e.class_name='B4'
      ORDER BY e.starts_at IS NULL,e.starts_at
    `,[req.session.userId]);
    const nowMs=Date.now();
    for(const exam of exams){
      const startMs=Number(exam.timer_started_ms)||cairoEpoch(exam.created_at);
      const endMs=Number(exam.ends_at_ms)||cairoEpoch(exam.ends_at);
      exam.exam_start_ms=startMs;
      exam.start_ms=startMs;
      exam.end_ms=endMs;
      exam.status=endMs!==null&&nowMs>=endMs?'CLOSED':'OPEN';
    }
    res.setHeader('Cache-Control','private, no-store');
    res.json({exams,server_now_ms:nowMs});
  }catch(e){
    console.error('Live exam center sync failed:',e);
    res.status(500).json({error:'Could not sync the Exam Center'});
  }
});

app.get('/api/exams/:id', requireAuth, async(req,res)=>{
  const id=Number(req.params.id); if(!Number.isSafeInteger(id)) return res.status(400).json({error:'Invalid exam'});
   const [ex]=await q("SELECT e.*,DATE_FORMAT(e.starts_at,'%Y-%m-%d %H:%i:%s') starts_at,DATE_FORMAT(e.ends_at,'%Y-%m-%d %H:%i:%s') ends_at,s.name subject_name FROM exams e LEFT JOIN subjects s ON s.id=e.subject_id WHERE e.id=? AND e.class_name='B4' LIMIT 1",[id]);
  if(!ex[0]) return res.status(404).json({error:'Exam not found'});
  const [attempt]=await q('SELECT id,status,started_at,submitted_at,score FROM exam_attempts WHERE exam_id=? AND user_id=? LIMIT 1',[id,req.session.userId]);
  res.json({exam:ex[0],attempt:attempt[0]||null});
});

app.post('/api/exams/:id/start', requireAuth, async(req,res)=>{
  const id=Number(req.params.id),deviceSession=String(req.sessionID||'');
  const now=new Date();
  if(!Number.isSafeInteger(id)||!deviceSession)return res.status(400).json({error:'Invalid exam or device session'});
  await q("CREATE TABLE IF NOT EXISTS exam_attempt_devices (attempt_id BIGINT UNSIGNED NOT NULL PRIMARY KEY, session_id VARCHAR(128) NOT NULL, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, CONSTRAINT fk_exam_attempt_devices_attempt FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  const conn=await pool.getConnection();
  let exam=null,attempt=null;
  try{
    await conn.beginTransaction();
    const [ex]=await conn.execute("SELECT * FROM exams WHERE id=? AND class_name='B4' LIMIT 1",[id]);
    exam=ex[0];
    if(!exam){await conn.rollback();return res.status(404).json({error:'Exam not found'});}
    const startMs=cairoEpoch(exam.starts_at),endMs=cairoEpoch(exam.ends_at);
    if(startMs!==null&&now.getTime()<startMs){await conn.rollback();return res.status(403).json({error:'This exam is not open yet.',examClosed:true});}
    if(endMs!==null&&now.getTime()>=endMs){await conn.rollback();return res.status(403).json({error:'This exam is closed. You cannot start or submit it now.',examClosed:true});}
    const [existing]=await conn.execute('SELECT * FROM exam_attempts WHERE exam_id=? AND user_id=? LIMIT 1 FOR UPDATE',[id,req.session.userId]);
    if(existing[0]){
      attempt=existing[0];
      const [deviceRows]=await conn.execute('SELECT session_id FROM exam_attempt_devices WHERE attempt_id=? LIMIT 1 FOR UPDATE',[attempt.id]);
      if(deviceRows[0]&&deviceRows[0].session_id!==deviceSession){
        await conn.rollback();
        return res.status(409).json({error:'This exam is already open on another device. Continue on the device where you first opened it.',examInUse:true});
      }
      if(!deviceRows[0])await conn.execute('INSERT INTO exam_attempt_devices(attempt_id,session_id) VALUES(?,?)',[attempt.id,deviceSession]);
      if(attempt.status==='LOCKED'){
        await conn.commit();
        return res.status(423).json({error:'Exam Locked. Recorded reason: '+String(attempt.lock_reason||'Security rule triggered')+'. A Teacher must unlock this attempt before you can continue.',examLocked:true,lockReason:attempt.lock_reason||null});
      }
      if(attempt.status!=='STARTED'){
        await conn.commit();
        return res.status(403).json({error:'You have already submitted this exam'});
      }
    }else{
      const [created]=await conn.execute("INSERT INTO exam_attempts(exam_id,user_id,status) VALUES(?,?,'STARTED')",[id,req.session.userId]);
      const [createdRows]=await conn.execute('SELECT * FROM exam_attempts WHERE id=? LIMIT 1',[created.insertId]);
      attempt=createdRows[0];
      await conn.execute('INSERT INTO exam_attempt_devices(attempt_id,session_id) VALUES(?,?)',[attempt.id,deviceSession]);
    }
    await conn.commit();
  }catch(e){
    try{await conn.rollback()}catch{}
    if(e?.code==='ER_DUP_ENTRY'||e?.code==='ER_LOCK_DEADLOCK')return res.status(409).json({error:'An exam attempt is already being opened for this account. Refresh Exam Center and try again.',examInUse:true});
    console.error('Exam start/device binding failed:',e);
    return res.status(500).json({error:'Could not start this exam'});
  }finally{conn.release();}
  return sendExamStart(res,exam,attempt);
});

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
        const [teachers]=await q("SELECT id FROM users WHERE status='ACTIVE' AND id<>? AND (role='TEACHER' OR is_super_admin=1)",[attempt.user_id]);
        await notifyUsers(teachers.map(x=>x.id),{type:'exam_submission',title:'Exam Auto-Submitted',body:(await userById(attempt.user_id))?.display_name+' time expired for '+attempt.title,entityId:attempt.exam_id,url:'/?view=exams&id='+attempt.exam_id});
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

async function sendExamStart(res,exam,attempt){
  const [questions]=await q('SELECT id,question_text,question_type,options_json,points,sort_order FROM exam_questions WHERE exam_id=? ORDER BY sort_order',[exam.id]);
  const start=new Date(attempt.started_at).getTime();
  const durationDeadline=exam.duration_minutes?start+Number(exam.duration_minutes)*60000:null;
  const endDeadline=cairoEpoch(exam.ends_at);
  const deadlines=[durationDeadline,endDeadline].filter(Boolean);
  const deadline=deadlines.length?new Date(Math.min(...deadlines)).toISOString():null;
  const [savedRows]=await q('SELECT question_id,answer_text,image_size_bytes FROM exam_answers WHERE attempt_id=?',[attempt.id]);
  const savedAnswers=Object.fromEntries(savedRows.map(x=>[String(x.question_id),String(x.answer_text??'')]));
  const savedImageIds=savedRows.filter(x=>Number(x.image_size_bytes)>0).map(x=>String(x.question_id));
  res.json({exam,attempt:{id:attempt.id,started_at:attempt.started_at,deadline},answers:savedAnswers,imageQuestionIds:savedImageIds,questions:questions.map(q=>({...q,options_json:typeof q.options_json==='string'?(JSON.parse(q.options_json||'[]')):(q.options_json||[])}))});
}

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
      SELECT a.id,a.user_id,a.status,e.duration_minutes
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
    const [locked]=await conn.execute(`
      UPDATE exam_attempts a JOIN exams e ON e.id=a.exam_id
      SET a.status='LOCKED',a.lock_reason=?,
          a.paused_remaining_ms=CASE
            WHEN e.duration_minutes IS NULL THEN NULL
            ELSE GREATEST(0,e.duration_minutes*60000-TIMESTAMPDIFF(MICROSECOND,a.started_at,NOW())/1000)
          END
      WHERE a.id=? AND a.status='STARTED'
    `,[reason,attempt.id]);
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
app.get('/api/admin/exams/:examId/submissions/:attemptId/questions/:questionId/image',requirePermission('MANAGE_EXAMS'),async(req,res)=>{
  const examId=Number(req.params.examId),attemptId=Number(req.params.attemptId),questionId=Number(req.params.questionId);
  try{await assertTeacherOwner(req,'exams',examId)}catch(e){return res.status(e.statusCode||403).json({error:e.message})}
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
    if(attempt.status==='LOCKED'){await conn.rollback();return res.status(423).json({error:'Exam is locked. A Teacher must unlock it before submission.',examLocked:true});}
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
    const [teachers]=await q("SELECT id FROM users WHERE status='ACTIVE' AND id<>? AND (role='TEACHER' OR is_super_admin=1)",[req.session.userId]);
    await notifyUsers(teachers.map(x=>x.id),{type:'exam_submission',title:'Exam Submission',body:((await userById(req.session.userId))?.display_name||'A student')+' submitted '+examOwner[0].title,entityId:id,url:'/?view=exams&id='+id});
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
  res.json({attempt:attemptRows[0],score,total,percent:total?Math.round(score/total*100):0,questions:questions.map(x=>({...x,options_json:typeof x.options_json==='string'?(JSON.parse(x.options_json||'[]')):(x.options_json||[])}))});
});


/* ===== B4 RESET / ACCOUNTS / ATTENDANCE / BADGES / DEVELOPERS / TEACHER CHAT ===== */
app.get('/api/admin/accounts',requirePermission('MANAGE_ACCOUNTS'),async(req,res)=>{
  const [rows]=await q(`SELECT u.id,u.display_name,u.official_name,u.role,u.is_super_admin,u.status,u.student_id,u.teacher_id,u.avatar_url,
    COALESCE(s.student_code,t.teacher_code) identity_code
    FROM users u LEFT JOIN students s ON s.id=u.student_id LEFT JOIN teachers t ON t.id=u.teacher_id
    ORDER BY u.display_name`);
  res.json({accounts:rows});
});
app.post('/api/admin/accounts/:id/one-time-link',requirePermission('MANAGE_ACCOUNTS'),async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id))return res.status(400).json({error:'Invalid account'});
  const [users]=await q("SELECT id,role,status,is_super_admin FROM users WHERE id=? LIMIT 1",[id]);
  const target=users[0];
  if(!target)return res.status(404).json({error:'Account not found'});
  if(target.role!=='STUDENT'||Number(target.is_super_admin)===1)return res.status(400).json({error:'One-time links are only available for student accounts'});
  if(target.status!=='ACTIVE')return res.status(400).json({error:'This account is not active'});
  const token=crypto.randomBytes(32).toString('base64url');
  const hash=crypto.createHash('sha256').update(token).digest('hex');
  await q('DELETE FROM b4_account_link_tokens WHERE user_id=? AND used_at IS NULL',[id]);
  await q('INSERT INTO b4_account_link_tokens(user_id,token_hash,expires_at,created_by) VALUES(?,?,DATE_ADD(NOW(),INTERVAL 15 MINUTE),?)',[id,hash,req.session.userId]);
  await audit(req,'STUDENT_ACCOUNT_LINK_CREATED','user',id,{expiresInMinutes:15});
  res.json({ok:true,token,expiresInMinutes:15});
});
app.post('/api/auth/account-link/:token',async(req,res)=>{
  const token=String(req.params.token||'');
  if(!/^[A-Za-z0-9_-]{40,60}$/.test(token))return res.status(400).json({error:'Invalid account link'});
  const hash=crypto.createHash('sha256').update(token).digest('hex');
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const [used]=await conn.execute("UPDATE b4_account_link_tokens SET used_at=NOW() WHERE token_hash=? AND used_at IS NULL AND expires_at>NOW()",[hash]);
    if(!used.affectedRows){await conn.rollback();return res.status(410).json({error:'This account link is invalid, expired, or already used'});}
    const [rows]=await conn.execute("SELECT u.id,u.role,u.status,u.session_version FROM b4_account_link_tokens t JOIN users u ON u.id=t.user_id WHERE t.token_hash=? LIMIT 1",[hash]);
    const user=rows[0];
    if(!user||user.role!=='STUDENT'||user.status!=='ACTIVE'){await conn.rollback();return res.status(410).json({error:'This student account is unavailable'});}
    await conn.commit();
    await new Promise((resolve,reject)=>req.session.regenerate(err=>err?reject(err):resolve()));
    req.session.userId=user.id;
    req.session.sessionVersion=Number(user.session_version||0);
    await new Promise((resolve,reject)=>req.session.save(err=>err?reject(err):resolve()));
    res.json({ok:true});
  }catch(e){try{await conn.rollback()}catch{};console.error('One-time account link failed:',e);res.status(500).json({error:'Could not open this account link'});}
  finally{conn.release();}
});

app.delete('/api/admin/accounts/:id',requirePermission('MANAGE_ACCOUNTS'),async(req,res)=>{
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

app.post('/api/admin/accounts/:id/reset-password',requirePermission('MANAGE_ACCOUNTS'),async(req,res)=>{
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
app.post('/api/admin/accounts/:id/end-session',requirePermission('MANAGE_ACCOUNTS'),async(req,res)=>{
  const id=Number(req.params.id); const [r]=await q('UPDATE users SET session_version=session_version+1 WHERE id=?',[id]); if(!r.affectedRows)return res.status(404).json({error:'Account not found'}); await audit(req,'SESSION_ENDED','user',id); res.json({ok:true});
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
app.use('/frontend', express.static(frontendPath, { extensions: ['html'] }));
app.use(express.static(frontendPath, { extensions: ['html'] }));

app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

ensurePermissionSchema().then(()=>migratePushDefaultOff()).then(()=>app.listen(PORT,()=>{console.log('B4 Exams backend + frontend listening on '+PORT)})).catch(e=>{console.error('Startup schema/migration failed:',e);process.exit(1)});