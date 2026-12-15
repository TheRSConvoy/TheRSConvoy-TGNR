import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const directory = process.env.TRS_DATA_DIR || fileURLToPath(new URL('./.trs-private/', import.meta.url));
mkdirSync(directory, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(join(directory, 'accounts.sqlite'));
db.exec(`CREATE TABLE IF NOT EXISTS accounts (
  username TEXT PRIMARY KEY COLLATE NOCASE, salt TEXT NOT NULL,
  digest TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','member'))
)`);
const lookup = db.prepare('SELECT * FROM accounts WHERE username = ?');
const insert = db.prepare('INSERT OR IGNORE INTO accounts VALUES (?, ?, ?, ?)');
const hash = promisify(scrypt);
const derive = (password, salt) => hash(password, salt, 64, {N:32768,r:8,p:3,maxmem:64*1024*1024});
const random = () => randomBytes(32).toString('hex');
async function create(name, password, role) {
  const salt = random();
  const digest = await derive(password, salt);
  return insert.run(name, salt, digest.toString('hex'), role).changes;
}
if (process.env.TRS_ADMIN_PASSWORD && !lookup.get('admin')) {
  await create('admin', process.env.TRS_ADMIN_PASSWORD, 'admin');
}
const sessions = new Map();
const lifetime = 8*60*60;
const attempts = new Map();
setInterval(() => {
  for (const [id,s] of sessions) if (s.expires <= Date.now()) sessions.delete(id);
  for (const [key,a] of attempts) if (a.until <= Date.now()) attempts.delete(key);
}, 60000).unref();

export async function auth(req,res) {
  const reply = (code,body) => {
    res.writeHead(code, {'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify(body));
  };
  const error = (code,message) => reply(code,{error:message});
  const id = req.headers.cookie?.match(/(?:^|; *)trs_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  const session = sessions.get(id);
  if (req.method==='GET') return reply(200,{user:session?.expires>Date.now()?session.user:null});
  if (req.method!=='POST' || req.headers.origin!=='http://'+req.headers.host ||
      req.headers['content-type']!=='application/json') return error(403,'Request rejected.');
  const cookie = (value,age) => res.setHeader('Set-Cookie',
    'trs_session='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age);
  try {
    let body='';
    for await (const chunk of req.setEncoding('utf8')) {
      body+=chunk;
      if (body.length>2048) return error(413,'Request too large.');
    }
    const {action,username,password}=JSON.parse(body);
    if (action==='logout') {
      sessions.delete(id);
      cookie('',0);
      return reply(200,{user:null});
    }
    let user={username:'Guest',role:'guest'};
    if (action!=='guest') {
      if (!['login','register'].includes(action) || typeof username!=='string' ||
          !/^[a-zA-Z0-9_.-]{3,32}$/.test(username) || typeof password!=='string' ||
          password.length<10 || password.length>128)
        return error(400,'Use a valid username and a password of 10–128 characters.');
      const key=req.socket.remoteAddress;
      let limit=attempts.get(key);
      if (!limit || limit.until<=Date.now()) {
        limit={count:0,until:Date.now()+60000};
        attempts.set(key,limit);
      }
      if (++limit.count>10) return error(429,'Too many attempts. Try again in a minute.');
      if (action==='register') {
        if (/^(admin|guest)$/i.test(username) || !(await create(username,password,'member')))
          return error(409,'This username is unavailable.');
      } else {
        const account=lookup.get(username);
        const digest=await derive(password,account?.salt || random());
        if (!account || !timingSafeEqual(digest,Buffer.from(account.digest,'hex')))
          return error(401,'Incorrect username or password.');
      }
      const account=lookup.get(username);
      user={username:account.username,role:account.role};
    }
    sessions.delete(id);
    const token=random();
    sessions.set(token,{user,expires:Date.now()+lifetime*1000});
    cookie(token,lifetime);
    reply(200,{user});
  } catch { error(400,'Unable to process request.'); }
}
