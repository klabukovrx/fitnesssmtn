// Кузня: сервер Telegram Mini App. Статика + API профилей и рейтингов. Без внешних зависимостей.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.join(__dirname, 'public');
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
const q = {
  user: db.prepare('SELECT * FROM users WHERE id = ?'),
  count: db.prepare('SELECT COUNT(*) n FROM users'),
  insert: db.prepare('INSERT INTO users (id, name, username, created_at, is_owner) VALUES (?, ?, ?, ?, ?)'),
  rename: db.prepare('UPDATE users SET name = ?, username = ? WHERE id = ?'),
  setState: db.prepare('UPDATE users SET state = ?, state_t = ? WHERE id = ?'),
  seen: db.prepare('INSERT OR IGNORE INTO seen (id, t) VALUES (?, ?)'),
  addReps: db.prepare('INSERT INTO reps (user_id, day, ex, amount) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, day, ex) DO UPDATE SET amount = amount + excluded.amount'),
  addPts: db.prepare('INSERT INTO points (user_id, day, xp) VALUES (?, ?, ?) ON CONFLICT (user_id, day) DO UPDATE SET xp = xp + excluded.xp'),
  dayPts: db.prepare('SELECT xp FROM points WHERE user_id = ? AND day = ?'),
  bump: db.prepare('UPDATE users SET xp = xp + ?, streak = ?, streak_best = MAX(streak_best, ?), streak_last = ? WHERE id = ?'),
  hide: db.prepare('UPDATE users SET hidden = ? WHERE id = ? AND is_owner = 0'),
  reset: db.prepare('UPDATE users SET xp = 0, streak = 0, streak_best = 0, streak_last = \'\', state = NULL, state_t = 0 WHERE id = ?'),
  delReps: db.prepare('DELETE FROM reps WHERE user_id = ?'), delPts: db.prepare('DELETE FROM points WHERE user_id = ?'),
};

const EXERCISES = ['squat', 'goblet', 'pushup', 'swing', 'deadlift', 'lunge', 'bridge', 'press', 'row', 'plank', 'sideplank', 'vacuum', 'deadbug', 'birddog', 'tgu'];
const BOARD_EX = { squat: ['squat', 'goblet'], plank: ['plank', 'sideplank'] };
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const dayShift = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const nearToday = (day) => DAY_RE.test(day) && Math.abs(new Date(day + 'T12:00:00Z') - Date.now()) < 2 * 864e5;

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
  try { const u = JSON.parse(params.get('user')); return u && Number.isSafeInteger(u.id) ? u : null; } catch { return null; }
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
    u = q.user.get(tgUser.id);
  } else if (u.name !== name) { q.rename.run(name, tgUser.username || null, u.id); u.name = name; }
  if (OWNER_ID != null) u.is_owner = u.id === OWNER_ID ? 1 : 0;
  return u;
}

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
  const pub = (u) => ({ id: u.id, name: u.name, owner: !!u.is_owner, xp: u.xp, streak: u.streak, streakLast: u.streak_last, users: u.is_owner ? q.count.get().n : undefined });

  if (p === '/api/me' && req.method === 'GET') {
    let state = null; try { state = me.state ? JSON.parse(me.state) : null; } catch {}
    const to = url.searchParams.get('lastTo'), from = url.searchParams.get('lastFrom');
    const league = DAY_RE.test(from || '') && DAY_RE.test(to || '') ? board(me, 'xp', from, to).me : null; // место в прошлой неделе
    return send(res, 200, { me: pub(me), state, league, bot: BOT_NAME });
  }
  if (p === '/api/state' && req.method === 'PUT') {
    const b = await body(req, 200000);
    if (!b.state || typeof b.state !== 'object') return send(res, 400, { error: 'state' });
    q.setState.run(JSON.stringify(b.state), Number(b.state.t) || Date.now(), me.id);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/log' && req.method === 'POST') {
    const b = await body(req);
    const items = Array.isArray(b.items) ? b.items.slice(0, 50) : [];
    for (const it of items) {
      const id = String(it.id || '').slice(0, 40), day = String(it.day || ''), ex = String(it.ex || '');
      let amount = Math.floor(Number(it.amount) || 0), xp = Math.floor(Number(it.xp) || 0);
      if (!id || !nearToday(day) || amount < 0 || xp < 0) continue;
      if (q.seen.run(me.id + ':' + id, Date.now()).changes === 0) continue; // повтор отправки
      amount = Math.min(amount, 600); xp = Math.min(xp, amount * 12 + 3000); // грубая защита от накрутки
      const had = (q.dayPts.get(me.id, day) || { xp: 0 }).xp; xp = Math.max(0, Math.min(xp, 6000 - had));
      if (EXERCISES.includes(ex) && amount > 0) q.addReps.run(me.id, day, ex, amount);
      if (xp > 0) {
        q.addPts.run(me.id, day, xp);
        const u = q.user.get(me.id);
        let streak = u.streak, last = u.streak_last;
        if (day > last) { streak = last === dayShift(day, -1) ? streak + 1 : 1; last = day; }
        q.bump.run(xp, streak, streak, last, me.id);
      }
    }
    return send(res, 200, { ok: true, me: pub(q.user.get(me.id)) });
  }
  if (p === '/api/board' && req.method === 'GET') {
    const ex = url.searchParams.get('ex') || 'xp', from = url.searchParams.get('from') || '', to = url.searchParams.get('to') || '';
    if (!(ex === 'xp' || ex === 'streak' || EXERCISES.includes(ex)) || !DAY_RE.test(to) || (from && !DAY_RE.test(from))) return send(res, 400, { error: 'params' });
    return send(res, 200, board(me, ex, from, to));
  }
  if (p === '/api/reset' && req.method === 'POST') { q.reset.run(me.id); q.delReps.run(me.id); q.delPts.run(me.id); return send(res, 200, { ok: true }); }
  if (p === '/api/admin/hide' && req.method === 'POST') {
    if (!me.is_owner) return send(res, 403, { error: 'owner_only' });
    const b = await body(req); q.hide.run(b.hidden ? 1 : 0, Number(b.id) || 0);
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: 'not_found' });
}

/* ---------- Статика ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.task': 'application/octet-stream', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon' };
http.createServer((req, res) => {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { res.writeHead(400).end(); return; }
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { res.writeHead(400).end(); return; }
  if (p === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }).end('ok'); return; }
  if (p.startsWith('/api/')) { api(req, res, url).catch((e) => { if (!res.headersSent) send(res, e && e.message === 'big' ? 413 : 400, { error: 'bad_request' }); }); return; }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'content-length': st.size, 'cache-control': p.startsWith('/vendor/') ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff', 'permissions-policy': 'camera=(self)' });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
}).listen(PORT, '0.0.0.0', () => console.log('listening on ' + PORT + (BOT_TOKEN ? '' : DEV ? ' (dev auth)' : ' (BOT_TOKEN не задан: профили и рейтинг выключены)')));
