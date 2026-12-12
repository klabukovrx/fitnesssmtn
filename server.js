// Кузня: сервер Telegram Mini App. Статика + API профилей и рейтингов. Без внешних зависимостей.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.join(__dirname, 'public');
const BUILD = (process.env.RAILWAY_GIT_COMMIT_SHA || '').slice(0, 7) || 'local-' + Date.now().toString(36);
const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const OWNER_ID = process.env.OWNER_ID ? Number(process.env.OWNER_ID) : null;
const DEV = process.env.DEV === '1' && !BOT_TOKEN; // только для локальной проверки
const DATA_DIR = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'kuznya.db'));
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, username TEXT, created_at INTEGER NOT NULL, is_owner INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0, streak INTEGER NOT NULL DEFAULT 0, streak_best INTEGER NOT NULL DEFAULT 0, streak_last TEXT NOT NULL DEFAULT '', state TEXT, state_t INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS reps (user_id INTEGER NOT NULL, day TEXT NOT NULL, ex TEXT NOT NULL, amount INTEGER NOT NULL, PRIMARY KEY (user_id, day, ex));
CREATE TABLE IF NOT EXISTS points (user_id INTEGER NOT NULL, day TEXT NOT NULL, xp INTEGER NOT NULL, PRIMARY KEY (user_id, day));
CREATE TABLE IF NOT EXISTS seen (id TEXT PRIMARY KEY, t INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS reps_day ON reps (day, ex);
CREATE INDEX IF NOT EXISTS points_day ON points (day);
`);
for (const col of ['referred_by INTEGER', 'ref_rewarded INTEGER NOT NULL DEFAULT 0']) { try { db.exec('ALTER TABLE users ADD COLUMN ' + col); } catch (e) {} }
db.exec('CREATE TABLE IF NOT EXISTS gifts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, xp INTEGER NOT NULL, text TEXT NOT NULL)');
for (const col of ['tz INTEGER', 'tz_t INTEGER NOT NULL DEFAULT 0', 'last_t INTEGER NOT NULL DEFAULT 0', 'flags INTEGER NOT NULL DEFAULT 0', "flag_note TEXT NOT NULL DEFAULT ''"]) { try { db.exec('ALTER TABLE users ADD COLUMN ' + col); } catch (e) {} }
db.exec('CREATE TABLE IF NOT EXISTS claims (user_id INTEGER NOT NULL, key TEXT NOT NULL, PRIMARY KEY (user_id, key))');
// Учёт активности для владельца: последние действия, посещения по дням, отметка «был в сети»
db.exec("CREATE TABLE IF NOT EXISTS acts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, t INTEGER NOT NULL, kind TEXT NOT NULL, info TEXT NOT NULL DEFAULT '')");
db.exec('CREATE INDEX IF NOT EXISTS acts_user ON acts (user_id, id)');
db.exec('CREATE TABLE IF NOT EXISTS visits (user_id INTEGER NOT NULL, day TEXT NOT NULL, PRIMARY KEY (user_id, day))');
try { db.exec('ALTER TABLE users ADD COLUMN seen_t INTEGER NOT NULL DEFAULT 0'); } catch (e) {}
db.prepare('DELETE FROM acts WHERE t < ?').run(Date.now() - 60 * 864e5);
const STAT_TZ = Number.isFinite(Number(process.env.STAT_TZ_MIN)) ? Number(process.env.STAT_TZ_MIN) : 180; // сутки в статистике считаются по московскому времени
const statDay = (t) => new Date(t + STAT_TZ * 60000).toISOString().slice(0, 10);
// Заморозка серии: продаётся за звёзды Telegram, одна штука спасает один пропущенный день
try { db.exec('ALTER TABLE users ADD COLUMN freezes INTEGER NOT NULL DEFAULT 1'); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN frz_day TEXT NOT NULL DEFAULT ''"); } catch (e) {} // какой пропущенный день спасён последним
// // каждому одна в подарок
db.exec('CREATE TABLE IF NOT EXISTS pays (charge TEXT PRIMARY KEY, user_id INTEGER NOT NULL, n INTEGER NOT NULL, stars INTEGER NOT NULL, t INTEGER NOT NULL)');
try { db.exec('ALTER TABLE users ADD COLUMN morning INTEGER NOT NULL DEFAULT 0'); } catch (e) {} // куплен сет «Утренняя зарядка»
const MRN = Number(process.env.MORNING_STARS) || 99;
const FRZ = { 1: Number(process.env.FREEZE_STARS) || 20, 3: Number(process.env.FREEZE_STARS3) || 50 }, FRZ_MAX = 9;
// Дуэли: вызов соперника на раунд, сутки, три дня или неделю
db.exec("CREATE TABLE IF NOT EXISTS duels (id INTEGER PRIMARY KEY AUTOINCREMENT, a INTEGER NOT NULL, b INTEGER NOT NULL, kind TEXT NOT NULL, ex TEXT NOT NULL DEFAULT '', status TEXT NOT NULL, created INTEGER NOT NULL, t0 INTEGER NOT NULL DEFAULT 0, t1 INTEGER NOT NULL DEFAULT 0, sa REAL NOT NULL DEFAULT 0, sb REAL NOT NULL DEFAULT 0, da INTEGER NOT NULL DEFAULT 0, db INTEGER NOT NULL DEFAULT 0, win INTEGER NOT NULL DEFAULT 0)");
const DUEL = { round: { h: 2, prize: 50, name: 'один раунд' }, day: { h: 24, prize: 100, name: 'сутки' }, d3: { h: 72, prize: 200, name: 'три дня' }, week: { h: 168, prize: 300, name: 'неделя' } };
const DUEL_EX = { squat: 'Приседания', pushup: 'Отжимания', lunge: 'Выпады назад', bridge: 'Ягодичный мост', plank: 'Планка' };
const APP_URL = (process.env.APP_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + process.env.RAILWAY_PUBLIC_DOMAIN : '')).replace(/\/+$/, '');
const TRACK = new Set(['open', 'tab', 'cam', 'how', 'onb', 'share', 'invite']);
const q = {
  useFreeze: db.prepare('UPDATE users SET freezes = freezes - 1, frz_day = ? WHERE id = ? AND freezes > 0'),
  setMorning: db.prepare('UPDATE users SET morning = 1 WHERE id = ?'),
  addFreeze: db.prepare('UPDATE users SET freezes = freezes + ? WHERE id = ?'),
  pay: db.prepare('INSERT OR IGNORE INTO pays (charge, user_id, n, stars, t) VALUES (?, ?, ?, ?, ?)'),
  unclaim: db.prepare('DELETE FROM claims WHERE user_id = ? AND key = ?'),
  touch: db.prepare('UPDATE users SET seen_t = ? WHERE id = ?'),
  visit: db.prepare('INSERT OR IGNORE INTO visits (user_id, day) VALUES (?, ?)'),
  act: db.prepare('INSERT INTO acts (user_id, t, kind, info) VALUES (?, ?, ?, ?)'),
  userActs: db.prepare('SELECT t, kind, info FROM acts WHERE user_id = ? ORDER BY id DESC LIMIT 80'),
  claim: db.prepare('INSERT OR IGNORE INTO claims (user_id, key) VALUES (?, ?)'),
  claimCount: db.prepare('SELECT COUNT(*) n FROM claims WHERE user_id = ? AND key LIKE ?'),
  delClaims: db.prepare('DELETE FROM claims WHERE user_id = ?'),
  setTz: db.prepare('UPDATE users SET tz = ?, tz_t = ? WHERE id = ?'),
  setLast: db.prepare('UPDATE users SET last_t = ? WHERE id = ?'),
  flag: db.prepare('UPDATE users SET flags = flags + 1, flag_note = ? WHERE id = ?'),
  dayReps: db.prepare('SELECT amount FROM reps WHERE user_id = ? AND day = ? AND ex = ?'),
  rangePts: db.prepare('SELECT COALESCE(SUM(xp), 0) n FROM points WHERE user_id = ? AND day BETWEEN ? AND ?'),
  activeDays: db.prepare('SELECT COUNT(*) n FROM (SELECT day FROM reps WHERE user_id = ? GROUP BY day HAVING SUM(amount) >= 20)'),
  adminList: db.prepare('SELECT id, name, xp, streak, flags, flag_note, hidden FROM users WHERE flags > 0 OR hidden = 1 ORDER BY hidden DESC, flags DESC LIMIT 50'),
  setRef: db.prepare('UPDATE users SET referred_by = ? WHERE id = ?'),
  refDone: db.prepare('UPDATE users SET ref_rewarded = 1 WHERE id = ?'),
  invited: db.prepare('SELECT COUNT(*) n FROM users WHERE referred_by = ? AND ref_rewarded = 1'),
  gift: db.prepare('INSERT INTO gifts (user_id, xp, text) VALUES (?, ?, ?)'),
  gifts: db.prepare('SELECT id, xp, text FROM gifts WHERE user_id = ?'),
  delGifts: db.prepare('DELETE FROM gifts WHERE user_id = ?'),
  user: db.prepare('SELECT * FROM users WHERE id = ?'),
  count: db.prepare('SELECT COUNT(*) n FROM users'),
  insert: db.prepare('INSERT INTO users (id, name, username, created_at, is_owner) VALUES (?, ?, ?, ?, ?)'),
  rename: db.prepare('UPDATE users SET name = ?, username = ? WHERE id = ?'),
  setState: db.prepare('UPDATE users SET state = ?, state_t = ? WHERE id = ?'),
  seen: db.prepare('INSERT OR IGNORE INTO seen (id, t) VALUES (?, ?)'),
  addReps: db.prepare('INSERT INTO reps (user_id, day, ex, amount) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, day, ex) DO UPDATE SET amount = amount + excluded.amount'),
  addPts: db.prepare('INSERT INTO points (user_id, day, xp) VALUES (?, ?, ?) ON CONFLICT (user_id, day) DO UPDATE SET xp = xp + excluded.xp'),
  dayPts: db.prepare('SELECT xp FROM points WHERE user_id = ? AND day = ?'),
  addXp: db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?'),
  setStreak: db.prepare('UPDATE users SET streak = ?, streak_best = MAX(streak_best, ?), streak_last = ? WHERE id = ?'),
  hide: db.prepare('UPDATE users SET hidden = ? WHERE id = ? AND is_owner = 0'),
  reset: db.prepare('UPDATE users SET xp = 0, streak = 0, streak_best = 0, streak_last = \'\', state = NULL, state_t = 0 WHERE id = ?'),
  delReps: db.prepare('DELETE FROM reps WHERE user_id = ?'), delPts: db.prepare('DELETE FROM points WHERE user_id = ?'),
};

// В рейтинг идут только упражнения, которые считает камера. Очки за единицу назначает сервер; вес гири на них не влияет.
// pts: очки за повтор (за секунду в планке), min: минимум секунд на один повтор, set и day: потолки на подход и на день.
const RULES = {
  squat: { pts: 2, min: .7, set: 150, day: 800 }, goblet: { pts: 2, min: .8, set: 100, day: 600 }, pushup: { pts: 3, min: .5, set: 120, day: 600 },
  swing: { pts: 3, min: .9, set: 150, day: 800 }, deadlift: { pts: 3, min: .9, set: 100, day: 500 }, lunge: { pts: 3, min: .8, set: 100, day: 500 },
  bridge: { pts: 2, min: .7, set: 150, day: 600 }, press: { pts: 3, min: .8, set: 80, day: 400 }, row: { pts: 3, min: .7, set: 100, day: 500 },
  plank: { pts: .5, min: 1, set: 600, day: 1800 },
};
const EXERCISES = Object.keys(RULES);
const BOARD_EX = { squat: ['squat', 'goblet'] };
const DAY_CAP = 4000; // очков рейтинга в день
const MILE = { 3: 50, 7: 150, 14: 300, 30: 700, 60: 1500, 100: 3000 };
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const dayShift = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const mondayOf = (day) => { const d = new Date(day + 'T12:00:00Z'); return dayShift(day, -((d.getUTCDay() + 6) % 7)); };
// День определяет сервер по своим часам и часовому поясу пользователя. Пояс можно менять не чаще раза в трое суток.
function userDay(u, tzMin, t) {
  if (Number.isFinite(tzMin)) { tzMin = Math.max(-720, Math.min(840, Math.round(tzMin))); if (u.tz == null || (tzMin !== u.tz && Date.now() - u.tz_t > 3 * 864e5)) { q.setTz.run(tzMin, Date.now(), u.id); u.tz = tzMin; u.tz_t = Date.now(); } }
  return new Date(t + (u.tz || 0) * 60000).toISOString().slice(0, 10);
}
function addPoints(id, day, pts) {
  const had = (q.dayPts.get(id, day) || { xp: 0 }).xp; pts = Math.max(0, Math.min(Math.round(pts), DAY_CAP - had));
  if (pts > 0) { q.addPts.run(id, day, pts); q.addXp.run(pts, id); }
  return pts;
}

let BOT_NAME = '';
if (BOT_TOKEN) fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/getMe').then((r) => r.json()).then((j) => { if (j.ok) BOT_NAME = j.result.username; }).catch(() => {});

/* ---------- Проверка подписи Telegram ---------- */
function verify(initData) {
  if (!BOT_TOKEN || !initData) return null;
  const params = new URLSearchParams(initData), hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const dcs = [...params.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(dcs).digest('hex');
  const a = Buffer.from(calc), b = Buffer.from(hash);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Date.now() / 1000 - Number(params.get('auth_date') || 0) > 7 * 86400) return null;
  try { const u = JSON.parse(params.get('user')); if (!u || !Number.isSafeInteger(u.id)) return null; u.start_param = params.get('start_param') || ''; return u; } catch { return null; }
}
function auth(req) {
  let tgUser = verify(req.headers['x-init-data']);
  if (!tgUser && DEV && req.headers['x-dev-user']) { const [id, name] = decodeURIComponent(String(req.headers['x-dev-user'])).split(':'); tgUser = { id: Number(id), first_name: name || 'Dev' }; }
  if (!tgUser || !tgUser.id) return null;
  const name = [tgUser.first_name, tgUser.last_name ? tgUser.last_name[0] + '.' : ''].filter(Boolean).join(' ').slice(0, 32) || 'Атлет';
  let u = q.user.get(tgUser.id);
  if (!u) {
    const owner = OWNER_ID != null ? tgUser.id === OWNER_ID : q.count.get().n === 0; // без OWNER_ID владельцем становится первый вошедший
    q.insert.run(tgUser.id, name, tgUser.username || null, Date.now(), owner ? 1 : 0);
    // приглашение: ссылка вида ?startapp=ref<id пригласившего>
    const m = /^(?:ref|du)(\d{1,15})(?:_|$)/.exec(tgUser.start_param || (DEV ? String(req.headers['x-dev-ref'] || '') : ''));
    if (m && Number(m[1]) !== tgUser.id && q.user.get(Number(m[1]))) q.setRef.run(Number(m[1]), tgUser.id);
    u = q.user.get(tgUser.id);
  } else if (u.name !== name) { q.rename.run(name, tgUser.username || null, u.id); u.name = name; }
  if (OWNER_ID != null) u.is_owner = u.id === OWNER_ID ? 1 : 0;
  const sp = tgUser.start_param || (DEV ? String(req.headers['x-dev-ref'] || '') : '');
  if (sp.startsWith('du') && !INV_SEEN.has(sp + ':' + u.id)) { INV_SEEN.add(sp + ':' + u.id); try { duelInvited(u, sp); } catch (e) {} }
  return u;
}

/* ---------- Приглашение на дуэль ссылкой: «го на дуэль» в любой чат ---------- */
// Ссылка вида ?startapp=du<кто зовёт>_<формат>_<упражнение>_<время>_<подпись>. Кто открыл — получает вызов, один раз.
db.exec('CREATE TABLE IF NOT EXISTS duel_inv (tok TEXT NOT NULL, uid INTEGER NOT NULL, PRIMARY KEY (tok, uid))');
const INV_SEEN = new Set();
const invSig = (base) => crypto.createHmac('sha256', BOT_TOKEN || 'dev').update(base).digest('hex').slice(0, 10);
function invToken(uid, kind, ex) { const base = 'du' + uid + '_' + kind + '_' + (ex || 'x') + '_' + Date.now().toString(36); return base + '_' + invSig(base); }
function duelInvited(u, tok) {
  const m = /^du(\d{1,15})_([a-z0-9]{1,6})_([a-z0-9]{1,10})_([a-z0-9]{6,10})_([a-f0-9]{10})$/.exec(tok); if (!m) return;
  const from = Number(m[1]), kind = m[2], ex = kind === 'round' ? m[3] : '', now = Date.now(), ts = parseInt(m[4], 36);
  if (invSig(tok.slice(0, tok.lastIndexOf('_'))) !== m[5] || from === u.id || now - ts > 7 * 864e5 || !DUEL[kind] || (kind === 'round' && !DUEL_EX[ex])) return;
  const o = q.user.get(from); if (!o) return;
  if (db.prepare('INSERT OR IGNORE INTO duel_inv (tok, uid) VALUES (?, ?)').run(tok, u.id).changes === 0) return; // эту ссылку человек уже открывал
  if (dq.pair.get(from, u.id).n || dq.open.get(from).n >= 5) return;
  dq.add.run(from, u.id, kind, ex, now);
  notify(from, u.name + ' открыл твой вызов на дуэль: ' + duelTitle({ kind, ex }) + '.');
}

/* ---------- Резервные копии базы ---------- */
// Раз в сутки — копия на диске (храним 14 штук), раз в неделю — файл базы владельцу в Telegram, чтобы рейтинг пережил даже потерю диска.
const BK_DIR = path.join(DATA_DIR, 'backup');
function backupNow() {
  fs.mkdirSync(BK_DIR, { recursive: true });
  const f = path.join(BK_DIR, 'kuznya-' + new Date().toISOString().slice(0, 10) + '.db');
  try { fs.rmSync(f, { force: true }); db.exec("VACUUM INTO '" + f.replace(/'/g, "''") + "'"); } catch (e) { console.error('backup', e && e.message); return null; }
  fs.readdirSync(BK_DIR).filter((x) => /^kuznya-.*\.db$/.test(x)).sort().slice(0, -14).forEach((x) => fs.rmSync(path.join(BK_DIR, x), { force: true }));
  return f;
}
async function backupSend(f) {
  if (!BOT_TOKEN || !OWNER_ID || !f) return false;
  const fd = new FormData(); fd.append('chat_id', String(OWNER_ID)); fd.append('caption', 'Резервная копия базы Кузни: участников ' + q.count.get().n + '. Сохрани файл — по нему можно восстановить рейтинг.');
  fd.append('document', new Blob([fs.readFileSync(f)]), path.basename(f));
  try { const j = await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendDocument', { method: 'POST', body: fd, signal: AbortSignal.timeout(60000) }).then((r) => r.json()); return !!j.ok; } catch (e) { return false; }
}
function backupTick() {
  const mark = path.join(BK_DIR, 'sent.txt'), today = new Date().toISOString().slice(0, 10);
  if (fs.existsSync(path.join(BK_DIR, 'kuznya-' + today + '.db'))) return;
  const f = backupNow(); if (!f) return;
  let last = 0; try { last = Number(fs.readFileSync(mark, 'utf8')) || 0; } catch (e) {}
  if (Date.now() - last > 6.5 * 864e5) backupSend(f).then((ok) => { if (ok) fs.writeFileSync(mark, String(Date.now())); });
}
setTimeout(backupTick, 60000); setInterval(backupTick, 3600e3);

/* ---------- Дуэли ---------- */
const openBtn = (text) => (APP_URL ? { reply_markup: { inline_keyboard: [[{ text: text || 'Открыть Кузню', web_app: { url: APP_URL } }]] } } : {});
function notify(uid, text) { if (BOT_TOKEN) tgApi('sendMessage', Object.assign({ chat_id: uid, text }, openBtn())).catch(() => {}); }
const dq = {
  mine: db.prepare("SELECT * FROM duels WHERE (a = ?1 OR b = ?1) AND (status != 'done' OR t1 > ?2) ORDER BY id DESC LIMIT 30"),
  active: db.prepare("SELECT * FROM duels WHERE (a = ?1 OR b = ?1) AND status = 'active'"),
  get: db.prepare('SELECT * FROM duels WHERE id = ?'),
  open: db.prepare("SELECT COUNT(*) n FROM duels WHERE (a = ?1 OR b = ?1) AND status != 'done'"),
  pair: db.prepare("SELECT COUNT(*) n FROM duels WHERE ((a = ?1 AND b = ?2) OR (a = ?2 AND b = ?1)) AND status != 'done'"),
  add: db.prepare("INSERT INTO duels (a, b, kind, ex, status, created) VALUES (?, ?, ?, ?, 'pending', ?)"),
  start: db.prepare("UPDATE duels SET status = 'active', t0 = ?, t1 = ? WHERE id = ? AND status = 'pending'"),
  del: db.prepare("DELETE FROM duels WHERE id = ? AND status = 'pending'"),
  stale: db.prepare("DELETE FROM duels WHERE status = 'pending' AND created < ?"),
  done: db.prepare("UPDATE duels SET status = 'done', win = ?, t1 = ? WHERE id = ? AND status = 'active'"),
  ptsA: db.prepare('UPDATE duels SET sa = sa + ? WHERE id = ?'), ptsB: db.prepare('UPDATE duels SET sb = sb + ? WHERE id = ?'),
  oneA: db.prepare('UPDATE duels SET sa = ?, da = 1 WHERE id = ? AND da = 0'), oneB: db.prepare('UPDATE duels SET sb = ?, db = 1 WHERE id = ? AND db = 0'),
  rivals: db.prepare('SELECT id, name, xp FROM users WHERE id != ? AND hidden = 0 ORDER BY seen_t DESC LIMIT 40'),
};
const duelTitle = (d) => (d.kind === 'round' ? 'раунд, ' + (DUEL_EX[d.ex] || d.ex).toLowerCase() : DUEL[d.kind].name);
function duelSettle(d, now) { // подводим итог, если время вышло или в раунде оба сделали подход
  if (d.status !== 'active' || !(now >= d.t1 || (d.kind === 'round' && d.da && d.db))) return;
  const win = d.sa > d.sb ? d.a : d.sb > d.sa ? d.b : 0;
  if (!dq.done.run(win, Math.min(now, d.t1), d.id).changes) return;
  const A = q.user.get(d.a), B = q.user.get(d.b); if (!A || !B) return;
  const prize = DUEL[d.kind].prize, sc = Math.round(d.sa) + ' : ' + Math.round(d.sb);
  if (win && Math.min(d.sa, d.sb) > 0) { const W = win === d.a ? A : B, L = win === d.a ? B : A; q.gift.run(W.id, prize, 'Победа в дуэли: ' + L.name); addPoints(W.id, userDay(W, NaN, now), prize); }
  q.act.run(d.a, now, 'duel', 'end'); q.act.run(d.b, now, 'duel', 'end');
  const txt = (me, him, my, his) => 'Дуэль с ' + him.name + ' (' + duelTitle(d) + ') окончена. Счёт ' + Math.round(my) + ' : ' + Math.round(his) + '. ' + (!win ? 'Ничья.' : win === me.id ? 'Победа за тобой!' : 'В этот раз победил соперник.');
  notify(d.a, txt(A, B, d.sa, d.sb)); notify(d.b, txt(B, A, d.sb, d.sa));
}
function duelScore(uid, ex, reps, pts, duelId, now) {
  for (const d of dq.active.all(uid)) {
    if (now >= d.t1) { duelSettle(d, now); continue; }
    const isA = d.a === uid;
    if (d.kind === 'round') { if (d.id !== duelId || d.ex !== ex) continue; (isA ? dq.oneA : dq.oneB).run(reps, d.id); duelSettle(dq.get.get(d.id), now); }
    else (isA ? dq.ptsA : dq.ptsB).run(pts, d.id);
  }
}
// Раунд идёт вживую: оба подтверждают готовность, общий отсчёт, счёт соперника виден каждую секунду
const LIVE = new Map(), LIVE_WIN = (ex) => (ex === 'plank' ? 120 : 60);
function duelLive(me, b, now) {
  const d = dq.get.get(Number(b.id) || 0);
  if (!d || (d.a !== me.id && d.b !== me.id) || d.kind !== 'round') return null;
  const isA = d.a === me.id, opp = isA ? d.b : d.a, rule = RULES[d.ex], win = LIVE_WIN(d.ex);
  if (d.status !== 'active') return { now, st: d.status === 'done' ? 'done' : 'gone', my: Math.round(isA ? d.sa : d.sb), his: Math.round(isA ? d.sb : d.sa), win };
  let L = LIVE.get(d.id); if (!L) { L = { t: {}, n: {}, go: 0, end: 0 }; LIVE.set(d.id, L); }
  const fresh = (id) => now - (L.t[id] || 0) < 4000;
  if (!L.pose) L.pose = {};
  if (Array.isArray(b.pose) && b.pose.length <= 64) L.pose[me.id] = { p: b.pose.map((v) => Math.round(Number(v) || 0)), t: now }; // схема движений, если игрок согласился её показывать
  else if (b.pose === 0) delete L.pose[me.id];
  if (!L.go) {
    if (b.ready && !(isA ? d.da : d.db)) L.t[me.id] = now; else delete L.t[me.id];
    if (fresh(d.a) && fresh(d.b)) { L.go = now + 5000; L.end = L.go + win * 1000; }
  } else {
    L.t[me.id] = now;
    if (now >= L.go) { const cap = Math.min(rule.set, Math.floor((Math.min(now, L.end) - L.go) / 1000 / rule.min) + 2); L.n[me.id] = Math.max(L.n[me.id] || 0, Math.min(cap, Math.max(0, Math.floor(Number(b.n) || 0)))); }
    if (b.done || now > L.end + 1500) (isA ? dq.oneA : dq.oneB).run(L.n[me.id] || 0, d.id);
    if (now > L.end + 12000) { dq.oneA.run(L.n[d.a] || 0, d.id); dq.oneB.run(L.n[d.b] || 0, d.id); } // соперник пропал: берём его последний счёт
    const cur = dq.get.get(d.id); if (cur.da && cur.db) { duelSettle(cur, now); LIVE.delete(d.id); }
  }
  const e = dq.get.get(d.id);
  return { now, st: e.status === 'done' ? 'done' : !L.go ? 'wait' : now < L.go ? 'count' : 'run', go: L.go, end: L.end, win, oppReady: fresh(opp), my: e.status === 'done' ? Math.round(isA ? e.sa : e.sb) : L.n[me.id] || 0, his: e.status === 'done' ? Math.round(isA ? e.sb : e.sa) : L.n[opp] || 0, hp: L.pose[opp] && now - L.pose[opp].t < 2500 ? L.pose[opp].p : null };
}
function duelApi(me, req, res, p, b) {
  const now = Date.now();
  if (p === '/api/duel/live' && req.method === 'POST') { const r = duelLive(me, b, now); return r ? send(res, 200, r) : send(res, 400, { error: 'gone' }); }
  if (p === '/api/duels' && req.method === 'GET') {
    dq.stale.run(now - 48 * 3600e3);
    dq.active.all(me.id).forEach((d) => duelSettle(d, now));
    const list = dq.mine.all(me.id, now - 7 * 864e5).map((d) => { const isA = d.a === me.id, o = q.user.get(isA ? d.b : d.a);
      return { id: d.id, kind: d.kind, ex: d.ex, status: d.status, mine: isA, my: Math.round(isA ? d.sa : d.sb), his: Math.round(isA ? d.sb : d.sa), myDone: !!(isA ? d.da : d.db), hisDone: !!(isA ? d.db : d.da), t1: d.t1, oppWaiting: (() => { const L = LIVE.get(d.id); return !!(L && !L.go && now - (L.t[isA ? d.b : d.a] || 0) < 4000); })(), win: d.win === 0 ? 0 : d.win === me.id ? 1 : -1, opp: { id: o ? o.id : 0, name: o ? o.name : '—' } }; });
    return send(res, 200, { now, list, rivals: dq.rivals.all(me.id), kinds: DUEL, exs: DUEL_EX });
  }
  if (p === '/api/duel' && req.method === 'POST') {
    const to = Number(b.to), kind = String(b.kind || ''), ex = kind === 'round' ? String(b.ex || '') : '';
    const o = Number.isSafeInteger(to) && to !== me.id ? q.user.get(to) : null;
    if (!o || o.hidden || !DUEL[kind] || (kind === 'round' && !DUEL_EX[ex])) return send(res, 400, { error: 'params' });
    if (dq.open.get(me.id).n >= 5) return send(res, 400, { error: 'many' });
    if (dq.pair.get(me.id, to).n) return send(res, 400, { error: 'pair' });
    const id = Number(dq.add.run(me.id, to, kind, ex, now).lastInsertRowid); q.act.run(me.id, now, 'duel', 'call');
    notify(to, me.name + ' вызывает тебя на дуэль: ' + duelTitle({ kind, ex }) + '. Открой Кузню, чтобы принять вызов.');
    return send(res, 200, { ok: true, id });
  }
  if (p === '/api/duel/invite' && req.method === 'POST') { // картинка-вызов, которую можно отправить человеку или в чат
    const kind = String(b.kind || ''), ex = kind === 'round' ? String(b.ex || '') : '';
    if (!DUEL[kind] || (kind === 'round' && !DUEL_EX[ex])) return send(res, 400, { error: 'params' });
    const tok = invToken(me.id, kind, ex), link = BOT_NAME ? 'https://t.me/' + BOT_NAME + '?startapp=' + tok : '';
    const text = 'Вызов на дуэль! ' + me.name + ' зовёт: ' + (kind === 'round' ? (DUEL_EX[ex] || ex).toLowerCase() + ', кто больше за ' + (ex === 'plank' ? 'две минуты' : 'минуту') : 'кто наберёт больше очков за ' + ({ day: 'сутки', d3: 'три дня', week: 'неделю' }[kind] || DUEL[kind].name)) + '. Принимаешь?';
    q.act.run(me.id, now, 'duel', 'invite');
    if (!BOT_TOKEN || !link || !APP_URL) return send(res, 200, { ok: true, tok, link, text, prepared: null });
    return tgApi('savePreparedInlineMessage', { user_id: me.id, allow_user_chats: true, allow_group_chats: true, allow_channel_chats: true,
      result: { type: 'photo', id: 'du' + now.toString(36), photo_url: APP_URL + '/duel.jpg?v=' + BUILD, thumbnail_url: APP_URL + '/duel.jpg?v=' + BUILD, photo_width: 1280, photo_height: 960, caption: text, reply_markup: { inline_keyboard: [[{ text: '⚔ Принять вызов', url: link }]] } } })
      .then((j) => send(res, 200, { ok: true, tok, link, text, prepared: j && j.ok ? j.result.id : null }), () => send(res, 200, { ok: true, tok, link, text, prepared: null }));
  }
  if (p === '/api/duel/act' && req.method === 'POST') {
    const d = dq.get.get(Number(b.id) || 0), act = String(b.do || '');
    if (!d || (d.a !== me.id && d.b !== me.id) || d.status !== 'pending') return send(res, 400, { error: 'gone' });
    if (act === 'accept' && d.b === me.id) { dq.start.run(now, now + DUEL[d.kind].h * 3600e3, d.id); q.act.run(me.id, now, 'duel', 'accept'); notify(d.a, 'Вызов принят! ' + me.name + ' в дуэли: ' + duelTitle(d) + '. Открой Кузню.'); }
    else if ((act === 'decline' && d.b === me.id) || (act === 'cancel' && d.a === me.id)) { dq.del.run(d.id); if (act === 'decline') notify(d.a, 'Дуэль не состоится: ' + me.name + ' — отказ.'); }
    else return send(res, 400, { error: 'params' });
    return send(res, 200, { ok: true });
  }
  return null;
}

/* ---------- Оплата звёздами Telegram ---------- */
const tgApi = (method, payload) => fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/' + method, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload || {}), signal: AbortSignal.timeout(65000) }).then((r) => r.json());
function grantFreeze(uid, n, charge, stars) { if (!q.pay.run(String(charge), uid, n, stars, Date.now()).changes) return false; q.addFreeze.run(n, uid); q.act.run(uid, Date.now(), 'buy', String(n)); return true; }
function grantMorning(uid, charge, stars) { if (!q.pay.run(String(charge), uid, 0, stars, Date.now()).changes) return false; q.setMorning.run(uid); q.act.run(uid, Date.now(), 'buy', 'morning'); return true; }
const payOf = (payload) => { const m = /^(frz|mrn):(\d{1,15}):(1|3):\d+$/.exec(String(payload || '')); return m ? { kind: m[1], uid: Number(m[2]), n: Number(m[3]), price: m[1] === 'mrn' ? MRN : FRZ[Number(m[3])] } : null; };
async function onUpdate(up) {
  const pq = up.pre_checkout_query;
  if (pq) { const o = payOf(pq.invoice_payload), ok = !!(o && pq.currency === 'XTR' && pq.total_amount === o.price && q.user.get(o.uid));
    await tgApi('answerPreCheckoutQuery', ok ? { pre_checkout_query_id: pq.id, ok: true } : { pre_checkout_query_id: pq.id, ok: false, error_message: 'Покупка устарела. Откройте Кузню и попробуйте ещё раз.' }); return; }
  const m = up.message; if (!m) return;
  if (typeof m.text === 'string' && /^\/start\b/.test(m.text) && m.chat && m.chat.type === 'private') { // приветствие с баннером и кнопкой входа
    const name = (m.from && m.from.first_name) || '', cap = (name ? name + ', добро' : 'Добро') + ' пожаловать в Кузню!\n\nПоставь телефон напротив себя — камера сама считает повторения.\n\n🔥 Серия дней, уровни и рейтинг\n☀️ Утренняя зарядка на 5 минут\n⚔️ Дуэли с друзьями\n\nЖми кнопку ниже и сделай первый подход.';
    let j = null; if (APP_URL) j = await tgApi('sendPhoto', Object.assign({ chat_id: m.chat.id, photo: WELCOME_ID || APP_URL + '/welcome.jpg?v=' + BUILD, caption: cap }, openBtn('Открыть Кузню'))).catch(() => null);
    if (j && j.ok) { const ph = j.result.photo; if (ph && ph.length) WELCOME_ID = ph[ph.length - 1].file_id; } else await tgApi('sendMessage', Object.assign({ chat_id: m.chat.id, text: cap }, openBtn('Открыть Кузню')));
    return;
  }
  if (m.successful_payment) { const sp = m.successful_payment, o = payOf(sp.invoice_payload); if (o && (o.kind === 'mrn' ? grantMorning(o.uid, sp.telegram_payment_charge_id, sp.total_amount) : grantFreeze(o.uid, o.n, sp.telegram_payment_charge_id, sp.total_amount))) await tgApi('sendMessage', { chat_id: m.chat.id, text: o.kind === 'mrn' ? 'Оплата прошла. «Утренняя зарядка» открыта навсегда — она уже в Кузне.' : 'Оплата прошла. Заморозок добавлено: ' + o.n + '. Они уже в Кузне.' }); return; }
  if (OWNER_ID && m.chat && m.chat.type === 'private' && String(m.chat.id) !== String(OWNER_ID) && !/^\//.test(m.text || '')) { await tgApi('forwardMessage', { chat_id: OWNER_ID, from_chat_id: m.chat.id, message_id: m.message_id }); return; } // обращения пересылаем владельцу
  if (typeof m.text === 'string' && /^\/paysupport/.test(m.text)) await tgApi('sendMessage', { chat_id: m.chat.id, text: 'Вопросы по оплате: опишите, что случилось, одним сообщением в этом чате — владелец Кузни увидит обращение и ответит.' });
}
let WELCOME_ID = '';
function botSetup() { // описание бота и команды: видны в пустом чате и в меню
  tgApi('setMyCommands', { commands: [{ command: 'start', description: 'Открыть Кузню' }, { command: 'paysupport', description: 'Вопросы по оплате' }] }).catch(() => {});
  tgApi('setMyDescription', { description: 'Кузня — тренировки, где повторения считает камера телефона. Серия дней, уровни, рейтинг, дуэли с друзьями и утренняя зарядка на 5 минут. Нажми «Запустить».' }).catch(() => {});
  tgApi('setMyShortDescription', { short_description: 'Фитнес-трекер: камера считает повторения, серия дней, дуэли и рейтинг.' }).catch(() => {});
}
async function botLoop() { // получаем события оплаты длинным опросом
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let off = 0;
  for (;;) {
    try { const j = await tgApi('getUpdates', { offset: off, timeout: 50, allowed_updates: ['pre_checkout_query', 'message'] });
      if (!j.ok) { await wait(j.error_code === 409 ? 60000 : 5000); continue; }
      for (const up of j.result) { off = up.update_id + 1; try { await onUpdate(up); } catch (e) { console.error('update', e && e.message); } }
    } catch (e) { await wait(5000); }
  }
}
if (BOT_TOKEN && !process.env.NO_BOT_POLL) { botSetup(); botLoop(); }

/* ---------- Рейтинг ---------- */
function board(me, ex, from, to) {
  let rows;
  if (ex === 'streak') rows = db.prepare('SELECT id, name, streak v FROM users WHERE hidden = 0 AND streak > 0 AND streak_last >= ?').all(dayShift(to, -1));
  else if (ex === 'xp' && !from) rows = db.prepare('SELECT id, name, xp v FROM users WHERE hidden = 0 AND xp > 0').all();
  else if (ex === 'xp') rows = db.prepare('SELECT u.id, u.name, SUM(p.xp) v FROM points p JOIN users u ON u.id = p.user_id WHERE u.hidden = 0 AND p.day BETWEEN ? AND ? GROUP BY u.id').all(from, to);
  else {
    const list = BOARD_EX[ex] || [ex];
    rows = db.prepare('SELECT u.id, u.name, SUM(r.amount) v FROM reps r JOIN users u ON u.id = r.user_id WHERE u.hidden = 0 AND r.ex IN (' + list.map(() => '?').join(',') + ') AND r.day BETWEEN ? AND ? GROUP BY u.id').all(...list, from || '0000-00-00', to);
  }
  rows = rows.filter((r) => r.v > 0).sort((a, b) => b.v - a.v || a.id - b.id);
  const idx = rows.findIndex((r) => r.id === me.id);
  return { total: rows.length, me: idx < 0 ? null : { rank: idx + 1, v: rows[idx].v }, top: rows.slice(0, 50).map((r, i) => ({ rank: i + 1, id: r.id, name: r.name, v: r.v, me: r.id === me.id })) };
}

/* ---------- API ---------- */
const send = (res, code, obj) => { const b = JSON.stringify(obj); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(b); };
function body(req, limit = 100000) {
  return new Promise((ok, bad) => { let n = 0; const ch = []; req.on('data', (c) => { n += c.length; if (n > limit) { bad(new Error('big')); req.destroy(); } else ch.push(c); }); req.on('end', () => { try { ok(JSON.parse(Buffer.concat(ch).toString() || '{}')); } catch (e) { bad(e); } }); req.on('error', bad); });
}
async function api(req, res, url) {
  const p = url.pathname;
  if (!BOT_TOKEN && !DEV) return send(res, 503, { error: 'no_bot_token' });
  const me = auth(req);
  if (!me) return send(res, 401, { error: 'auth' });
  { const now = Date.now(); if (now - (me.seen_t || 0) > 30000) { q.touch.run(now, me.id); q.visit.run(me.id, statDay(now)); } }
  const pub = (u) => ({ id: u.id, name: u.name, owner: !!u.is_owner, freezes: u.freezes || 0, morning: !!(u.morning || u.is_owner), mornPrice: MRN, frzDay: u.frz_day || '', xp: u.xp, streak: u.streak, streakLast: u.streak_last, invited: q.invited.get(u.id).n, users: u.is_owner ? q.count.get().n : undefined });
  const takeGifts = () => { const g = q.gifts.all(me.id); if (g.length) q.delGifts.run(me.id); return g.map((x) => ({ xp: x.xp, text: x.text })); };

  if (p === '/api/me' && req.method === 'GET') {
    let state = null; try { state = me.state ? JSON.parse(me.state) : null; } catch {}
    const to = url.searchParams.get('lastTo'), from = url.searchParams.get('lastFrom');
    const league = DAY_RE.test(from || '') && DAY_RE.test(to || '') ? board(me, 'xp', from, to).me : null; // место в прошлой неделе
    return send(res, 200, { me: pub(me), state, league, bot: BOT_NAME, gifts: takeGifts() });
  }
  // Фоновая музыка: файлы лежат в папке данных, а не в коде; загружает владелец, играет у всех
  if (p === '/api/music' || p.startsWith('/api/music/')) {
    if (!me.is_owner && req.method !== 'GET') return send(res, 403, { error: 'owner_only' }); // слушают все, меняет список только владелец
    const dir = path.join(DATA_DIR, 'music'); fs.mkdirSync(dir, { recursive: true });
    const AUD = /\.(mp3|m4a)$/i, list = () => fs.readdirSync(dir).filter((f) => AUD.test(f)).sort();
    const safe = (n) => String(n || '').normalize('NFC').replace(/[^\p{L}\p{N} ._()-]/gu, '_').replace(/^[. ]+/, '').slice(0, 80);
    if (p === '/api/music' && req.method === 'GET') return send(res, 200, { tracks: list() });
    if (p === '/api/music' && req.method === 'POST') {
      const name = safe(url.searchParams.get('name')), cur = list();
      if (!AUD.test(name)) return send(res, 400, { error: 'bad_type' });
      if (cur.length >= 20 && !cur.includes(name)) return send(res, 400, { error: 'too_many' });
      const buf = await new Promise((ok, bad) => { let n = 0; const ch = []; req.on('data', (c) => { n += c.length; if (n > 25e6) { bad(new Error('big')); req.destroy(); } else ch.push(c); }); req.on('end', () => ok(Buffer.concat(ch))); req.on('error', bad); });
      if (buf.length < 1000) return send(res, 400, { error: 'empty' });
      fs.writeFileSync(path.join(dir, name), buf);
      return send(res, 200, { tracks: list() });
    }
    let f = ''; try { f = safe(decodeURIComponent(p.slice('/api/music/'.length))); } catch {}
    if (!f || !list().includes(f)) return send(res, 404, { error: 'not_found' });
    const file = path.join(dir, f);
    if (req.method === 'DELETE') { fs.unlinkSync(file); return send(res, 200, { tracks: list() }); }
    if (req.method === 'GET') { res.writeHead(200, { 'content-type': /\.m4a$/i.test(f) ? 'audio/mp4' : 'audio/mpeg', 'content-length': fs.statSync(file).size, 'cache-control': 'private, max-age=86400' }); fs.createReadStream(file).pipe(res); return; }
    return send(res, 405, { error: 'method' });
  }
  if (p === '/api/state' && req.method === 'PUT') {
    const b = await body(req, 200000);
    if (!b.state || typeof b.state !== 'object') return send(res, 400, { error: 'state' });
    q.setState.run(JSON.stringify(b.state), Number(b.state.t) || Date.now(), me.id);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/log' && req.method === 'POST') {
    const b = await body(req);
    const items = Array.isArray(b.items) ? b.items.slice(0, 50) : [], now = Date.now();
    for (const it of items) {
      const id = String(it.id || '').slice(0, 40); if (!id) continue;
      if (q.seen.run(me.id + ':' + id, now).changes === 0) continue; // повтор отправки
      const u = q.user.get(me.id);
      // время события: часы телефона принимаются только между прошлым событием и текущим моментом сервера
      let t = Number(it.t) || now; t = Math.max(u.last_t || 0, Math.min(t, now)); if (now - t > 36 * 3600e3) t = now;
      const day = userDay(u, Number(b.tz), t), ex = String(it.ex || ''), kind = String(it.kind || '');
      const rule = RULES[ex];
      if (rule && it.cam === 1) {
        const asked = Math.floor(Number(it.amount) || 0); if (asked <= 0) continue;
        let ok = Math.min(asked, rule.set), why = ok < asked ? 'слишком длинный подход: ' + ex + ' ' + asked : '';
        if (u.last_t) { const byTime = Math.floor(((t - u.last_t) / 1000 + 5) / rule.min); if (byTime < ok) { ok = Math.max(0, byTime); why = 'темп быстрее возможного: ' + ex + ' ' + asked; } }
        const had = (q.dayReps.get(u.id, day, ex) || { amount: 0 }).amount;
        if (had + ok > rule.day) { ok = Math.max(0, rule.day - had); why = 'дневной потолок: ' + ex; }
        if (why) q.flag.run((day + ' ' + why).slice(0, 120), u.id);
        q.setLast.run(t, u.id);
        if (ok <= 0) continue;
        q.addReps.run(u.id, day, ex, ok); q.act.run(u.id, now, 'reps', ex + ':' + ok);
        duelScore(u.id, ex, ok, ok * rule.pts, Number(it.duel) || 0, now);
        if (addPoints(u.id, day, ok * rule.pts) === 0) q.flag.run(day + ' дневной потолок очков', u.id);
        if (day > u.streak_last) { // ударный режим считает сервер и только по подходам с камерой
          let cont = u.streak_last === dayShift(day, -1);
          if (!cont && u.streak > 0 && u.streak_last === dayShift(day, -2)) { // пропущен ровно один день: спасает заморозка
            const key = 'frz:' + dayShift(day, -1);
            if (!q.claim.run(u.id, key).changes) cont = true; // её уже списало приложение
            else if (q.useFreeze.run(dayShift(day, -1), u.id).changes) { cont = true; q.act.run(u.id, now, 'freeze', ''); } else q.unclaim.run(u.id, key);
          }
          const streak = cont ? u.streak + 1 : 1;
          q.setStreak.run(streak, streak, day, u.id);
          if (MILE[streak] && q.claim.run(u.id, 'mile:' + streak + ':' + day).changes) addPoints(u.id, day, MILE[streak]);
        }
        if (u.referred_by && !u.ref_rewarded && q.activeDays.get(u.id).n >= 2) { // друг тренировался с камерой в два разных дня
          q.refDone.run(u.id); q.gift.run(u.referred_by, 200, 'Друг ' + u.name + ' втянулся в тренировки'); q.gift.run(u.id, 100, 'Бонус за вход по приглашению');
          addPoints(u.referred_by, userDay(q.user.get(u.referred_by), NaN, now), 200); addPoints(u.id, day, 100);
        }
      } else if (kind === 'freeze') { // приложение спасло серию заморозкой: списываем один раз за пропущенный день
        const md = String(it.day || '');
        if (DAY_RE.test(md) && q.claim.run(u.id, 'frz:' + md).changes) { if (q.useFreeze.run(md, u.id).changes) q.act.run(u.id, now, 'freeze', ''); else q.unclaim.run(u.id, 'frz:' + md); }
      } else if (kind) { if (['quest', 'done', 'boss', 'league'].includes(kind)) q.act.run(u.id, now, kind, ''); // бонусы: каждый не чаще положенного и только при настоящей активности с камерой
        const dayPts = (q.dayPts.get(u.id, day) || { xp: 0 }).xp, wk = mondayOf(day);
        if (kind === 'quest' && dayPts >= 20 && q.claimCount.get(u.id, 'quest:' + day + ':%').n < 3 && q.claim.run(u.id, 'quest:' + day + ':' + String(it.q || '').slice(0, 20)).changes) addPoints(u.id, day, 40);
        else if (kind === 'done' && dayPts >= 60 && q.claim.run(u.id, 'done:' + day).changes) addPoints(u.id, day, 100);
        else if (kind === 'boss' && q.rangePts.get(u.id, wk, day).n >= 500 && q.claim.run(u.id, 'boss:' + wk).changes) addPoints(u.id, day, 150);
        else if (kind === 'league') { const lw = dayShift(wk, -7), r = board(u, 'xp', lw, dayShift(lw, 6)).me; if (r && r.rank <= 3 && q.claim.run(u.id, 'league:' + lw).changes) addPoints(u.id, day, [300, 200, 100][r.rank - 1]); }
      }
    }
    return send(res, 200, { ok: true, me: pub(q.user.get(me.id)), gifts: takeGifts() });
  }
  if (p === '/api/board' && req.method === 'GET') {
    const ex = url.searchParams.get('ex') || 'xp', from = url.searchParams.get('from') || '', to = url.searchParams.get('to') || '';
    if (!(ex === 'xp' || ex === 'streak' || EXERCISES.includes(ex)) || !DAY_RE.test(to) || (from && !DAY_RE.test(from))) return send(res, 400, { error: 'params' });
    return send(res, 200, board(me, ex, from, to));
  }
  if (p === '/api/reset' && req.method === 'POST') { q.reset.run(me.id); q.delReps.run(me.id); q.delPts.run(me.id); q.delClaims.run(me.id); return send(res, 200, { ok: true }); }
  if (p === '/api/admin/hide' && req.method === 'POST') {
    if (!me.is_owner) return send(res, 403, { error: 'owner_only' });
    const b = await body(req); q.hide.run(b.hidden ? 1 : 0, Number(b.id) || 0);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/duels' || p === '/api/duel' || p === '/api/duel/invite' || p === '/api/duel/act' || p === '/api/duel/live') { const r = duelApi(me, req, res, p, req.method === 'POST' ? await body(req) : {}); if (r !== null) return r; }
  if (p === '/api/morning/invoice' && req.method === 'POST') {
    if (me.morning || me.is_owner) return send(res, 200, { me: pub(me) });
    if (!BOT_TOKEN) { if (!DEV) return send(res, 503, { error: 'no_bot_token' }); grantMorning(me.id, 'dev-' + Date.now(), 0); return send(res, 200, { me: pub(q.user.get(me.id)) }); }
    const j = await tgApi('createInvoiceLink', { title: 'Утренняя зарядка', description: 'Пятиминутная зарядка на всё тело с подсчётом повторений камерой. Открывается навсегда.', payload: 'mrn:' + me.id + ':1:' + Date.now(), currency: 'XTR', prices: [{ label: 'Утренняя зарядка', amount: MRN }] });
    if (!j || !j.ok) return send(res, 502, { error: 'invoice' });
    return send(res, 200, { link: j.result });
  }
  if (p === '/api/freeze' && req.method === 'GET') return send(res, 200, { prices: FRZ, max: FRZ_MAX, have: me.freezes || 0, pay: !!BOT_TOKEN || DEV });
  if (p === '/api/freeze/invoice' && req.method === 'POST') {
    const b = await body(req), n = Number(b.n) === 3 ? 3 : 1;
    if ((me.freezes || 0) >= FRZ_MAX) return send(res, 400, { error: 'max' });
    if (!BOT_TOKEN) { // без бота платить нечем; в режиме разработки выдаём сразу, чтобы проверить экран
      if (!DEV) return send(res, 503, { error: 'no_bot_token' });
      grantFreeze(me.id, n, 'dev-' + Date.now(), 0); return send(res, 200, { me: pub(q.user.get(me.id)) });
    }
    const j = await tgApi('createInvoiceLink', { title: n === 3 ? 'Заморозка серии ×3' : 'Заморозка серии', description: 'Спасает серию дней, если пропущен один день. ' + (n === 3 ? 'Три штуки.' : 'Одна штука.'), payload: 'frz:' + me.id + ':' + n + ':' + Date.now(), currency: 'XTR', prices: [{ label: 'Заморозка серии', amount: FRZ[n] }] });
    if (!j || !j.ok) return send(res, 502, { error: 'invoice' });
    return send(res, 200, { link: j.result });
  }
  if (p === '/api/admin/backup' && req.method === 'POST') { // владелец: копия базы сейчас, файлом в Telegram
    if (!me.is_owner) return send(res, 403, { error: 'owner' });
    const f = backupNow(), sent = await backupSend(f);
    return send(res, 200, { ok: !!f, sent, persistent: !!process.env.RAILWAY_VOLUME_MOUNT_PATH || !!process.env.DATA_DIR });
  }
  if (p === '/api/track' && req.method === 'POST') { // действия в приложении и отметка «я в сети»
    const b = await body(req), now = Date.now(), items = Array.isArray(b.items) ? b.items.slice(0, 20) : [];
    q.touch.run(now, me.id); q.visit.run(me.id, statDay(now));
    for (const it of items) { const k = String(it.k || ''); if (TRACK.has(k)) q.act.run(me.id, now, k, String(it.i || '').slice(0, 40)); }
    return send(res, 200, { ok: true });
  }
  if (p === '/api/admin/stats' && req.method === 'GET') {
    if (!me.is_owner) return send(res, 403, { error: 'owner_only' });
    const now = Date.now(), day = statDay(now), yd = statDay(now - 864e5), dayStart = Date.parse(day + 'T00:00:00Z') - STAT_TZ * 60000;
    const n = (sql, ...a) => db.prepare(sql).get(...a).n;
    const REPD = '(SELECT COUNT(DISTINCT day) FROM reps r WHERE r.user_id = users.id)';
    const funnel = [
      ['Открыли приложение', n('SELECT COUNT(*) n FROM users')],
      ['Заполнили анкету', n("SELECT COUNT(*) n FROM users WHERE state LIKE '%\"profile\":{%' OR id IN (SELECT user_id FROM acts WHERE kind = 'onb')")],
      ['Запустили тренировку', n("SELECT COUNT(*) n FROM users WHERE id IN (SELECT user_id FROM acts WHERE kind = 'cam') OR id IN (SELECT user_id FROM reps)")],
      ['Сделали повтор с камерой', n('SELECT COUNT(DISTINCT user_id) n FROM reps')],
      ['Вернулись на другой день', n('SELECT COUNT(*) n FROM users WHERE (SELECT COUNT(*) FROM visits v WHERE v.user_id = users.id) >= 2 OR ' + REPD + ' >= 2')],
      ['Занимались 7 дней и больше', n('SELECT COUNT(*) n FROM users WHERE ' + REPD + ' >= 7')],
    ];
    const users = db.prepare("SELECT id, name, username, created_at, seen_t, xp, streak, (SELECT COALESCE(SUM(amount), 0) FROM reps WHERE user_id = users.id AND day = ?) today, " + REPD + " days, (SELECT COUNT(*) FROM visits v WHERE v.user_id = users.id) vis, (SELECT kind || '|' || info FROM acts WHERE user_id = users.id ORDER BY id DESC LIMIT 1) last FROM users ORDER BY seen_t DESC, created_at DESC LIMIT 200").all(day);
    return send(res, 200, { now, online: n('SELECT COUNT(*) n FROM users WHERE seen_t > ?', now - 150000), today: n('SELECT COUNT(*) n FROM visits WHERE day = ?', day), yesterday: n('SELECT COUNT(*) n FROM visits WHERE day = ?', yd),
      persistent: !!process.env.RAILWAY_VOLUME_MOUNT_PATH || !!process.env.DATA_DIR,
      pays: db.prepare('SELECT COUNT(*) n, COALESCE(SUM(stars), 0) s FROM pays').get(),
      total: funnel[0][1], fresh: n('SELECT COUNT(*) n FROM users WHERE created_at >= ?', dayStart), trained: n('SELECT COUNT(DISTINCT user_id) n FROM reps WHERE day = ?', day), funnel,
      users: users.map((u) => ({ id: u.id, name: u.name, un: u.username || '', created: u.created_at, seen: u.seen_t, on: u.seen_t > now - 150000, xp: u.xp, streak: u.streak, today: u.today, days: u.days, vis: u.vis, last: u.last || '' })) });
  }
  if (p === '/api/admin/user' && req.method === 'GET') {
    if (!me.is_owner) return send(res, 403, { error: 'owner_only' });
    return send(res, 200, { acts: q.userActs.all(Number(url.searchParams.get('id')) || 0) });
  }
  if (p === '/api/admin/users' && req.method === 'GET') {
    if (!me.is_owner) return send(res, 403, { error: 'owner_only' });
    return send(res, 200, { users: q.adminList.all().map((u) => ({ id: u.id, name: u.name, xp: u.xp, streak: u.streak, flags: u.flags, note: u.flag_note, hidden: !!u.hidden })) });
  }
  return send(res, 404, { error: 'not_found' });
}

/* ---------- Статика ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.task': 'application/octet-stream', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.ico': 'image/x-icon' };
http.createServer((req, res) => {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { res.writeHead(400).end(); return; }
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { res.writeHead(400).end(); return; }
  if (p === '/health') { res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }).end('ok ' + BUILD); return; }
  if (p.startsWith('/api/')) { api(req, res, url).catch((e) => { if (!res.headersSent) send(res, e && e.message === 'big' ? 413 : 400, { error: 'bad_request' }); }); return; }
  if (p.endsWith('/')) p += 'index.html';
  if (p === '/index.html') { // подставляем номер сборки, чтобы Telegram не держал старые файлы
    fs.readFile(path.join(ROOT, 'index.html'), 'utf8', (err, html) => {
      if (err) { res.writeHead(500).end(); return; }
      html = html.replace('href="style.css"', 'href="style.css?v=' + BUILD + '"').replace('src="app.js"', 'src="app.js?v=' + BUILD + '"').replace('<title>', '<meta name="build" content="' + BUILD + '">\n<title>');
      res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store', 'permissions-policy': 'camera=(self)' }); res.end(req.method === 'HEAD' ? undefined : html);
    });
    return;
  }
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'content-length': st.size, 'cache-control': p.startsWith('/vendor/') ? 'public, max-age=31536000, immutable' : 'no-store', 'x-content-type-options': 'nosniff', 'permissions-policy': 'camera=(self)' });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
}).listen(PORT, '0.0.0.0', () => console.log('listening on ' + PORT + (BOT_TOKEN ? '' : DEV ? ' (dev auth)' : ' (BOT_TOKEN не задан: профили и рейтинг выключены)')));
