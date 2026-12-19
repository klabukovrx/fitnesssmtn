// Кузня: Telegram Mini App. Счётчик повторений по камере + игровая прокачка + личный план.
const BUILD = (document.querySelector('meta[name=build]') || {}).content || '';
const { startDemos, demoTag } = await import('./demos.js?v=' + BUILD);
const tg = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData !== undefined ? window.Telegram.WebApp : null;
const $ = (s) => document.querySelector(s);
const app = $('#app');
const TGU = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
const DEVU = new URLSearchParams(location.search).get('dev'); // локальная проверка: ?dev=1:Имя
const UID = TGU ? TGU.id : DEVU ? DEVU.split(':')[0] : 'local';
const KEY = 'kuznya.v1.' + UID;
let ME = null, online = false, BOT = '';
try { ME = JSON.parse(localStorage.getItem(KEY + '.me') || 'null'); } catch (e) {}
// Владелец может посмотреть приложение глазами обычного участника
let asUser = false; try { asUser = localStorage.getItem(KEY + '.asuser') === '1'; } catch (e) {}
const realOwner = () => !!(ME && ME.owner);
const isOwner = () => realOwner() && !asUser;
function viewChip() { let el = document.getElementById('asUser'); const on = realOwner() && asUser; if (on && !el) { el = document.createElement('button'); el.id = 'asUser'; el.dataset.a = 'view-as'; el.textContent = 'Вид участника · вернуться'; document.body.appendChild(el); } if (el) el.hidden = !on; }
const authHead = () => { const h = {}; if (tg && tg.initData) h['x-init-data'] = tg.initData; if (DEVU) { h['x-dev-user'] = encodeURIComponent(DEVU); const rf = new URLSearchParams(location.search).get('ref'); if (rf) h['x-dev-ref'] = rf; } return h; };
async function api(path, opt = {}) {
  const h = Object.assign({ 'content-type': 'application/json' }, authHead());
  const r = await fetch(path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined });
  if (!r.ok) { const e = new Error('http ' + r.status); e.status = r.status; throw e; }
  return r.json();
}
// Что делает участник: короткие отметки для владельца и сигнал «я в сети» раз в минуту
const TRK = []; let trkTimer = 0;
function trkFlush() { trkTimer = 0; if (!online || (ME && ME.solo)) { TRK.length = 0; return; } const items = TRK.splice(0, 20); api('/api/track', { method: 'POST', body: { items } }).catch(() => {}); }
function track(k, i) { TRK.push({ k, i: i == null ? '' : String(i) }); if (!trkTimer) trkTimer = setTimeout(trkFlush, 3000); }
setInterval(() => { if (!document.hidden && !trkTimer) trkFlush(); }, 60000);
// Очередь результатов для рейтинга: переживает обрыв сети.
let outbox = []; try { outbox = JSON.parse(localStorage.getItem(KEY + '.out') || '[]'); } catch (e) {}
let sending = false;
const outSave = () => { try { localStorage.setItem(KEY + '.out', JSON.stringify(outbox.slice(-300))); } catch (e) {} };
function logEvent(ev) { outbox.push(Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), t: Date.now() }, ev)); outSave(); flush(); }
async function flush() {
  if (sending || !online || !outbox.length) return;
  sending = true; const batch = outbox.slice(0, 50);
  try { const r = await api('/api/log', { method: 'POST', body: { items: batch, tz: -new Date().getTimezoneOffset() } }); outbox = outbox.filter((x) => batch.indexOf(x) < 0); outSave(); if (r.me) setMe(r.me); takeGifts(r.gifts); }
  catch (e) { if (e.status && e.status < 500 && e.status !== 401) { outbox = outbox.filter((x) => batch.indexOf(x) < 0); outSave(); } }
  sending = false; if (outbox.length && online) setTimeout(flush, 3000);
}
function takeGifts(list) { (list || []).forEach((g) => { if (!S.profile || !(g.xp > 0)) return; toast(g.text, '+' + g.xp + ' XP'); grant(Math.min(500, g.xp), 'bonus'); }); if (list && list.length && !run) render(); }
// Ссылка на приложение с меткой пригласившего. Без имени бота остаётся адрес сайта.
const appLink = () => (BOT ? 'https://t.me/' + BOT + '?startapp=ref' + (ME && ME.id ? ME.id : '') : location.origin);
function share(text) {
  track(text === INVITE_TEXT ? 'invite' : 'share');
  const link = appLink(), u = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(text);
  haptic('light');
  try { if (tg && tg.initData && tg.openTelegramLink) { tg.openTelegramLink(u); return; } } catch (e) {}
  if (navigator.share) navigator.share({ text: text + ' ' + link }).catch(() => {}); else window.open(u, '_blank');
}
const INVITE_TEXT = 'Заходи в Кузню: камера сама считает повторения, есть рейтинг и ударный режим. По моей ссылке получишь +100 XP на старте.';
const inviteCard = () => (online ? '<div class="card"><span class="eyebrow">Друзья</span><p class="small" style="margin:6px 0 10px">Позови друга по своей ссылке. Когда он потренируется с камерой в два разных дня, ты получишь 200 XP, а он 100 XP.' + (ME && ME.invited ? ' Уже пришло по твоей ссылке: ' + ME.invited + '.' : '') + '</p><button class="btn fire block" data-a="invite">Пригласить друга</button></div>' : '');
function setMe(m) { ME = m; try { localStorage.setItem(KEY + '.me', JSON.stringify(m)); } catch (e) {} }
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Пиксельная фигурка (контурная и залитая) и «линия связи» для экранов ожидания.
const pixMan = (filled) => { const r = [[3, 0, 3, 3], [2, 4, 5, 5], [0, 4, 1, 5], [8, 4, 1, 5], [2, 10, 2, 5], [5, 10, 2, 5]]; return '<svg viewBox="-1 -1 11 17" aria-hidden="true">' + r.map((q) => '<rect class="' + (filled ? 'pix' : 'pix-o') + '" x="' + (q[0] + (filled ? 0 : .5)) + '" y="' + (q[1] + (filled ? 0 : .5)) + '" width="' + (q[2] - (filled ? 0 : 1)) + '" height="' + (q[3] - (filled ? 0 : 1)) + '"/>').join('') + '</svg>'; };
// Экран ожидания: пустые рамки с диагональю и служебными строками
const frameFx = (n, caption, cls) => '<div class="frames ' + (cls || '') + '" role="status"><div class="fr-head"><span>···<br>Сеть «Кузня»<br>Синхронизация подтверждена</span><span>Терминалы связи подключены</span></div><div class="fr-row">' +
  Array.from({ length: n }, (_, i) => '<div class="fr" style="animation-delay:' + i * .18 + 's"><span>[Связь устанавливается]<br>Идентификатор бойца . . . защищён<br>[Узел ' + String.fromCharCode(65 + i) + (54 + i * 7) + ']</span></div>').join('') + '</div><div class="fr-cap">' + caption + '<span class="dots3"></span></div></div>';
// Зелёный «кинескоп» для ожидания камеры: падающие пиксели, крупная надпись, вращающийся значок
const crtFx = (title) => '<div class="crt" role="status"><canvas class="crt-rain" data-rain="1" aria-hidden="true"></canvas><div class="crt-in"><div class="crt-word">Загрузка</div><svg class="crt-ic" viewBox="0 0 48 48" aria-hidden="true"><path d="M17 6h14l11 11v14L31 42H17L6 31V17z" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="7" fill="none" stroke="currentColor" stroke-width="4"/><g class="crt-spin"><path d="M24 12a12 12 0 0 1 12 12M24 36a12 12 0 0 1-12-12" fill="none" stroke="currentColor" stroke-width="3"/><path d="M36 28l-4-5h8zM12 20l4 5H8z" fill="currentColor"/></g></svg><div class="crt-line">&gt; ' + title + '<span class="dots3"></span></div></div></div>';
// Круговой таймер отдыха: сегментное кольцо, тонкая красная дуга, число в центре
const ringFx = (left, total) => { const p = clamp(left / Math.max(1, total), 0, 1), C = 2 * Math.PI * 40, c = 2 * Math.PI * 31; return '<svg class="ring" viewBox="0 0 100 100" role="timer" aria-label="Осталось секунд: ' + left + '"><g transform="rotate(-90 50 50)"><circle cx="50" cy="50" r="40" fill="none" stroke="#C9CDCF" stroke-width="9"/><circle cx="50" cy="50" r="40" fill="none" stroke="#E4F23A" stroke-width="9" stroke-dasharray="' + (C * p).toFixed(1) + ' ' + C.toFixed(1) + '"/><circle cx="50" cy="50" r="31" fill="none" stroke="#F2F2EE" stroke-width="1.6"/><circle cx="50" cy="50" r="31" fill="none" stroke="#FF2D55" stroke-width="1.8" stroke-dasharray="' + (c * (1 - p)).toFixed(1) + ' ' + c.toFixed(1) + '"/></g>' + [0, 45, 90, 135].map((a) => '<path d="M50 5v90" stroke="#1B1C1F" stroke-width="1.6" transform="rotate(' + a + ' 50 50)"/>').join('') + '<circle cx="50" cy="50" r="33.5" fill="#1B1C1F"/><circle cx="50" cy="50" r="31" fill="none" stroke="#F2F2EE" stroke-width="1.6"/><circle cx="50" cy="50" r="31" fill="none" stroke="#FF2D55" stroke-width="1.8" stroke-dasharray="' + (c * (1 - p)).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 50 50)"/><circle cx="50" cy="50" r="26" fill="#E4F23A"/><text x="50" y="59" text-anchor="middle" class="ring-n">' + left + '</text></svg>'; };
const act = (a, key, label, cls) => '<button class="act ' + (cls || '') + '" data-a="' + a + '"><i>' + key + '</i><span>' + label + '</span></button>';
const glitchFx = '<div class="glitch" aria-hidden="true">' + ['MMM', '000', '!!!', 'MM!', '0M0'].map((t, i) => '<span style="left:' + [4, 80, 14, 88, 70][i] + '%;top:' + [6, 2, 62, 48, 80][i] + '%">' + Array(5 + i % 3).fill(t).join('<br>') + '</span>').join('') + '</div>';
const linkFx = (l1, l2) => '<div class="link-fx">' + pixMan(false) + '<i class="wire"></i>' + pixMan(true) + '</div><div class="term">' + l1 + '<span class="dots3"></span>' + (l2 ? '<br>' + l2 : '') + '</div>';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pad = (n) => ('0' + n).slice(-2);
const dayKey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const wdIdx = (t = Date.now()) => (new Date(t).getDay() + 6) % 7; // 0 = Пн
const mondayOf = (t = Date.now()) => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - wdIdx(d)); return d; };
const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const fmtN = (n) => Math.round(n).toLocaleString('ru-RU');

/* ================= Упражнения ================= */
// det.j: три сустава, угол в среднем. lo/hi: пороги угла. on: где засчитываем повтор.
// guard: 'horiz' = корпус горизонтально (чтобы отжимание не считалось стоя).
const EX = {
  squat:   { name: 'Приседания', xp: 2, g: { legs: 1 }, view: 'боком или вполоборота, видно от головы до стоп', cue: 'Таз назад, колени по линии носков, спина прямая', det: { j: ['hip', 'knee', 'ankle'], lo: 105, hi: 160, on: 'hi', shallow: 'Глубже!', also: [{ j: ['shoulder', 'hip', 'knee'], reach: 132, hint: 'Отводи таз назад и садись' }, { pos: 'hipOverKnee', reach: .62, hint: 'Опускай таз ниже' }] } },
  goblet:  { name: 'Гоблет-приседания', kb: 1, xp: 3, g: { legs: .8, core: .2 }, view: 'боком или вполоборота, видно от головы до стоп', cue: 'Гиря у груди, локти вниз, садись между пяток', det: { j: ['hip', 'knee', 'ankle'], lo: 105, hi: 160, on: 'hi', shallow: 'Глубже!', also: [{ j: ['shoulder', 'hip', 'knee'], reach: 132, hint: 'Отводи таз назад и садись' }, { pos: 'hipOverKnee', reach: .62, hint: 'Опускай таз ниже' }] } },
  pushup:  { name: 'Отжимания', xp: 3, g: { push: .8, core: .2 }, view: 'телефон на полу сбоку, видно всё тело', cue: 'Тело одной линией, локти под 45°', det: { j: ['shoulder', 'elbow', 'wrist'], lo: 100, hi: 150, on: 'hi', guard: 'horiz', shallow: 'Ниже грудь!', also: [{ j: ['shoulder', 'hip', 'ankle'], keep: 138, hint: 'Держи тело прямым, не прогибайся' }] } },
  swing:   { name: 'Махи гирей', kb: 1, xp: 3, g: { pull: .5, stab: .3, legs: .2 }, view: 'строго боком, видно всё тело', cue: 'Это наклон, не присед. Выстреливай тазом, руки как верёвки', det: { j: ['shoulder', 'hip', 'knee'], lo: 130, hi: 163, on: 'hi', also: [{ j: ['hip', 'knee', 'ankle'], keep: 95, hint: 'Это наклон, а не присед: меньше сгибай колени' }, { pos: 'wristOverHip', rise: .3, hint: 'Доводи гирю до уровня груди' }] } },
  deadlift:{ name: 'Становая тяга с гирей', kb: 1, xp: 3, g: { pull: .6, legs: .4 }, view: 'строго боком, видно всё тело', cue: 'Спина прямая, гиря идёт вдоль ног', det: { j: ['shoulder', 'hip', 'knee'], lo: 120, hi: 163, on: 'hi', shallow: 'Наклонись ниже', also: [{ pos: 'wristUnderKnee', rise: -.2, hint: 'Опускай гирю ниже колен' }, { j: ['hip', 'knee', 'ankle'], keep: 80, hint: 'Меньше сгибай колени, работай тазом' }] } },
  lunge:   { name: 'Выпады назад', xp: 3, g: { legs: .7, stab: .3 }, view: 'боком, видно от головы до стоп', cue: 'Шаг назад, оба колена под 90°, корпус ровно', det: { j: ['hip', 'knee', 'ankle'], lo: 110, hi: 158, on: 'hi', both: 1, shallow: 'Глубже!', also: [{ j: ['hip', 'knee', 'ankle'], other: 1, reach: 142, hint: 'Сгибай и вторую ногу' }, { pos: 'torsoLean', stay: 48, hint: 'Держи корпус прямо' }] } },
  bridge:  { name: 'Ягодичный мост', xp: 2, g: { stab: .8, core: .2 }, view: 'телефон на полу сбоку', cue: 'Толкай пятками, вверху сожми ягодицы на секунду', det: { j: ['shoulder', 'hip', 'knee'], lo: 140, hi: 162, on: 'hi', guard: 'horiz', also: [{ j: ['hip', 'knee', 'ankle'], stay: 142, hint: 'Согни колени, стопы ближе к тазу' }] } },
  press:   { name: 'Жим гири над головой', kb: 1, xp: 4, g: { push: .7, stab: .3 }, view: 'лицом к камере, видно от пояса до поднятой руки', cue: 'Рёбра вниз, ягодицы зажаты, рука уходит точно вверх', det: { j: ['shoulder', 'elbow', 'wrist'], lo: 100, hi: 155, on: 'hi', top: 'wristUp', pickMoving: 1, also: [{ pos: 'wristOverNose', rise: .1, hint: 'Выжимай гирю выше головы' }, { pos: 'torsoLean', stay: 32, hint: 'Стой ровно, не отклоняйся' }] } },
  row:     { name: 'Тяга гири в наклоне', kb: 1, xp: 3, g: { pull: .9, core: .1 }, view: 'боком, рабочая рука к камере', cue: 'Спина прямая, локоть идёт к карману', det: { j: ['shoulder', 'elbow', 'wrist'], lo: 100, hi: 150, on: 'lo', pickMoving: 1, also: [{ pos: 'torsoLean', keep: 20, hint: 'Наклонись вперёд, спина прямая' }] } },
  plank:   { name: 'Планка', hold: 1, xp: .5, g: { core: 1 }, view: 'телефон на полу сбоку, видно всё тело', cue: 'Таз подкручен, живот втянут, не провисай', det: { hold: 1, j: ['shoulder', 'hip', 'ankle'], min: 150, guard: 'horiz', also: [{ j: ['hip', 'knee', 'ankle'], keep: 148, hint: 'Выпрями ноги, колени не на полу' }] } },
  sideplank:{ name: 'Боковая планка', hold: 1, xp: .5, g: { core: .6, stab: .4 }, cue: 'Половину времени на каждую сторону. Таз не опускай' },
  armswing:{ name: 'Махи руками', xp: 1, g: { push: .6, stab: .4 }, view: 'лицом к камере, видно от головы до пояса', cue: 'Прямые руки через стороны вверх над головой и вниз к бёдрам. Плечи не поднимай к ушам', det: { arms: 1 } },
  headturn:{ name: 'Повороты головы', xp: 1, g: { stab: 1 }, view: 'лицом к камере, видно голову и плечи', cue: 'Медленно поворачивай голову влево и вправо до упора. Плечи на месте, без рывков', det: { head: 1 } },
  vacuum:  { name: 'Вакуум живота', hold: 1, xp: .6, g: { core: 1 }, view: 'перед собой, чтобы были видны плечи и корпус', cue: 'Полный выдох, втяни пупок под рёбра и держи. Натощак', det: { hold: 1, still: 1, j: ['shoulder', 'hip', 'knee'] } },
  deadbug: { name: 'Мёртвый жук', xp: 3, g: { core: .7, stab: .3 }, cue: 'Поясница прижата к полу. Медленно: рука и противоположная нога' },
  birddog: { name: 'Птица-собака', xp: 3, g: { stab: .7, core: .3 }, cue: 'Рука и противоположная нога. Таз не качается' },
  tgu:     { name: 'Турецкий подъём', kb: 1, xp: 12, g: { stab: .5, push: .3, core: .2 }, cue: 'Смотри на гирю. Медленно, по фазам. Начни с лёгкой гири' },
};
const MISTAKE = { squat: 'Колени заваливаются внутрь, пятки отрываются от пола.', goblet: 'Спина округляется внизу, локти расходятся в стороны.', pushup: 'Таз провисает или торчит вверх, локти смотрят строго в стороны.', swing: 'Приседаешь вместо наклона и тянешь гирю руками, а не тазом.', deadlift: 'Круглая поясница и гиря далеко от ног.', lunge: 'Переднее колено уходит внутрь, корпус падает вперёд.', bridge: 'Прогиб в пояснице вместо работы ягодиц.', press: 'Прогиб в пояснице и рука уходит вперёд, а не вверх.', row: 'Рывок корпусом и округлённая спина.', plank: 'Провисшая поясница и задранная голова.', sideplank: 'Таз опускается и заваливается назад.', vacuum: 'Задержка на вдохе вместо выдоха, напряжённые плечи.', deadbug: 'Поясница отрывается от пола, когда нога уходит вниз.', birddog: 'Таз разворачивается, нога взлетает выше корпуса.', tgu: 'Спешка и взгляд не на гирю. Локоть рабочей руки согнут.' };
const GROUPS = { legs: ['Ноги и ягодицы', 'out'], push: ['Грудь и плечи', 'out'], pull: ['Спина', 'out'], core: ['Глубокий кор', 'in'], stab: ['Стабилизаторы', 'in'] };
const exIsInner = (id) => { const g = EX[id].g; return (g.core || 0) + (g.stab || 0) >= .5; };
const unit = (id) => (EX[id].hold ? 'с' : '');

/* ================= Состояние ================= */
const blank = () => ({ v: 1, t: 0, profile: null, xp: 0, groups: { legs: 0, push: 0, pull: 0, core: 0, stab: 0 }, streak: { n: 0, last: '', best: 0 }, days: {}, totals: {}, kg: 0, sessions: 0, ach: {}, boss: {}, league: {}, set: { voice: true, sound: true } });
let S = blank();
function load() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.v === 1) S = Object.assign(blank(), j); } catch (e) {} }
let saveT = 0;
function save() {
  S.t = Date.now();
  const keys = Object.keys(S.days).sort(); keys.slice(0, Math.max(0, keys.length - 120)).forEach((k) => delete S.days[k]);
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  clearTimeout(saveT); saveT = setTimeout(pushState, 1500);
}
function pushState() { if (online) api('/api/state', { method: 'PUT', body: { state: S } }).catch(() => {}); }
const today = () => S.days[dayKey()] || (S.days[dayKey()] = { xp: 0, reps: {}, q: [], done: 0 });

/* ================= Уровни ================= */
const lvlOf = (xp, k = 50) => Math.floor((1 + Math.sqrt(1 + 4 * xp / k)) / 2);
const lvlStart = (L, k = 50) => k * L * (L - 1);
const lvlInfo = (xp, k = 50) => { const L = lvlOf(xp, k), a = lvlStart(L, k), b = lvlStart(L + 1, k); return { L, pct: (xp - a) / (b - a) * 100, left: b - xp }; };
const RANKS = ['Новичок у горна', 'Подмастерье', 'Кузнец', 'Боец железа', 'Атлет', 'Мастер гири', 'Легенда кузни'];
const rankOf = (L) => RANKS[Math.min(RANKS.length - 1, Math.floor((L - 1) / 4))];
const branchXp = (b) => Object.keys(GROUPS).filter((g) => GROUPS[g][1] === b).reduce((t, g) => t + (S.groups[g] || 0), 0);

/* ================= Программа ================= */
const CITIES = { 'москва': 55.8, 'санкт-петербург': 59.9, 'петербург': 59.9, 'питер': 59.9, 'спб': 59.9, 'новосибирск': 55, 'екатеринбург': 56.8, 'казань': 55.8, 'нижний новгород': 56.3, 'челябинск': 55.2, 'самара': 53.2, 'омск': 55, 'ростов-на-дону': 47.2, 'ростов': 47.2, 'уфа': 54.7, 'красноярск': 56, 'пермь': 58, 'воронеж': 51.7, 'волгоград': 48.7, 'краснодар': 45, 'сочи': 43.6, 'тюмень': 57.2, 'иркутск': 52.3, 'владивосток': 43.1, 'хабаровск': 48.5, 'мурманск': 69, 'якутск': 62, 'калининград': 54.7, 'саратов': 51.5, 'тольятти': 53.5, 'ижевск': 56.8, 'барнаул': 53.3, 'томск': 56.5, 'кемерово': 55.3, 'сургут': 61.3, 'архангельск': 64.5, 'ставрополь': 45, 'махачкала': 43, 'севастополь': 44.6, 'симферополь': 45, 'минск': 53.9, 'киев': 50.5, 'харьков': 50, 'одесса': 46.5, 'алматы': 43.2, 'астана': 51.2, 'ташкент': 41.3, 'бишкек': 42.9, 'тбилиси': 41.7, 'батуми': 41.6, 'ереван': 40.2, 'баку': 40.4, 'кишинёв': 47, 'рига': 56.9, 'вильнюс': 54.7, 'таллин': 59.4, 'дубай': 25.2, 'стамбул': 41, 'анталья': 36.9, 'берлин': 52.5, 'лондон': 51.5, 'париж': 48.9, 'варшава': 52.2, 'прага': 50.1, 'белград': 44.8, 'лимассол': 34.7, 'тель-авив': 32.1, 'бангкок': 13.8, 'пхукет': 7.9, 'бали': -8.4, 'нью-йорк': 40.7, 'лос-анджелес': 34.1, 'майами': 25.8, 'лиссабон': 38.7, 'барселона': 41.4, 'мадрид': 40.4, 'амстердам': 52.4, 'хельсинки': 60.2, 'торонто': 43.7, 'moscow': 55.8, 'berlin': 52.5, 'london': 51.5, 'dubai': 25.2, 'new york': 40.7 };
const cityLat = (c) => { const k = String(c || '').trim().toLowerCase().replace(/ё/g, 'е'); for (const n in CITIES) if (n.replace(/ё/g, 'е') === k) return CITIES[n]; return null; };

function buildProgram(p) {
  const lv = p.level, kb = p.kb > 0, lim = p.limits || {};
  const ageK = p.age >= 55 ? .75 : p.age >= 45 ? .85 : p.age < 18 ? .85 : 1;
  const weekNo = Math.floor((mondayOf().getTime() - mondayOf(p.start || Date.now()).getTime()) / 6048e5);
  const deload = weekNo > 0 && weekNo % 4 === 3;
  const grow = 1 + Math.min(weekNo, 12) * .03; // плавная прогрессия по неделям
  const R = (b, i, a) => Math.max(4, Math.round([b, i, a][lv] * ageK * grow * (deload ? .6 : 1)));
  const sets = (n) => Math.max(2, (lv === 2 ? n + 1 : n) - (deload ? 1 : 0));
  const E = (ex, s, n) => ({ ex, sets: s, n });
  const sub = (id) => {
    if (!kb && EX[id].kb) id = { goblet: 'squat', swing: 'bridge', deadlift: 'bridge', press: 'pushup', row: 'birddog', tgu: 'deadbug' }[id];
    if (lim.knees && id === 'lunge') id = 'bridge';
    if (lim.back && (id === 'swing' || id === 'deadlift' || id === 'row')) id = { swing: 'bridge', deadlift: 'birddog', row: 'deadbug' }[id];
    if (lim.shoulders && (id === 'press' || id === 'tgu')) id = { press: 'row', tgu: 'deadbug' }[id];
    if (lim.back && id === 'row') id = 'deadbug';
    return id;
  };
  const mk = (name, tag, list) => {
    const seen = {}, items = [];
    list.forEach(([id, s, n]) => { id = sub(id); if (seen[id]) return; seen[id] = 1; items.push(E(id, s, n)); });
    return { name, tag, items };
  };
  const A = mk('Ноги и грудь', 'Внешние мышцы', [['goblet', sets(3), R(8, 12, 15)], ['pushup', sets(3), R(6, 12, 20)], ['lunge', sets(2), R(8, 12, 16)], ['press', sets(3), R(6, 8, 10)], ['plank', sets(2), R(25, 45, 60)], ['vacuum', 3, R(15, 20, 30)]]);
  const B = mk('Спина и задняя цепь', 'Осанка и сила', [['swing', sets(3), R(10, 15, 20)], ['row', sets(3), R(8, 10, 12)], ['deadlift', sets(2), R(8, 10, 12)], ['bridge', sets(3), R(12, 15, 20)], ['deadbug', 2, R(10, 14, 20)], ['sideplank', 2, R(30, 40, 60)]]);
  const C = mk('Всё тело', 'Круг с гирей', [['goblet', sets(3), R(8, 10, 12)], ['swing', sets(3), R(12, 15, 20)], ['pushup', sets(3), R(6, 10, 16)], [lv ? 'tgu' : 'birddog', 2, lv ? R(2, 4, 6) : R(10, 10, 10)], ['birddog', 2, R(10, 12, 16)], ['plank', sets(2), R(25, 45, 60)]]);
  const R0 = { name: 'Восстановление', tag: 'Внутренние мышцы', rest: true, items: [E('vacuum', 3, R(15, 20, 30)), E('birddog', 2, R(8, 10, 12)), E('bridge', 2, R(10, 12, 15))] };
  const map = { 3: [A, 0, B, 0, C, 0, 0], 4: [A, B, 0, C, 0, A, 0], 5: [A, B, 0, C, A, B, 0] }[p.days] || [A, 0, B, 0, C, 0, 0];
  return { week: map.map((w) => w || R0), deload, weekNo, rest: [75, 60, 60][lv] + (p.age >= 45 ? 15 : 0) };
}

/* ================= Задания, босс, достижения ================= */
function rng(seed) { let x = 0; for (const c of seed) x = (x * 31 + c.charCodeAt(0)) >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
function quests() {
  const p = S.profile, r = rng(dayKey() + (p.name || '')), lv = p.level, k = [1, 1.5, 2.2][lv];
  const w = buildProgram(p).week[wdIdx()];
  const pool = [['squat', 20], ['pushup', 12], ['bridge', 20], ['plank', 40], ['vacuum', 40], ['deadbug', 14], ['birddog', 12], ['lunge', 14]];
  if (p.kb > 0 && !(p.limits || {}).back) pool.push(['swing', 25]); if (p.kb > 0) pool.push(['goblet', 15]);
  const out = [];
  if (!w.rest) out.push({ id: 'wk', text: 'Заверши тренировку «' + w.name + '»', need: 1, have: today().done ? 1 : 0 });
  const inner = pool.filter((q) => exIsInner(q[0])), outer = pool.filter((q) => !exIsInner(q[0]));
  const pick = (arr) => arr.splice(Math.floor(r() * arr.length), 1)[0];
  [pick(inner), pick(w.rest ? inner : outer), pick(outer)].slice(0, 3 - out.length).forEach((q) => {
    const need = Math.round(q[1] * k / 5) * 5;
    out.push({ id: q[0], text: EX[q[0]].name + ': ' + need + (EX[q[0]].hold ? ' секунд' : ' повторений'), need, have: Math.min(need, Math.floor(today().reps[q[0]] || 0)), inner: exIsInner(q[0]) });
  });
  return out;
}
const BOSSES = [['🛋️', 'Диванная Гнида'], ['🍩', 'Сахарный Демон'], ['🦐', 'Барон Сутулость'], ['🥱', 'Граф Лень'], ['📱', 'Князь Залипания'], ['🧊', 'Ледяной Отмазчик']];
function boss() {
  const m = mondayOf(), wk = dayKey(m), p = S.profile;
  const hp = p.days * [350, 520, 720][p.level];
  let dmg = 0; for (let i = 0; i < 7; i++) { const d = S.days[dayKey(m.getTime() + i * 864e5)]; if (d) dmg += d.xp; }
  const b = BOSSES[Math.floor(m.getTime() / 6048e5) % BOSSES.length];
  return { wk, hp, dmg: Math.min(hp, Math.round(dmg)), face: b[0], name: b[1], dead: !!S.boss[wk] };
}
const ACH = [
  ['first', '🔥', 'Первая искра', () => S.xp > 0], ['w5', '🗓️', '5 тренировок', () => S.sessions >= 5], ['w25', '🏋️', '25 тренировок', () => S.sessions >= 25],
  ['s3', '⚡', '3 дня подряд', () => S.streak.best >= 3], ['s7', '🌋', 'Неделя огня', () => S.streak.best >= 7], ['s14', '🔥', '14 дней подряд', () => S.streak.best >= 14], ['s30', '☄️', '30 дней подряд', () => S.streak.best >= 30], ['s60', '🌞', '60 дней подряд', () => S.streak.best >= 60], ['s100', '💎', '100 дней подряд', () => S.streak.best >= 100],
  ['inv1', '🤝', 'Привёл друга', () => !!(ME && ME.invited >= 1)], ['inv3', '📣', 'Трое друзей в деле', () => !!(ME && ME.invited >= 3)],
  ['champ', '🥇', 'Призёр недели', () => Object.keys(S.league || {}).some((k) => S.league[k] <= 3)],
  ['sq100', '🦵', '100 приседаний', () => (S.totals.squat || 0) + (S.totals.goblet || 0) >= 100], ['pu100', '💪', '100 отжиманий', () => (S.totals.pushup || 0) >= 100],
  ['sw200', '🔔', '200 махов', () => (S.totals.swing || 0) >= 200], ['pl600', '🧱', '10 минут планки', () => (S.totals.plank || 0) + (S.totals.sideplank || 0) >= 600],
  ['vac', '🫁', 'Вакуум: 5 минут', () => (S.totals.vacuum || 0) >= 300], ['ton', '⚙️', 'Тонна железа', () => S.kg >= 1000], ['ton10', '🏗️', '10 тонн', () => S.kg >= 10000],
  ['l5', '⭐', 'Уровень 5', () => lvlOf(S.xp) >= 5], ['l10', '🌟', 'Уровень 10', () => lvlOf(S.xp) >= 10], ['boss', '👑', 'Победа над боссом', () => Object.keys(S.boss).length > 0],
  ['in5', '🧘', 'Внутренняя сила 5', () => lvlOf(branchXp('in'), 20) >= 5], ['out5', '🛡️', 'Внешняя мощь 5', () => lvlOf(branchXp('out'), 20) >= 5],
];
function toast(title, sub) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = title; if (sub) { const s = document.createElement('small'); s.textContent = sub; el.appendChild(s); } $('#toasts').appendChild(el); setTimeout(() => el.remove(), 3600); haptic('success'); }
function haptic(kind) { try { if (!tg || !tg.HapticFeedback) return; if (kind === 'success' || kind === 'warning' || kind === 'error') tg.HapticFeedback.notificationOccurred(kind); else tg.HapticFeedback.impactOccurred(kind || 'medium'); } catch (e) {} }

// Начислить опыт и пройти по всем последствиям: серия, уровень, задания, босс, достижения.
const MILE = { 3: 50, 7: 150, 14: 300, 30: 700, 60: 1500, 100: 3000 };
// Заморозка серии: есть в запасе и пропущен ровно один день — серию ещё можно спасти
const frz = () => (ME && !ME.solo && ME.freezes) || 0;
const frzDone = () => !!ME && !ME.solo && ME.frzDay === dayKey(Date.now() - 864e5); // сервер уже списал заморозку за вчера
const savable = () => (frz() > 0 || frzDone()) && S.streak.n > 0 && S.streak.last === dayKey(Date.now() - 2 * 864e5);
const streakAlive = () => S.streak.last === dayKey() || S.streak.last === dayKey(Date.now() - 864e5) || savable();
function grant(xp, why) {
  const before = lvlOf(S.xp), d = today();
  S.xp += xp; d.xp += xp;
  const k = dayKey();
  if (S.streak.last !== k) { const cont = S.streak.last === dayKey(Date.now() - 864e5), saved = !cont && savable();
    if (saved) { if (!frzDone()) { ME.freezes--; ME.frzDay = dayKey(Date.now() - 864e5); setMe(ME); } logEvent({ kind: 'freeze', day: dayKey(Date.now() - 864e5) }); toast('Заморозка сохранила серию', 'Осталось заморозок: ' + ME.freezes); }
    S.streak.n = cont || saved ? S.streak.n + 1 : 1; S.streak.last = k; S.streak.best = Math.max(S.streak.best, S.streak.n); if (S.streak.n > 1) toast('Ударный режим: ' + S.streak.n + ' дн. подряд', 'Бонус к опыту +' + streakPct() + '%'); if (MILE[S.streak.n]) { const m = MILE[S.streak.n]; toast('Награда за ' + S.streak.n + ' дней подряд', '+' + m + ' XP'); grant(m, 'bonus'); } }
  const after = lvlOf(S.xp); if (after > before) { toast('Уровень ' + after + '!', rankOf(after)); fanfare(); }
  if (why !== 'bonus') {
    quests().forEach((q) => { if (q.have >= q.need && d.q.indexOf(q.id) < 0) { d.q.push(q.id); toast('Задание выполнено', q.text + ' · +40 XP'); logEvent({ kind: 'quest', q: q.id }); grant(40, 'bonus'); } });
    const b = boss(); if (!b.dead && b.dmg >= b.hp) { S.boss[b.wk] = 1; toast(b.name + ' повержен!', '+150 XP'); logEvent({ kind: 'boss' }); grant(150, 'bonus'); }
  }
  ACH.forEach((a) => { if (!S.ach[a[0]] && a[3]()) { S.ach[a[0]] = Date.now(); toast('Достижение: ' + a[2]); } });
  save();
}
const streakPct = () => Math.min(20, Math.max(0, S.streak.n - 1) * 2);

/* ================= Личный план: питание, восстановление, добавки ================= */
function plan(p) {
  const bmr = 10 * p.w + 6.25 * p.h - 5 * p.age + (p.sex === 'f' ? -161 : 5);
  const tdee = bmr * ({ 3: 1.4, 4: 1.47, 5: 1.55 }[p.days] || 1.4);
  const bmi = p.w / Math.pow(p.h / 100, 2);
  let mode, kcal;
  if (p.age < 18) { mode = 'Рост и сила: без дефицита калорий'; kcal = tdee * 1.05; }
  else if (bmi >= 27) { mode = 'Рельеф: убираем жир, мышцы сохраняем'; kcal = tdee * .85; }
  else if (bmi < 21) { mode = 'Масса: набираем мышцы'; kcal = tdee * 1.1; }
  else { mode = 'Рекомпозиция: меньше жира, больше мышц'; kcal = tdee * .95; }
  const refW = bmi >= 30 ? p.h - 100 : p.w; // при большом весе белок считаем от ориентировочного веса
  const prot = Math.round(refW * (p.age >= 50 ? 2 : 1.8)), fat = Math.round(refW * .9), carb = Math.max(80, Math.round((kcal - prot * 4 - fat * 9) / 4));
  const water = Math.round(p.w * 33 / 100) / 10;
  const lat = p.lat == null ? 55 : p.lat, abs = Math.abs(lat), m = new Date().getMonth();
  const dark = abs >= 55 ? [8, 9, 10, 11, 0, 1, 2, 3, 4] : abs >= 42 ? [9, 10, 11, 0, 1, 2] : abs >= 30 ? [11, 0, 1] : [];
  const darkNow = dark.indexOf(lat >= 0 ? m : (m + 6) % 12) >= 0;
  const supp = [];
  const adult = p.age >= 18;
  supp.push({ n: 'Витамин D3', dose: abs >= 42 ? '1000–2000 МЕ в день' : 'по анализу', now: darkNow, t: abs >= 55 ? 'На твоей широте солнца не хватает для синтеза с сентября по май. Принимай с едой, где есть жир.' : abs >= 42 ? 'С октября по март солнце на твоей широте слишком низкое. Летом достаточно 15–20 минут на солнце.' : 'На твоей широте солнца обычно хватает. Добавка нужна, только если мало бываешь на улице.', test: 'Анализ 25(OH)D раз в год, цель 30–50 нг/мл.' });
  supp.push({ n: 'Омега-3 (EPA + DHA)', dose: '1 г в день', t: 'Нужна, если жирная рыба бывает реже двух раз в неделю. Помогает суставам и восстановлению.' });
  supp.push({ n: 'Магний (цитрат или глицинат)', dose: '200–400 мг вечером', t: 'Сон и расслабление мышц после тренировок. Начни с 200 мг.' });
  if (adult) supp.push({ n: 'Креатин моногидрат', dose: '3–5 г каждый день', t: 'Самая изученная добавка для силы и объёма мышц. Без загрузки, в любое время, запивай водой.', test: 'Не принимай при болезнях почек.' });
  supp.push({ n: 'Белок', dose: prot + ' г в день из еды', t: 'Порошок нужен, только если не добираешь едой: одна порция даёт 20–25 г.' });
  if (abs >= 40) supp.push({ n: 'Йод', dose: 'йодированная соль', t: 'Во многих регионах вдали от моря йода в еде мало. Просто замени обычную соль на йодированную.' });
  if (p.sex === 'f') supp.push({ n: 'Железо', dose: 'только по анализу', t: 'Сначала сдай ферритин. Без дефицита железо не принимают.', test: 'Ферритин и общий анализ крови.' });
  if (p.age >= 50) supp.push({ n: 'B12 и кальций', dose: 'по анализу и из еды', t: 'После 50 усвоение B12 падает. Кальций лучше из еды: творог, сыр, кунжут, сардины.', test: 'B12 в крови.' });
  const rec = [
    'Сон ' + (p.age < 18 ? '8–10' : p.age >= 65 ? '7–8' : '7–9') + ' часов. Ложись в одно время: мышцы растут во сне, а не в зале.',
    'Между силовыми на одни и те же мышцы держи 48 часов. В дни отдыха делай восстановительный комплекс: вакуум, птица-собака, мост.',
    'Каждая четвёртая неделя разгрузочная: приложение само снизит объём примерно на 40%.',
    'Шаги: 8–10 тысяч в день. Это восстановление и расход калорий без нагрузки на нервную систему.',
    'Мобильность 10 минут после тренировки: кошка-корова, растяжка сгибателей бедра, вис на турнике 2 × 30 с, вращения грудного отдела.',
  ];
  if (p.age >= 40) rec.push('Разминка 8–10 минут обязательна: суставные вращения, 2 лёгких подхода перед рабочими. После 40 связки восстанавливаются дольше мышц.');
  if (p.age >= 50) rec.push('Добавь баланс: стойка на одной ноге 2 × 30 с каждый день. Если пульс или давление беспокоят, покажись врачу до старта.');
  if (p.age < 18) rec.push('До 18 лет: техника важнее веса, гиря лёгкая, добавки только после разговора с врачом.');
  if ((p.limits || {}).back) rec.push('Спина: махи и тяги убраны из плана. Верни их, когда мост и птица-собака идут без боли, и начни с лёгкой гири.');
  if ((p.limits || {}).knees) rec.push('Колени: приседай до комфортной глубины, выпады заменены на мост.');
  if ((p.limits || {}).shoulders) rec.push('Плечи: жим над головой заменён тягой. Добавь вис на турнике и вращения с резинкой.');
  if (lat != null && abs >= 55) rec.push('Зимой на твоей широте мало света: выходи на улицу в первый час после подъёма, это выравнивает сон и энергию.');
  return { bmr, tdee, kcal: Math.round(kcal / 10) * 10, mode, bmi, prot, fat, carb, water, supp, rec, darkNow };
}

/* ================= Экраны ================= */
let tab = 'today';
const bar = (pct, cls = '') => '<div class="bar ' + cls + '"><i style="width:' + clamp(pct, 0, 100) + '%"></i></div>';
const tagOf = (id) => '<span class="tag ' + (exIsInner(id) ? 'in">внутр.' : 'out">внешн.') + '</span>' + (EX[id].kb ? ' <span class="tag kb">гиря</span>' : '') + (EX[id].det ? ' <span class="tag kb">камера</span>' : '');
const target = (it) => it.sets + ' × ' + it.n + (EX[it.ex].hold ? ' с' : '');

function render() {
  if (!S.profile) { $('#tabs').hidden = true; app.innerHTML = viewOnboard(); bindOnboard(); return; }
  $('#tabs').hidden = false;
  document.querySelectorAll('#tabs button').forEach((b) => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  if (tab === 'rank' && !RB.data && !RB.loading) loadBoard();
  app.innerHTML = ({ today: viewToday, gym: viewGym, rank: viewRank, plan: viewPlan, hero: viewHero }[tab] || viewToday)();
}

function hud() {
  const li = lvlInfo(S.xp), on = streakAlive();
  return '<div class="hud"><div class="badge"><b>' + li.L + '</b></div><div><h1>' + esc(S.profile.name || 'Герой') + '</h1><div class="rank">' + rankOf(li.L) + '</div><div style="margin-top:6px">' + bar(li.pct, 'gold') + '</div><div class="small muted" style="margin-top:3px">' + fmtN(S.xp) + ' XP · до уровня ' + (li.L + 1) + ' ещё ' + fmtN(li.left) + '</div></div>' +
    '<div class="streak' + (on && S.streak.n ? ' on' : '') + '"><b>' + (on ? S.streak.n : 0) + '</b><span>дней<br>подряд</span></div></div>';
}
const IC = {
  star: '<path d="M12 2v7M12 15v7M2 12h7M15 12h7M5 5l4 4M15 15l4 4M19 5l-4 4M9 15l-4 4"/><rect x="9.5" y="9.5" width="5" height="5" transform="rotate(45 12 12)"/>',
  flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
  cal: '<rect x="4" y="6" width="16" height="14"/><path d="M4 10h16M8 3v5M16 3v5"/>',
  bell: '<path d="M9 8V5h6v3"/><circle cx="12" cy="14" r="6"/>',
  core: '<circle cx="12" cy="12" r="8"/><rect x="9.5" y="9.5" width="5" height="5" transform="rotate(45 12 12)"/>',
  team: '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><path d="M3 20v-6h8v6M13 20v-6h8v6"/>',
  crown: '<path d="M4 18V8l4 4 4-7 4 7 4-4v10z"/>',
  up: '<path d="M12 20V9M7 13l5-5 5 5M7 8l5-5 5 5"/>',
  info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8v.5"/>',
  play: '<path d="M5 8V5h3M16 5h3v3M19 16v3h-3M8 19H5v-3M12 16V9M9 12l3-3 3 3"/>',
};
const ic = (n, sz) => '<svg class="gl" viewBox="0 0 24 24" width="' + (sz || 24) + '" height="' + (sz || 24) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true">' + IC[n] + '</svg>';
const CODEX = [
  ['streak', 'Серия', 'flame', ['s3', 's7', 's14', 's30', 's60', 's100']],
  ['path', 'Путь', 'cal', ['first', 'w5', 'w25', 'l5', 'l10']],
  ['iron', 'Железо', 'bell', ['sq100', 'pu100', 'sw200', 'ton', 'ton10', 'out5']],
  ['inner', 'Кор', 'core', ['pl600', 'vac', 'in5']],
  ['team', 'Друзья', 'team', ['inv1', 'inv3', 'champ']],
  ['boss', 'Боссы', 'crown', ['boss']],
];
// Лоток с деталями: каждая деталь — достижение, добытые отлиты оранжевым
function partsTray() {
  const n = ACH.length, got = ACH.filter((a) => S.ach[a[0]]).length, half = Math.ceil(n / 2);
  const shape = (k, f, x, y) => { const hole = '#0A0A0C';
    if (k === 0) return '<circle cx="' + (x + 15) + '" cy="' + (y + 22) + '" r="10" fill="none" stroke="' + f + '" stroke-width="7"/>';
    if (k === 1) return '<rect x="' + (x + 2) + '" y="' + (y + 16) + '" width="26" height="20" rx="2" fill="' + f + '"/><rect x="' + (x + 5) + '" y="' + (y + 11) + '" width="7" height="6" rx="1.5" fill="' + f + '"/><rect x="' + (x + 18) + '" y="' + (y + 11) + '" width="7" height="6" rx="1.5" fill="' + f + '"/>';
    if (k === 2) return '<rect x="' + x + '" y="' + (y + 14) + '" width="30" height="16" rx="8" fill="' + f + '"/><circle cx="' + (x + 8) + '" cy="' + (y + 22) + '" r="3.2" fill="' + hole + '"/><circle cx="' + (x + 22) + '" cy="' + (y + 22) + '" r="3.2" fill="' + hole + '"/>';
    if (k === 3) return [0, 1, 2, 3].map((i) => '<rect x="' + (x + 3 + (i % 2) * 14) + '" y="' + (y + 9 + (i >> 1) * 14) + '" width="10" height="10" rx="1.5" fill="' + f + '"/>').join('');
    if (k === 4) return '<path d="M' + (x + 2) + ' ' + (y + 8) + 'h14v8h12v20h-26z" fill="' + f + '"/><circle cx="' + (x + 9) + '" cy="' + (y + 28) + '" r="3" fill="' + hole + '"/>';
    return '<rect x="' + (x + 4) + '" y="' + (y + 4) + '" width="8" height="38" rx="1.5" fill="' + f + '"/><rect x="' + (x + 18) + '" y="' + (y + 4) + '" width="8" height="38" rx="1.5" fill="' + f + '"/>'; };
  const part = (a, i) => { const side = i < half ? 0 : 1, j = side ? i - half : i, x = (side ? 250 : 8) + (j % 3) * 35, y = 8 + Math.floor(j / 3) * 58, on = !!S.ach[a[0]];
    return '<g class="pt' + (on ? ' on' : '') + '"><title>' + esc(a[2]) + (on ? '' : ' — закрыто') + '</title>' + shape((i * 5 + a[0].length) % 6, on ? 'url(#pt-o)' : 'url(#pt-g)', x, y) + '</g>'; };
  const X = '<rect x="-48" y="-14" width="96" height="28" rx="3" fill="#0A0A0C"/>';
  return '<div class="tray"><div class="tray-top"><span>S993</span><span>G963</span></div><svg viewBox="0 0 360 240" role="img" aria-label="Достижения: ' + got + ' из ' + n + '"><defs><linearGradient id="pt-o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF7A45"/><stop offset=".5" stop-color="#F2440F"/><stop offset="1" stop-color="#A82A05"/></linearGradient><linearGradient id="pt-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A4B50"/><stop offset=".5" stop-color="#2E2F33"/><stop offset="1" stop-color="#1C1D20"/></linearGradient></defs>' +
    ACH.map(part).join('') +
    '<g transform="translate(180 118)"><circle r="65" fill="none" stroke="#3A2A2A" stroke-width="7"/><circle r="65" fill="none" stroke="#8A4A40" stroke-width="7" stroke-dasharray="2 5" pathLength="300"/><circle r="65" fill="none" stroke="#F2440F" stroke-width="7" stroke-dasharray="' + (got / n * 300) + ' 300" pathLength="300" transform="rotate(-90)"/><circle r="54" fill="url(#pt-o)"/><g transform="rotate(45)">' + X + '</g><g transform="rotate(-45)">' + X + '</g><circle r="27" fill="#141416" stroke="#3C3D42" stroke-width="1"/><circle r="21" fill="none" stroke="#2A2B2F" stroke-width="1"/><text y="3" text-anchor="middle" class="tray-n">' + got + '/' + n + '</text><text y="13" text-anchor="middle" class="tray-s">ДЕТАЛЕЙ</text></g>' +
    '<text x="180" y="212" text-anchor="middle" class="tray-id">K' + String(1000 + got * 137 + n).slice(-4) + 'U-' + n + '-' + String(got).padStart(2, '0') + '</text></svg><div class="tray-bot"><span>I465</span><span>X603</span></div><p>[Сборка...]<br>Отлито деталей . . . ' + got + ' из ' + n + '<br>Каждая деталь — достижение</p></div>';
}
// Ветки развития: дорожка из десяти ячеек на каждую группу мышц и три узла-вехи
let trackOpen = '';
const TRACK_NODES = [[3, 'up', 'Основа'], [6, 'flame', 'Сила'], [10, 'crown', 'Мастер']];
function tracks() {
  const L = lvlOf(S.xp), li = lvlInfo(S.xp), p = S.profile || {};
  const row = (g) => { const gi = lvlInfo(S.groups[g] || 0, 20), inn = GROUPS[g][1] === 'in';
    const cells = Array.from({ length: 10 }, (_, i) => { const lv = i + 1, node = TRACK_NODES.find((n) => n[0] === lv), full = gi.L >= lv, cur = gi.L + 1 === lv;
      return '<span class="tk-c' + (full ? ' full' : '') + (node ? ' has' : '') + '">' + (node ? '<span class="tk-n' + (gi.L >= lv ? ' on' : '') + '">' + ic(node[1], 16) + '</span>' : '') + '<i' + (cur ? ' style="width:' + clamp(gi.pct, 6, 100) + '%"' : '') + '></i></span>'; }).join('');
    return '<button class="tk' + (inn ? ' in' : '') + (trackOpen === g ? ' on' : '') + '" data-a="track" data-g="' + g + '" aria-expanded="' + (trackOpen === g) + '"><span class="tk-h"><b>' + GROUPS[g][0] + '</b><span>' + ic(inn ? 'core' : 'bell', 13) + '<em>+' + Math.max(0, gi.L - 1) + '</em></span></span><span class="tk-cells">' + cells + '</span></button>'; };
  let tip = '';
  if (trackOpen && GROUPS[trackOpen]) { const g = trackOpen, gi = lvlInfo(S.groups[g] || 0, 20), next = TRACK_NODES.find((n) => n[0] > gi.L);
    const feed = Object.keys(EX).filter((id) => EX[id].g && EX[id].g[g] && (!EX[id].kb || p.kb > 0)).sort((a, b) => EX[b].g[g] - EX[a].g[g]).slice(0, 4).map((id) => EX[id].name);
    tip = '<div class="tk-tip"><h3>' + GROUPS[g][0] + '</h3><p>Ветка растёт от опыта за упражнения на эту группу. Сейчас уровень ' + gi.L + ', до следующего: ' + fmtN(Math.ceil(gi.left)) + ' XP.</p>' + (feed.length ? '<p>Качают её: <a>' + feed.map(esc).join('</a>, <a>') + '</a>.</p>' : '') + '<p class="tk-av">' + (next ? 'Ближайшая веха: «' + next[2] + '» на уровне ' + next[0] : 'Все вехи пройдены') + '</p><p class="small">Вехи: ' + TRACK_NODES.map((n) => '«' + n[2] + '» — ур. ' + n[0]).join(', ') + '.</p></div>'; }
  return '<div class="tracks"><div class="tk-top"><div><h2>Ветки</h2><p>Нажми на ветку, чтобы узнать, что её качает.</p></div><div class="tk-lvl"><span><b>Уровень ' + L + '</b><small>' + fmtN(Math.round(li.left)) + ' XP до след.</small></span><span class="tk-hatch"><i style="width:' + clamp(li.pct, 3, 100) + '%"></i></span><span class="tk-chip">' + Object.keys(GROUPS).reduce((n, g) => n + lvlOf(S.groups[g] || 0, 20) - 1, 0) + '</span></div></div>' + tip + Object.keys(GROUPS).map(row).join('') + '</div>';
}
let codexOpen = '';
function codex() {
  const got = (ids) => ids.filter((id) => S.ach[id]).length, all = ACH.map((a) => a[0]), week = Date.now() - 7 * 864e5, fresh = (ids) => ids.filter((id) => S.ach[id] > week).length;
  const tile = (c) => { const g = got(c[3]), f = fresh(c[3]); return '<button class="ctile' + (codexOpen === c[0] ? ' on' : '') + '" data-a="codex" data-c="' + c[0] + '" aria-expanded="' + (codexOpen === c[0]) + '">' + (f ? '<span class="cbadge">✓ ' + f + '</span>' : '') + ic(c[2], 44) + '<span class="cname">' + c[1] + '</span><span class="cprog"><i style="height:' + Math.max(8, g / c[3].length * 100) + '%"></i><b>' + g + '/' + c[3].length + '</b></span></button>'; };
  const cur = CODEX.find((c) => c[0] === codexOpen), list = cur ? cur[3] : codexOpen === 'all' ? all : null;
  return '<button class="ctile wide' + (codexOpen === 'all' ? ' on' : '') + '" data-a="codex" data-c="all" aria-expanded="' + (codexOpen === 'all') + '">' + (fresh(all) ? '<span class="cbadge">✓ ' + fresh(all) + '</span>' : '') + ic('star', 64) + '<span><span class="cbig">Кодекс</span><span class="csub">Достижения: ' + got(all) + ' из ' + all.length + '. Нажми на раздел, чтобы открыть список.</span></span></button>' +
    '<div class="cgrid">' + CODEX.map(tile).join('') + '</div>' +
    (list ? '<div class="clist">' + list.map((id) => { const a = ACH.find((x) => x[0] === id); return '<div class="crow' + (S.ach[id] ? ' got' : '') + '"><span class="cmark">' + (S.ach[id] ? '✓' : '') + '</span><span>' + esc(a[2]) + '</span><span class="small">' + (S.ach[id] ? new Date(S.ach[id]).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) : 'закрыто') + '</span></div>'; }).join('') + '</div>' : '');
}
function viewToday() {
  const p = S.profile, prog = buildProgram(p), w = prog.week[wdIdx()], d = today(), b = boss(), qs = quests();
  const io = lvlInfo(branchXp('out'), 20), ii = lvlInfo(branchXp('in'), 20);
  return ownerBar() + duelBar() + hud() + streakCard() + mornCard() + kbCard() +
    '<div class="card contract"><h2 class="c-title">' + esc(w.name) + ' <span class="c-count">[' + (d.done ? w.items.length : w.items.filter((it) => (d.reps[it.ex] || 0) >= it.n).length) + '/' + w.items.length + ']</span></h2>' +
    '<span class="stripe-tag">' + (d.done ? 'Выполнен' : w.rest ? 'День отдыха' : prog.deload ? 'Разгрузка' : 'Приоритетный') + '</span>' +
    '<canvas class="banner-art" data-banner="' + w.items.map((it) => it.ex).join(',') + '" data-tone="' + (w.rest ? 'cyan' : 'red') + '" role="img" aria-label="Иллюстрация контракта"></canvas>' +
    '<p class="c-desc">' + (w.rest ? 'Кузня просит бережно: лёгкий комплекс для глубоких мышц, без рекордов.' : 'Контракт дня: ' + esc(w.tag.toLowerCase()) + '. Закрой все пункты и забери награду.') + '</p>' +
    '<div class="exlist">' + w.items.map((it) => '<div class="exrow"><button class="how" data-a="how" data-ex="' + it.ex + '">' + esc(EX[it.ex].name) + '</button><span class="num">' + target(it) + '</span></div>').join('') + '</div>' +
    '<button class="btn fire big block" data-a="start-day">' + (d.done ? 'Повторить' : w.rest ? 'Лёгкий комплекс' : 'В бой') + '</button>' +
    (d.done ? '<div class="small" style="color:var(--good);margin-top:8px;text-align:center">Сегодня выполнено. Отдыхай и ешь белок.</div>' : '') + '</div>' +
    '<div class="card contract boss' + (b.dead ? ' dead' : '') + '"><h2 class="c-title">' + esc(b.name) + ' <span class="c-count">[' + fmtN(Math.min(b.dmg, b.hp)) + '/' + fmtN(b.hp) + ']</span></h2><span class="stripe-tag">' + (b.dead ? 'Повержен' : 'Босс недели') + '</span>' +
    '<canvas class="banner-art" data-stage="1" data-hp="' + (b.dead ? 0 : (1 - b.dmg / b.hp).toFixed(3)) + '" data-seed="' + esc(b.name) + '" role="img" aria-label="Сцена босса: оранжевое ядро показывает, сколько сил у него осталось"></canvas>' +
    '<p class="c-desc">' + b.face + ' Каждое очко опыта бьёт его. Осталось: ' + (b.dead ? '0' : fmtN(b.hp - b.dmg)) + ' HP.</p>' + bar(100 - b.dmg / b.hp * 100, 'hp') + '</div>' +
    '<span class="eyebrow">Задания на сегодня</span>' + qs.map((q) => { const done = d.q.indexOf(q.id) >= 0, isEx = !!EX[q.id]; return '<div class="task' + (done ? ' done' : '') + '"><h3 class="t-title">' + esc(isEx ? EX[q.id].name : 'Тренировка дня') + '</h3>' +
      '<div class="t-meta"><span class="t-chips"><span class="t-chip">' + (done ? 'Готово' : !isEx ? 'Вся программа' : q.inner ? 'Внутренние' : 'Внешние') + '</span>' + (isEx ? '<button class="t-btn" data-a="free" data-ex="' + q.id + '" aria-label="Начать: ' + esc(EX[q.id].name) + '">' + ic('play', 20) + '</button><button class="t-btn ghost" data-a="how" data-ex="' + q.id + '" aria-label="Как делать: ' + esc(EX[q.id].name) + '">' + ic('info', 20) + '</button>' : '') + '</span>' +
      '<span class="t-rw">' + ic('up', 18) + '<b>' + (done ? '✓' : '+40') + '</b></span></div>' +
      '<p class="t-desc">' + esc(q.text) + '. Сделано: ' + Math.min(q.have, q.need) + ' из ' + q.need + '.</p>' + bar(q.have / q.need * 100, 'thin') + '</div>'; }).join('') +
    '<div class="branches"><div class="card branch out"><h3>Внешние мышцы</h3><div class="lv">' + io.L + '</div><div class="small muted" style="margin-bottom:6px">то, что видно в зеркале</div>' + bar(io.pct) + '</div><div class="card branch in"><h3>Внутренние мышцы</h3><div class="lv">' + ii.L + '</div><div class="small muted" style="margin-bottom:6px">кор, осанка, суставы</div>' + bar(ii.pct, 'inner') + '</div></div>';
}
// Эмблема серии: голубой «экранчик», расходящиеся дуги, приводочные метки и стрелка — доля пути до ближайшей награды
function emblem(p) {
  const a = (-130 + clamp(p, 0, 1) * 260) * Math.PI / 180, hx = (50 + Math.sin(a) * 9).toFixed(1), hy = (33 - Math.cos(a) * 9).toFixed(1);
  const arcs = [18, 25, 32, 39].map((r, i) => '<path d="M' + (50 - r) + ' ' + (33 - r * .55) + 'A' + r + ' ' + r + ' 0 0 0 ' + (50 - r) + ' ' + (33 + r * .55) + '" stroke-width="' + (4.5 - i * .6) + '"/><path d="M' + (50 + r) + ' ' + (33 - r * .55) + 'A' + r + ' ' + r + ' 0 0 1 ' + (50 + r) + ' ' + (33 + r * .55) + '" stroke-width="' + (4.5 - i * .6) + '"/>').join('');
  return '<svg class="emb" viewBox="0 0 100 66" aria-hidden="true"><defs><pattern id="embdots" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#8FB5BD" opacity=".5"/></pattern></defs><rect width="100" height="66" fill="#BFE4EA"/><rect width="100" height="66" fill="url(#embdots)"/>' +
    '<g stroke="#3B3F4A" fill="none"><path d="M0 16H9M91 16H100M0 50H9M91 50H100" stroke-width="2.6"/><path d="M9 8V58M91 8V58M50 5V10M50 56V61M4 33H96" stroke-width=".5"/>' + arcs + '<circle cx="50" cy="33" r="12" stroke-width="2.2" fill="#BFE4EA"/><path d="M50 33L' + hx + ' ' + hy + '" stroke-width="2"/></g>' +
    '<g fill="#3B3F4A"><rect x="9" y="12" width="4" height="4"/><rect x="87" y="12" width="4" height="4"/><rect x="9" y="50" width="4" height="4"/><rect x="87" y="50" width="4" height="4"/><circle cx="50" cy="33" r="1.8"/>' + [0, 90, 180, 270].map((d) => '<rect x="49.5" y="22.5" width="1" height="2.4" transform="rotate(' + d + ' 50 33)"/>').join('') + '</g></svg>';
}
function streakCard() {
  const m = mondayOf(), ti = wdIdx(), k = dayKey(), alive = streakAlive(), n = alive ? S.streak.n : 0, doneToday = S.streak.last === k;
  const next = Object.keys(MILE).map(Number).find((x) => x > n);
  const days = WD.map((w, i) => { const d = S.days[dayKey(m.getTime() + i * 864e5)], on = d && d.xp > 0; return '<div class="sd' + (on ? ' on' : '') + (i === ti ? ' today' : '') + '"><i>' + (on ? '■' : i < ti ? '·' : '') + '</i>' + w + '</div>'; }).join('');
  // серия как экспедиция: вчера пройдено, сегодня в работе, завтра закрыто, дальше — день с наградой
  const yk = dayKey(Date.now() - 864e5), yd = S.days[yk], yOn = !!(yd && yd.xp > 0), td = S.days[k], num = doneToday ? n : n + 1;
  const stage = (cls, top, title, sub, extra) => '<div class="stg ' + cls + '"><span class="stg-err">' + top + '</span>' + (extra || '<i class="stg-dash"></i>') + '<b>' + title + '</b><span class="stg-sub">' + sub + '</span></div>';
  const cards = (num > 1 || yOn ? stage('done', '', 'День: ' + Math.max(1, num - 1), 'Пройден<br>Счёт: ' + fmtN(yd ? Math.round(yd.xp) : 0), '<canvas class="stg-art" data-banner="x" data-plain="1" data-tone="mag" data-seed="' + yk + '" aria-hidden="true"></canvas><svg class="stg-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12l6 6L21 5" fill="none" stroke="#fff" stroke-width="3.2"/></svg>') : '') +
    stage(doneToday ? 'done plain' : 'now', doneToday ? 'Принято //<br>Закрыто _' : 'Ошибка 1218 //<br>Ожидание _', 'День: ' + num, doneToday ? 'Засчитан<br>Счёт: ' + fmtN(td ? Math.round(td.xp) : 0) : 'Выполнение', doneToday ? '<svg class="stg-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12l6 6L21 5" fill="none" stroke="#DDF5EE" stroke-width="3.2"/></svg>' : '') +
    stage('lock', 'Ошибка 1218 //<br>Ожидание _', 'День: ' + (num + 1), 'Закрыт') +
    (next ? stage('lock prize', '', 'День ' + next, 'Награда<br>+' + MILE[next] + ' XP', ic('star', 40)) : '');
  return '<div class="exped"><div class="ex-head"><div class="ex-badge">' + emblem(next ? n / next : 1) + '<b>Серия: ' + n + '</b></div><div><h2 class="ex-title">' + (n ? 'Экспедиция продолжается' : 'Экспедиция не начата') + '</h2>' +
    '<ul class="ex-list"><li>Один подход в день сохраняет серию.</li><li>Бонус к опыту сейчас: +' + (alive ? streakPct() : 0) + '%.</li><li>' + (doneToday ? 'Сегодня засчитано, жду завтра.' : savable() ? 'Вчера был пропуск. Позанимайся сегодня — заморозка сохранит серию.' : n ? 'Сегодня ещё не отмечено: до полуночи, иначе серия сгорит.' : 'Начни сегодня — первый день уже считается.') + '</li></ul></div></div>' +
    '<div class="stgs">' + cards + '</div><div class="sdays">' + days + '</div>' +
    '<div class="ex-acts"><button class="ex-btn go" data-a="start-day"><i>▶</i>' + (doneToday ? 'Ещё один заход' : 'Продолжить экспедицию') + '</button><button class="ex-btn" data-a="share-hero"><i>↗</i>Поделиться серией</button></div>' + (online && ME && !ME.solo ? '<button class="frz" data-a="frz-shop"><span class="frz-i">❄</span><span>Заморозок серии: <b>' + frz() + '</b></span><em>' + (frz() ? 'Ещё' : 'Купить') + ' →</em></button>' : '') + '</div>';
}
/* ---------- Рейтинг ---------- */
const RB = { ex: 'xp', period: 'week', data: null, loading: false, err: '' };
const RB_EX = [['xp', 'Очки рейтинга'], ['streak', 'Ударный режим'], ['pushup', 'Отжимания'], ['squat', 'Приседания'], ['swing', 'Махи гирей'], ['lunge', 'Выпады'], ['bridge', 'Ягодичный мост'], ['press', 'Жим гири'], ['row', 'Тяга гири'], ['deadlift', 'Становая с гирей'], ['plank', 'Планка, секунды']];
async function loadBoard() {
  if (!online) return;
  RB.loading = true; RB.err = '';
  const to = dayKey(), d = new Date(); let from = to;
  if (RB.period === 'week') from = dayKey(mondayOf()); else if (RB.period === 'month') from = dayKey(new Date(d.getFullYear(), d.getMonth(), 1, 12)); else if (RB.period === 'all') from = '';
  const key = RB.ex + RB.period;
  try { const r = await api('/api/board?ex=' + RB.ex + '&to=' + to + (from ? '&from=' + from : '')); if (key === RB.ex + RB.period) RB.data = r; }
  catch (e) { RB.err = 'Не удалось загрузить рейтинг. Проверь связь и открой вкладку ещё раз.'; }
  RB.loading = false; if (tab === 'rank' && !run) render();
}
const face = (id) => { let h = 2166136261; for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; const col = ['#FF4FC3', '#2BD9FF', '#E4F23A', '#FF5A36', '#B9A7FF'][h % 5]; let px = ''; for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { h = Math.imul(h ^ (h >>> 13), 2246822507) >>> 0; if (h & 4) px += '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="1.05" height="1.05"/>' + (x < 2 ? '<rect x="' + (6 - x) + '" y="' + (y + 2) + '" width="1.05" height="1.05"/>' : ''); } return '<svg class="sq-av" viewBox="0 0 9 9" aria-hidden="true"><circle cx="4.5" cy="4.5" r="4.3" fill="#1B1C2A" stroke="#C9CDE4" stroke-width=".35"/><g fill="' + col + '">' + px + '</g></svg>'; };
function viewRank() {
  const head = '<div class="cine" aria-hidden="true"><div class="cine-top"><span>S993</span><span>G963</span></div><canvas data-strata="1"></canvas><div class="cine-bot"><span>I465</span><span>X603</span></div><p>[Сканирование...]<br>Соперники . . . найдены<br>Сила сигнала . . . 100%</p></div><h2 style="font-size:28px">Рейтинг</h2>';
  if (!online) return head + '<div class="card"><p style="margin:0">' + (ME && ME.solo ? 'Сервер запущен без токена бота, поэтому профили и рейтинг выключены. Задай переменную BOT_TOKEN.' : 'Рейтинг работает только внутри Telegram и при наличии связи. Твои результаты сохранены и уйдут в зачёт при следующем входе.') + '</p></div>';
  const streak = RB.ex === 'streak', per = [['day', 'День'], ['week', 'Неделя'], ['month', 'Месяц']].concat(RB.ex === 'xp' ? [['all', 'Всё время']] : []);
  const d = RB.data, unitOf = streak ? ' дн.' : RB.ex === 'xp' ? ' очк.' : '';
  // строка отряда: портрет из пикселей, цветная метка-позиция, двойные полоски
  const vmax = d && d.top.length ? Math.max.apply(null, d.top.map((r) => r.v)) || 1 : 1;
  const rows = d ? d.top.map((r) => '<div class="sq' + (r.me ? ' me' : '') + '">' + face(r.id) + '<div class="sq-b"><div class="sq-mini"><i></i><u></u></div><div class="sq-bar"><i style="width:' + clamp(r.v / vmax * 100, 2, 100) + '%"></i></div><div class="sq-n"><span class="sq-tag t' + Math.min(4, r.rank) + '">' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[(r.rank - 1) % 26] + r.rank + '</span><span class="nm">' + esc(r.name) + '</span>' + (r.me ? '<span class="sq-you">ты</span>' : '') + (isOwner() && !r.me ? '<button class="link" style="padding:0;font-size:12px" data-a="hide" data-id="' + r.id + '">скрыть</button>' : '') + '<span class="num">' + fmtN(r.v) + unitOf + '</span></div></div></div>').join('') : '';
  const lead = d && d.top.length ? '<div class="sq-ev"><b>' + esc(d.top[0].name) + '</b> держит первое место</div>' : '';
  return head + duelCard() + '<p class="muted small" style="margin:6px 0 0">В рейтинг идут только повторения, которые посчитала камера. Очки начисляет сервер: за повтор, без надбавки за вес гири. Ручной счёт остаётся в личном прогрессе.' + (isOwner() && ME.users ? ' Участников: ' + ME.users + '.' : '') + '</p>' +
    '<div class="field"><select id="rb-ex" aria-label="Что сравниваем">' + RB_EX.map((x) => '<option value="' + x[0] + '"' + (x[0] === RB.ex ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div>' +
    (streak ? '' : '<div class="seg">' + per.map((x) => '<button data-a="rb-per" data-v="' + x[0] + '" aria-pressed="' + (x[0] === RB.period) + '">' + x[1] + '</button>').join('') + '</div>') +
    '<div class="card" style="padding:6px 14px">' + (RB.err ? '<p class="err">' + esc(RB.err) + '</p>' : !d ? frameFx(1, 'Поиск соперников', 'flat') : rows ? lead + rows : '<p class="muted">Пока пусто. Сделай подход и стань первым.</p>') + '</div>' +
    (d && d.me ? '<div class="small muted" style="text-align:center">Твоё место: ' + d.me.rank + ' из ' + d.total + '</div>' : d && d.total ? '<div class="small muted" style="text-align:center">Тебя пока нет в этом списке.</div>' : '') +
    '<div class="card"><span class="eyebrow">Лига недели</span><p class="small" style="margin:6px 0 10px">Каждый понедельник тройка лучших по очкам рейтинга за прошлую неделю получает награду: 300, 200 и 100 XP и достижение «Призёр недели».</p></div>' + (d && d.me ? '<button class="btn block" data-a="share-rank">Поделиться местом в рейтинге</button>' : '') + inviteCard() + statsCard() + adminCard();
}
let ADMIN = null;
// Воронка и активность участников — видит только владелец
const STATS = { d: null, loading: false, open: 0, acts: {}, t: 0 };
function loadStats(force) { if (!online || !isOwner() || STATS.loading || (!force && Date.now() - STATS.t < 20000)) return; STATS.loading = true; api('/api/admin/stats').then((r) => { STATS.d = r; STATS.t = Date.now(); }).catch(() => {}).then(() => { STATS.loading = false; if ((tab === 'rank' || tab === 'today') && !run && !$('#onb') && TOUR.i < 0) render(); }); }
const ago = (t, now) => { if (!t) return 'ещё не заходил'; const m = Math.floor((now - t) / 60000); return m < 3 ? 'сейчас в сети' : m < 60 ? m + ' мин назад' : m < 1440 ? Math.floor(m / 60) + ' ч назад' : m < 2880 ? 'вчера' : new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }); };
const actText = (k, i) => { const exn = (id) => (EX[id] ? EX[id].name : id); return k === 'open' ? 'Открыл приложение' : k === 'tab' ? 'Перешёл: ' + ({ today: 'Сегодня', gym: 'Зал', rank: 'Рейтинг', plan: 'План', hero: 'Герой' }[i] || i) : k === 'cam' ? 'Запустил тренировку' + (i ? ': ' + i : '') : k === 'how' ? 'Смотрел технику: ' + exn(i) : k === 'onb' ? 'Заполнил анкету' : k === 'share' ? 'Поделился результатом' : k === 'invite' ? 'Отправил приглашение' : k === 'reps' ? 'С камерой: ' + exn(i.split(':')[0]) + ' × ' + (i.split(':')[1] || '') : k === 'quest' ? 'Выполнил задание' : k === 'done' ? 'Закрыл тренировку дня' : k === 'boss' ? 'Победил босса' : k === 'league' ? 'Получил награду лиги' : k === 'duel' ? (i === 'call' ? 'Вызвал на дуэль' : i === 'accept' ? 'Принял дуэль' : i === 'invite' ? 'Позвал на дуэль в чат' : 'Дуэль окончена') : k === 'freeze' ? 'Заморозка спасла серию' : k === 'buy' ? (i === 'morning' ? 'Купил «Утреннюю зарядку»' : 'Купил заморозки: ' + i) : k; };
// Полоска владельца наверху экрана «Сегодня»: сколько людей в сети и за день, нажатие открывает воронку
function ownerBar() {
  if (!isOwner() || (ME && ME.solo)) return '';
  const d = STATS.d; if (!d) loadStats(); else if (Date.now() - STATS.t > 60000) loadStats();
  return '<button class="obar" data-a="st-open"><span class="obar-dot' + (d && d.online ? ' on' : '') + '"></span><span>В сети: <b>' + (d ? d.online : '…') + '</b></span><span>Сегодня: <b>' + (d ? d.today : '…') + '</b></span><span>Всего: <b>' + (d ? d.total : '…') + '</b></span><em>Воронка →</em></button>';
}
function statsCard() {
  if (!online || !isOwner() || (ME && ME.solo)) return '';
  const d = STATS.d; if (!d) { loadStats(); return '<div class="card"><span class="eyebrow">Воронка (видно только владельцу)</span><p class="small muted" style="margin:8px 0 0">Загружаю…</p></div>'; }
  const top = d.funnel[0][1] || 1, hm = (t) => new Date(t).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const fun = d.funnel.map((f, i) => '<div class="fn"><div class="fn-h"><span>' + (i + 1) + '. ' + f[0] + '</span><b>' + f[1] + ' <em>' + Math.round(f[1] / top * 100) + '%</em></b></div><i><u style="width:' + clamp(f[1] / top * 100, f[1] ? 2 : 0, 100) + '%"></u></i></div>').join('');
  const users = d.users.map((u) => { const op = STATS.open === u.id, acts = STATS.acts[u.id], lk = u.last.split('|');
    return '<div class="fu' + (u.on ? ' on' : '') + '"><button class="fu-h" data-a="st-user" data-id="' + u.id + '" aria-expanded="' + op + '"><span class="fu-dot"></span><span class="fu-n"><b>' + esc(u.name) + '</b><small>' + ago(u.seen, d.now) + (u.last ? ' · ' + esc(actText(lk[0], lk[1] || '')) : '') + '</small></span><span class="fu-r">' + (u.today ? u.today + ' повт.' : '—') + '</span></button>' +
      (op ? '<div class="fu-b"><p class="small muted" style="margin:0 0 6px">Пришёл: ' + new Date(u.created).toLocaleDateString('ru-RU') + ' · заходил дней: ' + u.vis + ' · дней с камерой: ' + u.days + ' · серия: ' + u.streak + ' · очки: ' + fmtN(u.xp) + '</p>' + (!acts ? '<p class="small muted" style="margin:0">Загружаю…</p>' : acts.length ? acts.map((a) => '<div class="fu-a"><span>' + (statDayOf(a.t) === statDayOf(d.now) ? hm(a.t) : new Date(a.t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) + ' ' + hm(a.t)) + '</span>' + esc(actText(a.kind, a.info)) + '</div>').join('') : '<p class="small muted" style="margin:0">Действий пока не записано.</p>') + '</div>' : '') + '</div>'; }).join('');
  return '<div class="card" id="funnel"><div class="row between"><span class="eyebrow">Воронка (видно только владельцу)</span><button class="link" data-a="st-refresh">Обновить</button></div>' +
    '<div class="kv st-kv"><div><b>' + d.online + '</b><span>сейчас в сети</span></div><div><b>' + d.today + '</b><span>заходили сегодня</span></div><div><b>' + d.yesterday + '</b><span>вчера</span></div><div><b>' + d.trained + '</b><span>занимались сегодня</span></div><div><b>' + d.fresh + '</b><span>новых сегодня</span></div><div><b>' + d.total + '</b><span>всего участников</span></div></div>' + '<p class="small" style="margin:-6px 0 12px;color:' + (d.persistent ? 'inherit' : '#FF6B6B') + '">' + (d.persistent ? 'Хранилище: постоянный диск ✓. Копия базы приходит тебе в Telegram раз в неделю.' : 'Внимание: постоянный диск не подключён — данные сотрутся при обновлении!') + ' <button class="link" data-a="bk-now">Прислать копию сейчас</button></p>' + (d.pays ? '<p class="small" style="margin:-6px 0 12px">Покупок: <b>' + d.pays.n + '</b> · получено звёзд: <b>' + d.pays.s + '</b></p>' : '') +
    '<div class="fns">' + fun + '</div><span class="eyebrow" style="display:block;margin-top:14px">Участники: кто что делает</span>' + users + '<p class="small muted" style="margin:10px 0 0">Сутки считаются по московскому времени. «В сети» — был активен в последние две минуты. Лента действий пишется с этого обновления и хранится 60 дней.</p></div>';
}
const statDayOf = (t) => new Date(t + 180 * 60000).toISOString().slice(0, 10);
function loadAdmin() { if (!online || !isOwner()) return; api('/api/admin/users').then((r) => { ADMIN = r.users || []; if (tab === 'rank' && !run) render(); }).catch(() => {}); }
function adminCard() {
  if (!online || !isOwner()) return '';
  if (!ADMIN) { loadAdmin(); return ''; }
  const rows = ADMIN.map((u) => '<div class="supp"><div class="row between wrap"><b>' + esc(u.name) + (u.hidden ? ' <span class="tag kb">скрыт</span>' : '') + '</b><button class="link" style="padding:0" data-a="' + (u.hidden ? 'unhide' : 'hide') + '" data-id="' + u.id + '">' + (u.hidden ? 'вернуть в рейтинг' : 'скрыть') + '</button></div><div class="small muted">Срабатываний защиты: ' + u.flags + (u.note ? '. Последнее: ' + esc(u.note) : '') + ' · ' + fmtN(u.xp) + ' очк.</div></div>').join('');
  return '<div class="card"><span class="eyebrow">Проверка участников (видно только владельцу)</span>' + (rows || '<p class="small muted" style="margin:8px 0 0">Подозрительных нет. Сюда попадают те, у кого сработала проверка темпа или дневной потолок.</p>') + '</div>';
}
function viewGym() {
  const p = S.profile;
  const bars = (id) => { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; let o = ''; for (let i = 0; i < 9; i++) { h = Math.imul(h ^ (h >>> 13), 2246822507) >>> 0; o += '<i style="width:' + (18 + h % 78) + '%' + (i % 4 === 3 ? ';background:none;border:1px solid #F2F2EE;height:5px' : '') + '"></i>'; } return o; };
  const items = '<div class="dos-grid">' + Object.keys(EX).filter((id) => !EX[id].kb || p.kb > 0).map((id) => '<div class="dos' + (exIsInner(id) ? ' in' : '') + '"><button class="dos-top" data-a="how" data-ex="' + id + '" aria-label="Как делать: ' + esc(EX[id].name) + '"><span class="dos-name">' + esc(EX[id].name) + '</span><span class="dos-art"><span class="dos-bars" aria-hidden="true">' + bars(id) + '</span>' + demoTag(id, 104) + '</span></button><div class="dos-foot"><span class="tags">' + tagOf(id) + '</span><button class="go" data-a="free" data-ex="' + id + '">Старт</button></div></div>').join('') + '</div>';
  return '<h2 style="font-size:28px">Зал</h2><p class="muted small" style="margin:-6px 0 0">Свободная тренировка: любое упражнение, опыт идёт в зачёт. Нажми на упражнение, чтобы посмотреть технику. Где стоит метка «камера», повторения считаются сами.</p>' + mornCard() + kbCard() + items;
}
// Карта недели: дни как зоны на местности, маршрут между ними, босс — красный ромб
function weekMap(prog, m, ti) {
  let h = 2166136261; for (const ch of dayKey(m)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  const P = [[70, 44], [236, 70], [118, 118], [262, 158], [92, 196], [226, 244], [120, 292]];
  const blob = (cx, cy, r) => { const ph = rnd() * 6.28, k = 2 + Math.floor(rnd() * 3); let d = ''; for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, rr = r * (1 + .22 * Math.sin(a * k + ph) + .1 * Math.sin(a * 5 + ph * 2)); d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr * 1.25).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; };
  let land = '', cont = '', px = '';
  [[170, 110, 150], [150, 240, 130]].forEach((c) => { land += '<path d="' + blob(c[0], c[1], c[2]) + '" fill="#4C5266" opacity=".55"/>'; });
  P.forEach((p, i) => { [58, 40, 24].forEach((r, j) => { if ((i + j) % 2 === 0) cont += '<path d="' + blob(p[0] + 20, p[1], r) + '"/>'; }); for (let k = 0; k < 16; k++) { const x = Math.round((p[0] + (rnd() - .3) * 70) / 4) * 4, y = Math.round((p[1] + (rnd() - .5) * 34) / 4) * 4, w = 4 + Math.floor(rnd() * 4) * 4; px += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="4" opacity="' + (.25 + rnd() * .5).toFixed(2) + '"/>'; } });
  const b = boss(), now = dayKey();
  const labels = prog.week.map((w, i) => { const dk = dayKey(m.getTime() + i * 864e5), done = S.days[dk] && S.days[dk].done, st = w.rest ? 'rest' : i === ti ? 'now' : done ? 'done' : dk < now ? 'miss' : 'next';
    const t = (WD[i] + ' · ' + (w.rest ? 'отдых' : w.name)).toUpperCase(), tw = t.length * 6.6 + 14, x = clamp(P[i][0] - 10, 4, 356 - tw), y = P[i][1];
    return '<g class="mz ' + st + '"' + (w.rest ? '' : ' data-a="start-wd" data-i="' + i + '" role="button" aria-label="Начать: ' + esc(w.name) + '"') + '>' + (st === 'now' || st === 'miss' ? '<path d="M' + (x + 8) + ' ' + (y - 16) + 'h5v4h-5zM' + (x + 15) + ' ' + (y - 16) + 'h5v4h-5zM' + (x + 22) + ' ' + (y - 16) + 'h5v4h-5z" class="mz-sq"/>' : '') + (w.rest ? '' : '<rect x="' + x + '" y="' + (y - 10) + '" width="' + tw.toFixed(0) + '" height="20" class="mz-box"/>') + '<text x="' + (x + 7) + '" y="' + (y + 4.5) + '">' + esc(t) + '</text></g>'; }).join('');
  const route = P.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(''), me = P[ti];
  return '<svg class="wmap" viewBox="0 0 360 320" role="img" aria-label="Карта недели"><rect width="360" height="320" fill="#2A2D3A"/><g>' + land + '</g><g fill="none" stroke="#8A93B4" stroke-width=".7" opacity=".55">' + cont + '</g><g fill="#C9CDE4">' + px + '</g>' +
    '<path d="' + route + '" fill="none" stroke="#F2F2EE" stroke-width="1.2" stroke-dasharray="2 5" opacity=".7"/>' + labels +
    '<g transform="translate(' + (me[0] - 22) + ' ' + (me[1] + 18) + ')"><path d="M-9 -9h18v10l-9 9-9-9z" fill="#F2E21A"/><text x="0" y="3" text-anchor="middle" class="mz-me">ТЫ</text></g>' +
    '<g transform="translate(318 292)" class="' + (b.dead ? 'mz-dead' : '') + '"><rect x="-13" y="-13" width="26" height="26" transform="rotate(45)" fill="' + (b.dead ? '#6A6E78' : '#FF2D55') + '"/><path d="M-6 -6l12 12M6 -6l-12 12" stroke="#1B1C1F" stroke-width="2.4"/><text x="0" y="-24" text-anchor="middle" class="mz-boss">' + esc(b.name.toUpperCase()) + '</text></g>' +
    '<text x="6" y="314" class="mz-foot">' + dayKey(m) + ' · HP ' + fmtN(b.hp - b.dmg) + '</text></svg>';
}
function viewPlan() {
  const p = S.profile, prog = buildProgram(p), pl = isOwner() ? plan(p) : null, m = mondayOf(), ti = wdIdx();
  const week = prog.week.map((w, i) => { const dk = dayKey(m.getTime() + i * 864e5), done = S.days[dk] && S.days[dk].done; return '<div class="wd' + (w.rest ? '' : ' train') + (i === ti ? ' today' : '') + (done ? ' done' : '') + '">' + WD[i] + '<b>' + (w.rest ? '·' : w.name.split(' ')[0].slice(0, 5)) + '</b></div>'; }).join('');
  const days = prog.week.map((w, i) => w.rest ? '' : '<div class="card"><div class="row between"><h3 style="font-size:17px">' + WD[i] + ' · ' + esc(w.name) + '</h3><button class="link" data-a="start-wd" data-i="' + i + '">Начать</button></div><div class="exlist" style="margin-bottom:0">' + w.items.map((it) => '<div class="exrow"><button class="how" data-a="how" data-ex="' + it.ex + '">' + esc(EX[it.ex].name) + '</button><span class="num">' + target(it) + '</span></div>').join('') + '</div></div>').join('');
  return '<h2 style="font-size:28px">План под тебя</h2><p class="muted small" style="margin:-6px 0 0">' + p.age + ' лет' + (isOwner() ? ' · ' + p.h + ' см · ' + p.w + ' кг' + (p.city ? ' · ' + esc(p.city) : '') : '') + (p.kb ? ' · гиря ' + p.kb + ' кг' : ' · без гири') + '</p>' +
    weekMap(prog, m, ti) + '<div class="week">' + week + '</div>' + (prog.deload ? '<div class="warn">Разгрузочная неделя: объём снижен, чтобы тело догнало нагрузку.</div>' : '') + days + (!isOwner() ? '' :
    '<div class="card"><span class="eyebrow">Питание</span><h3 style="font-size:18px;margin:6px 0 10px">' + esc(pl.mode) + '</h3><div class="kv"><div><b>' + fmtN(pl.kcal) + '</b><span>ккал в день</span></div><div><b>' + pl.prot + ' г</b><span>белок</span></div><div><b>' + pl.fat + ' г</b><span>жиры</span></div><div><b>' + pl.carb + ' г</b><span>углеводы</span></div><div><b>' + String(pl.water).replace('.', ',') + ' л</b><span>вода, +0,5 л в день тренировки</span></div></div><p class="small muted" style="margin:10px 0 0">Расчёт по формуле Миффлина — Сан Жеора: обмен покоя ' + fmtN(pl.bmr) + ' ккал, расход с тренировками ' + fmtN(pl.tdee) + ' ккал. Через две недели сверься с весами и зеркалом и поправь на 100–150 ккал.</p></div>' +
    '<div class="card"><span class="eyebrow">Восстановление</span><ul class="list in">' + pl.rec.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul></div>' +
    '<div class="card"><span class="eyebrow">Витамины и добавки</span>' + pl.supp.map((s) => '<div class="supp"><div class="row between wrap"><b>' + esc(s.n) + (s.now ? ' <span class="tag now">сейчас сезон</span>' : '') + '</b><span class="dose">' + esc(s.dose) + '</span></div><div class="small muted" style="margin-top:3px">' + esc(s.t) + (s.test ? ' ' + esc(s.test) : '') + '</div></div>').join('') +
    '<div class="warn" style="margin-top:8px">Это общие ориентиры, а не назначение. Перед приёмом добавок сдай анализы и обсуди дозы с врачом, особенно если есть хронические болезни или ты принимаешь лекарства.</div></div>');
}
let heroTab = 'all';
// Каркасная фигура: сетка по контуру тела, мышечные зоны темнеют по мере прокачки
// Обучающий тур для новичков: подсветка элемента и короткая подсказка, шаг за шагом
const TOUR_STEPS = [
  { title: 'Добро пожаловать в Кузню', text: 'Камера телефона сама считает твои повторения. За минуту покажу, что где находится.' },
  { tab: 'today', sel: '.exped', title: 'Серия дней', text: 'Один подход с камерой в день продолжает серию. Чем длиннее серия, тем больше опыта за каждое повторение.' },
  { tab: 'today', sel: '.task', title: 'Задания на сегодня', text: 'Короткие задания на день. За каждое выполненное — дополнительный опыт.' },
  { tab: 'gym', sel: '.dos', title: 'Зал', text: 'Здесь все упражнения. Нажми на карточку, чтобы посмотреть технику, или «Старт», чтобы сразу начать подход.' },
  { tab: 'gym', title: 'Как поставить телефон', text: 'Поставь телефон в двух-трёх шагах от себя, чтобы тебя было видно целиком, и разреши доступ к камере. Кнопка «Вид» на экране тренировки меняет картинку: фильтр, обычная камера или без картинки.' },
  { tab: 'rank', sel: '#tabs [data-tab=rank]', title: 'Рейтинг', text: 'Соревнование с другими участниками. В зачёт идут только повторения, которые посчитала камера.' },
  { tab: 'plan', sel: '#tabs [data-tab=plan]', title: 'План', text: 'Тренировки по дням недели, подобранные под тебя. Открой день и нажми «Начать».' },
  { tab: 'hero', sel: '.ch-body', title: 'Герой', text: 'Твой прогресс. Чем больше тренируешь зону тела, тем ярче она светится. Ниже — достижения и настройки.' },
  { tab: 'gym', title: 'Всё готово', text: 'Сделай первый подход — выбери любое упражнение и нажми «Старт». Пройти обучение заново можно в настройках на экране «Герой».', last: 1 },
];
const TOUR = { i: -1, t: 0 };
function tourPlace() {
  const el = $('#tour'); if (!el || TOUR.i < 0) return;
  const st = TOUR_STEPS[TOUR.i], hole = el.querySelector('.tour-hole'), card = el.querySelector('.tour-card'), vh = window.innerHeight, vw = window.innerWidth;
  const tg = st.sel ? document.querySelector(st.sel) : null, r = tg ? tg.getBoundingClientRect() : null;
  if (!r || r.width < 4) { el.classList.add('nohole'); card.style.top = '50%'; card.style.bottom = 'auto'; card.style.transform = 'translateY(-50%)'; return; }
  el.classList.remove('nohole');
  const x0 = Math.max(4, r.left - 6), y0 = Math.max(4, r.top - 6), x1 = Math.min(vw - 4, r.right + 6), y1 = Math.min(vh - 4, r.bottom + 6);
  hole.style.left = x0 + 'px'; hole.style.top = y0 + 'px'; hole.style.width = (x1 - x0) + 'px'; hole.style.height = (y1 - y0) + 'px';
  card.style.transform = 'none';
  if ((y0 + y1) / 2 < vh / 2) { card.style.top = Math.min(y1 + 14, vh - card.offsetHeight - 12) + 'px'; card.style.bottom = 'auto'; } else { card.style.bottom = Math.min(vh - y0 + 14, vh - card.offsetHeight - 12) + 'px'; card.style.top = 'auto'; }
}
function tourShow() {
  const st = TOUR_STEPS[TOUR.i]; let el = $('#tour');
  if (!el) { el = document.createElement('div'); el.id = 'tour'; document.body.appendChild(el); }
  if (st.tab && tab !== st.tab) { tab = st.tab; render(); }
  window.scrollTo(0, 0);
  el.innerHTML = '<div class="tour-hole"></div><div class="tour-card" role="dialog" aria-label="Обучение"><span class="tour-n">' + (TOUR.i + 1) + ' / ' + TOUR_STEPS.length + '</span><h3>' + st.title + '</h3><p>' + st.text + '</p><div class="tour-btns">' + (st.last ? '' : '<button class="link" data-a="tour-skip">Пропустить</button>') + '<button class="btn fire" data-a="tour-next">' + (st.last ? 'Начать' : 'Дальше') + '</button></div></div>';
  el.classList.add('nohole');
  const tg = st.sel ? document.querySelector(st.sel) : null; if (tg && !tg.closest('#tabs')) tg.scrollIntoView({ block: 'center' });
  requestAnimationFrame(() => requestAnimationFrame(tourPlace));
  clearInterval(TOUR.t); TOUR.t = setInterval(tourPlace, 400);
}
function tourStart() { if (run || !S.profile) return; TOUR.i = 0; tourShow(); }
function tourEnd() { TOUR.i = -1; clearInterval(TOUR.t); const el = $('#tour'); if (el) el.remove(); S.set.tour = 1; save(); if (!run) render(); window.scrollTo(0, 0); }
// Дуэли: вызов соперника на раунд, сутки, три дня или неделю
const DU = { d: null, t: 0, loading: false, f: { to: 0, kind: 'day', ex: 'squat' }, err: '', seen: {} };
const DU_K = { round: 'Раунд', day: 'Сутки', d3: '3 дня', week: 'Неделя' };
const DU_HINT = { round: 'Онлайн: оба жмут «Готов», общий отсчёт и минута на подход. Счёт соперника виден сразу.', day: 'Кто наберёт больше очков с камерой за 24 часа.', d3: 'Кто наберёт больше очков с камерой за три дня.', week: 'Кто наберёт больше очков с камерой за неделю.' };
function loadDuels(force) { if (!online || !ME || ME.solo || DU.loading || (!force && Date.now() - DU.t < 20000)) return; DU.loading = true;
  api('/api/duels').then((r) => { DU.d = r; DU.t = Date.now(); r.off = r.now - Date.now(); }).catch(() => {}).then(() => { DU.loading = false; if ($('.du-sheet')) duelSheet(); else if ((tab === 'rank' || tab === 'today') && !run && !$('#onb') && TOUR.i < 0 && !$('#sheet:not([hidden])')) { render(); duelPopups(); } }); }
const duLeft = (t1) => { const ms = t1 - (Date.now() + ((DU.d && DU.d.off) || 0)); if (ms <= 0) return 'подводим итог'; const h = ms / 3600e3; return 'осталось ' + (h >= 48 ? Math.ceil(h / 24) + ' дн.' : h >= 1 ? Math.ceil(h) + ' ч' : Math.max(1, Math.ceil(ms / 60000)) + ' мин'); };
const duName = (d) => DU_K[d.kind] + (d.kind === 'round' ? ' · ' + ((EX[d.ex] || {}).name || d.ex) : '');
function duelRow(d) {
  const who = '<b class="du-opp">' + esc(d.opp.name) + '</b><span class="du-kind">' + esc(duName(d)) + '</span>';
  const score = '<div class="du-score"><span class="' + (d.my >= d.his ? 'lead' : '') + '"><small>Ты</small>' + d.my + '</span><i>:</i><span class="' + (d.his > d.my ? 'lead' : '') + '"><small>' + esc(d.opp.name.split(' ')[0].slice(0, 10)) + '</small>' + d.his + '</span></div>';
  if (d.status === 'pending') return '<div class="du-row pend"><div class="du-top">' + who + '</div>' + (d.mine ? '<p class="small muted">Ждём ответа соперника.</p><button class="link" data-a="du-act" data-do="cancel" data-id="' + d.id + '">Отменить вызов</button>' : '<p class="small">Тебя вызывают на дуэль.</p><div class="du-btns"><button class="btn fire" data-a="du-act" data-do="accept" data-id="' + d.id + '">Принять</button><button class="btn" data-a="du-act" data-do="decline" data-id="' + d.id + '">Отказаться</button></div>') + '</div>';
  if (d.status === 'active') return '<div class="du-row du-on"><div class="du-top">' + who + '<em>' + duLeft(d.t1) + '</em></div>' + score + (d.kind === 'round' ? (d.myDone ? '<p class="small muted">Твой подход засчитан. ' + (d.hisDone ? '' : 'Ждём соперника.') + '</p>' : '<button class="btn fire block" data-a="du-go" data-id="' + d.id + '">' + (d.oppWaiting ? 'Соперник ждёт — войти' : 'Войти в дуэль') + '</button><p class="small muted">Дуэль идёт онлайн: оба заходят, жмут «Готов» и видят счёт друг друга.</p>') : '<p class="small muted">В счёт идут очки за подходы с камерой.</p>') + '</div>';
  return '<div class="du-row done"><div class="du-top">' + who + '<em class="' + (d.win > 0 ? 'w' : d.win < 0 ? 'l' : '') + '">' + (d.win > 0 ? 'Победа' : d.win < 0 ? 'Поражение' : 'Ничья') + '</em></div>' + score + '</div>';
}
function duelCard() {
  if (!online || !ME || ME.solo) return '';
  loadDuels(); const d = DU.d;
  const rows = !d ? '<p class="small muted">Загружаю…</p>' : d.list.length ? d.list.map(duelRow).join('') : '<p class="small muted" style="margin:0 0 10px">Пока нет дуэлей. Выбери соперника и формат: один раунд, сутки, три дня или неделя. Победителю — бонусный опыт.</p>';
  return '<div class="card du" id="duels"><div class="row between"><h3>⚔ Дуэли</h3><button class="link" data-a="du-refresh">Обновить</button></div>' + rows + '<button class="btn block" data-a="du-new">Вызвать на дуэль</button></div>';
}
function duelBar() { // на экране «Сегодня»: входящие вызовы и идущие дуэли
  if (!online || !ME || ME.solo) return ''; loadDuels(); const d = DU.d; if (!d) return '';
  const inc = d.list.filter((x) => x.status === 'pending' && !x.mine).length, act = d.list.filter((x) => x.status === 'active');
  if (!inc && !act.length) return '';
  const a = act[0];
  return '<button class="obar du-bar" data-a="du-open"><span>⚔</span>' + (inc ? '<span>Вызов на дуэль: <b>' + inc + '</b></span>' : '<span>' + esc(a.opp.name.slice(0, 14)) + ' <b>' + a.my + ' : ' + a.his + '</b></span>') + '<em>Дуэли →</em></button>';
}
function duelSheet() {
  let el = $('#sheet'); if (!el) { el = document.createElement('div'); el.id = 'sheet'; document.body.appendChild(el); }
  const d = DU.d, f = DU.f, riv = (d && d.rivals) || [];
  const people = riv.length ? '<div class="du-people">' + riv.map((r) => '<button class="du-p' + (f.to === r.id ? ' on' : '') + '" data-a="du-pick" data-id="' + r.id + '">' + face(r.id) + '<span>' + esc(r.name) + '</span><small>' + r.xp + ' XP</small></button>').join('') + '</div>' : '<p class="small muted">Пока некого вызвать. Пригласи друга — и сразись с ним.</p><button class="btn block" data-a="share">Пригласить друга</button>';
  const kinds = '<div class="du-chips">' + Object.keys(DU_K).map((k) => '<button class="' + (f.kind === k ? 'on' : '') + '" data-a="du-kind" data-k="' + k + '">' + DU_K[k] + '</button>').join('') + '</div><p class="small muted du-hint">' + DU_HINT[f.kind] + ' Приз победителю: +' + ((d && d.kinds[f.kind].prize) || 0) + ' XP.</p>';
  const exs = f.kind === 'round' && d ? '<span class="eyebrow">Упражнение</span><div class="du-chips">' + Object.keys(d.exs).map((k) => '<button class="' + (f.ex === k ? 'on' : '') + '" data-a="du-ex" data-k="' + k + '">' + esc(d.exs[k]) + '</button>').join('') + '</div>' : '';
  el.innerHTML = '<div class="sheet-card du-sheet" role="dialog" aria-label="Новая дуэль"><h3>⚔ Новая дуэль</h3><span class="eyebrow">Соперник</span>' + (d ? people : '<p class="small muted">Загружаю…</p>') + '<span class="eyebrow">Формат</span>' + kinds + exs + (DU.err ? '<p class="err">' + esc(DU.err) + '</p>' : '') + '<button class="btn fire block" data-a="du-send"' + (f.to ? '' : ' disabled') + '>Бросить вызов</button><button class="btn block" data-a="du-inv">Позвать в чат Telegram</button><p class="small muted du-hint">Отправь картинку-вызов человеку или в общий чат. Кто нажмёт — сразится с тобой.</p><button class="btn block" data-a="how-close">Закрыть</button></div>';
  el.hidden = false;
}
async function duelInvite() {
  const f = DU.f; let r; DU.err = '';
  try { r = await api('/api/duel/invite', { method: 'POST', body: { kind: f.kind, ex: f.ex } }); } catch (e) { DU.err = 'Нет связи с сервером.'; return duelSheet(); }
  track('share', 'duel-invite'); haptic('light'); hideHow();
  try { if (r.prepared && tg && tg.shareMessage) { tg.shareMessage(r.prepared, (ok) => { if (ok) toast('Вызов отправлен', 'Ждём, кто примет'); }); return; } } catch (e) {}
  const link = r.link || location.origin, u = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(r.text);
  try { if (tg && tg.initData && tg.openTelegramLink) { tg.openTelegramLink(u); return; } } catch (e) {}
  if (navigator.share) navigator.share({ text: r.text + ' ' + link }).catch(() => {}); else window.open(u, '_blank');
}
async function duelSend() {
  const f = DU.f; if (!f.to) return; DU.err = '';
  try { await api('/api/duel', { method: 'POST', body: { to: f.to, kind: f.kind, ex: f.ex } }); track('share', 'duel-' + f.kind); f.to = 0; hideHow(); toast('Вызов отправлен', 'Ждём ответа соперника'); loadDuels(true); }
  catch (e) { DU.err = e.status === 400 ? 'Не получилось: с этим соперником уже есть дуэль или у тебя слишком много дуэлей (максимум 5).' : 'Нет связи с сервером.'; duelSheet(); }
}
async function duelAct(id, what) {
  const d = DU.d && DU.d.list.find((x) => x.id === id); hideHow();
  try { await api('/api/duel/act', { method: 'POST', body: { id, do: what } }); if (what === 'accept') { if (d && d.kind === 'round') { DU.seen['a' + id] = 1; return duelGo(id); } toast('Дуэль началась', 'Удачи!'); } } catch (e) { toast('Дуэль уже недоступна'); }
  loadDuels(true);
}
function duelGo(id) { const d = DU.d && DU.d.list.find((x) => x.id === id); if (!d || !EX[d.ex]) return; hideHow(); startRun([{ ex: d.ex, sets: 1, n: 999 }], 'Дуэль', false); run.live = { id, name: d.opp.name, st: 'wait', go: 0, end: 0, his: 0, win: 60, oppReady: false }; }
// Всплывающие окна: вызов, начало и итог дуэли
const duDone = () => { try { return JSON.parse(localStorage.getItem(KEY + '.du') || '[]'); } catch (e) { return []; } };
function duelPop(html) { let el = $('#sheet'); if (!el) { el = document.createElement('div'); el.id = 'sheet'; document.body.appendChild(el); } el.innerHTML = '<div class="sheet-card du-pop" role="dialog">' + html + '</div>'; el.hidden = false; haptic('success'); }
function duelPopups() {
  if (!DU.d || run || $('#onb') || TOUR.i >= 0 || $('#sheet:not([hidden])')) return;
  const L = DU.d.list, shown = duDone();
  const fin = L.find((x) => x.status === 'done' && shown.indexOf(x.id) < 0 && DU.d.now - x.t1 < 864e5);
  if (fin) { shown.push(fin.id); localStorage.setItem(KEY + '.du', JSON.stringify(shown.slice(-40)));
    return duelPop('<span class="eyebrow">Дуэль окончена · ' + esc(duName(fin)) + '</span><h3 class="' + (fin.win > 0 ? 'w' : '') + '">' + (fin.win > 0 ? 'Победа!' : fin.win < 0 ? 'Поражение' : 'Ничья') + '</h3><div class="du-score"><span class="' + (fin.my >= fin.his ? 'lead' : '') + '"><small>Ты</small>' + fin.my + '</span><i>:</i><span class="' + (fin.his > fin.my ? 'lead' : '') + '"><small>' + esc(fin.opp.name.slice(0, 12)) + '</small>' + fin.his + '</span></div>' + (fin.win > 0 && fin.his > 0 ? '<p>Бонус победителю: +' + DU.d.kinds[fin.kind].prize + ' XP</p>' : '') + '<button class="btn fire block" data-a="how-close">Понятно</button>'); }
  const inc = L.find((x) => x.status === 'pending' && !x.mine && !DU.seen['p' + x.id]);
  if (inc) { DU.seen['p' + inc.id] = 1;
    return duelPop('<span class="eyebrow">Вызов на дуэль</span><h3>⚔ ' + esc(inc.opp.name) + '</h3><p>вызывает тебя: <b>' + esc(duName(inc)) + '</b></p><p class="small muted">' + DU_HINT[inc.kind] + '</p><button class="btn fire block" data-a="du-act" data-do="accept" data-id="' + inc.id + '">' + (inc.kind === 'round' ? 'Принять и начать' : 'Принять вызов') + '</button><button class="btn block" data-a="du-act" data-do="decline" data-id="' + inc.id + '">Отказаться</button><button class="link" data-a="how-close">Решу позже</button>'); }
  const go = L.find((x) => x.status === 'active' && x.kind === 'round' && !x.myDone && ((x.mine && !DU.seen['a' + x.id]) || (x.oppWaiting && !DU.seen['w' + x.id])));
  if (go) { DU.seen['a' + go.id] = 1; if (go.oppWaiting) DU.seen['w' + go.id] = 1;
    return duelPop('<span class="eyebrow">Дуэль · ' + esc(duName(go)) + '</span><h3>⚔ ' + esc(go.opp.name) + '</h3><p>' + (go.oppWaiting ? 'уже в дуэли и ждёт тебя.' : 'Вызов принят. Начинаем?') + '</p><button class="btn fire block" data-a="du-go" data-id="' + go.id + '">Войти в дуэль</button><button class="link" data-a="how-close">Позже</button>'); }
}
setInterval(() => { if (!document.hidden && online && S.profile && !run) loadDuels(true); }, 7000);
// Дуэль вживую внутри тренировки
// Сопернику можно показывать схему своих движений (не видео): 15 точек тела, по согласию
const LP = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28], LPB = [[1, 2], [3, 4], [3, 5], [5, 7], [4, 6], [6, 8], [3, 9], [4, 10], [9, 10], [9, 11], [11, 13], [10, 12], [12, 14]];
function livePack() { const lm = run.live.lm; if (!lm || !vid.videoHeight) return null; const o = []; LP.forEach((i) => { const p = lm[i]; o.push(Math.round(p.x * 1000), Math.round(p.y * 1000), (p.visibility || 0) >= .4 ? 1 : 0); }); o.push(Math.round(vid.videoWidth / vid.videoHeight * 100)); return o; }
function liveOppDraw() {
  const L = run.live, cv = $('#liveOpp'); if (!L || !L.hp || !cv || cv.offsetWidth === 0) return;
  const W = cv.offsetWidth * 2, H = cv.offsetHeight * 2; if (cv.width !== W) { cv.width = W; cv.height = H; }
  if (!L.cur || L.cur.length !== L.hp.length) L.cur = L.hp.slice(); else for (let i = 0; i < L.hp.length; i++) L.cur[i] = i % 3 === 2 ? L.hp[i] : L.cur[i] + (L.hp[i] - L.cur[i]) * .25; // плавно догоняем последнюю позу
  const g = cv.getContext('2d'), c = L.cur, asp = (c[45] || 133) / 100, sc = Math.min(W / asp, H) * .96, ox = (W - sc * asp) / 2, oy = (H - sc) / 2;
  const P = (i) => [ox + c[i * 3] / 1000 * sc * asp, oy + c[i * 3 + 1] / 1000 * sc], V = (i) => c[i * 3 + 2] > 0, u = Math.max(3, H / 110);
  g.clearRect(0, 0, W, H);
  [['rgba(108,58,255,.6)', u * 4.5], ['rgba(40,60,255,.8)', u * 2.6], ['rgba(214,242,26,.95)', u * .9]].forEach(([col, w]) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; LPB.forEach(([a, b]) => { if (!V(a) || !V(b)) return; const p = P(a), q = P(b); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }); });
  if (V(0)) { const n = P(0), r = V(1) && V(2) ? Math.max(u * 3, Math.hypot(P(1)[0] - P(2)[0], P(1)[1] - P(2)[1]) * .75) : u * 5; g.strokeStyle = 'rgba(214,242,26,.95)'; g.lineWidth = u * .9; g.beginPath(); g.arc(n[0], n[1], r, 0, 6.3); g.stroke(); if (V(3) && V(4)) { const m = [(P(3)[0] + P(4)[0]) / 2, (P(3)[1] + P(4)[1]) / 2]; g.beginPath(); g.moveTo(m[0], m[1]); g.lineTo(n[0], n[1] + r); g.stroke(); } }
  g.fillStyle = '#fff'; for (let i = 3; i < 15; i++) if (V(i)) { const p = P(i); g.fillRect(p[0] - u, p[1] - u, u * 2, u * 2); }
}
const liveCount = () => { const c = run.c, ex = EX[cur().ex]; return !run.auto ? 0 : ex.hold ? Math.floor(c.held) : Math.max(0, c.n - (c.man || 0)); };
function liveLobby(tip) {
  const me = run, L = run.live; clearInterval(run.cd); let key = '';
  const bar = $('#liveBar');
  const ui = () => {
    if (run !== me) { clearInterval(L.ui); clearTimeout(L.poll); bar.hidden = true; camEl.classList.remove('split'); $('#liveSplit').hidden = true; return; }
    const now = Date.now();
    if (!run.counting && !L.sent) {
      const left = L.go ? Math.ceil((L.go - now) / 1000) : 0, k = (L.go ? 'c' + left : 'w' + (L.oppReady ? 1 : 0)) + (S.set.dshare ? 's' : '') + (L.hp ? 'h' : '');
      if (L.go && now >= L.go) { go(); bar.hidden = false; }
      else if (k !== key) { key = k; if (L.go) beep(440, .06);
        showPanel('<span class="eyebrow">Дуэль онлайн · ' + esc(EX[cur().ex].name) + ' · ' + L.win + ' с</span>' + (L.go ? '<div class="lv-cd">' + Math.max(1, left) + '</div><p>Оба готовы. Приготовься!</p>' : '<h3 class="lv-h">Ты готов</h3><div class="lv-st"><span class="on">Ты ✓</span><span class="' + (L.oppReady ? 'on' : '') + '">' + esc(L.name.slice(0, 14)) + (L.oppReady ? ' ✓' : ' …') + '</span></div><p>' + (L.oppReady ? 'Соперник на месте, стартуем…' : 'Ждём, пока соперник зайдёт в дуэль и встанет перед камерой.') + '</p><p class="small">' + tip + '</p>' + (run.auto ? '' : '<p class="small err">Камера не считает — в дуэль пойдёт ноль.</p>')) + '<button class="btn lv-share' + (S.set.dshare ? ' on' : '') + '" data-a="lv-share">' + (S.set.dshare ? '✓ Соперник видит мои движения' : 'Показать сопернику мои движения') + '</button><p class="small muted">Передаётся только схема тела из линий — не видео и не лицо.' + (L.hp ? ' Соперник свои движения показывает.' : '') + '</p>'); }
    }
    camEl.classList.toggle('split', !!L.hp && !L.sent); $('#liveSplit').hidden = !(L.hp && !L.sent); if (L.hp) { $('#liveOppName').textContent = L.name; $('#liveOppN').textContent = run.counting ? L.his : ''; }
    if (run.counting) { const left = Math.max(0, Math.ceil((L.end - now) / 1000)), my = liveCount();
      bar.innerHTML = '<span class="' + (my >= L.his ? 'lead' : '') + '"><small>Ты</small>' + my + '</span><i>' + left + ' с</i><span class="' + (L.his > my ? 'lead' : '') + '"><small>' + esc(L.name.slice(0, 10)) + '</small>' + L.his + '</span>';
      if (now >= L.end) { say('Стоп'); finishSet(); } }
  };
  const poll = () => { if (run !== me || L.sent) return;
    L.poll = setTimeout(poll, S.set.dshare || L.hp ? 280 : 1000); if (L.busy) return; L.busy = 1;
    api('/api/duel/live', { method: 'POST', body: { id: L.id, ready: 1, n: run.counting ? liveCount() : 0, pose: S.set.dshare ? livePack() || undefined : undefined } }).then((r) => { L.hp = r.hp || null; const off = r.now - Date.now(); L.win = r.win; L.oppReady = r.oppReady; L.his = r.his; if (r.go && !L.go) { L.go = r.go - off; L.end = r.end - off; }
      if (r.st === 'done' || r.st === 'gone') { if (run === me && !run.counting) { toast('Дуэль уже завершена'); finishRun(false); } } }).catch(() => {}).then(() => { L.busy = 0; }); };
  L.ui = setInterval(ui, 200); poll(); ui();
}
function liveDone(cam) { const L = run.live; if (L.sent) return; L.sent = 1; clearTimeout(L.poll); $('#liveBar').hidden = true; camEl.classList.remove('split'); $('#liveSplit').hidden = true;
  const send = (k) => api('/api/duel/live', { method: 'POST', body: { id: L.id, n: cam, done: 1 } }).then(() => setTimeout(() => loadDuels(true), 800)).catch(() => { if (k < 3) setTimeout(() => send(k + 1), 1500); }); send(0); }
// Платный сет «Утренняя зарядка»: пять минут на всё тело, первый запуск бесплатно
const MORN = [['headturn', [8, 10, 12]], ['armswing', [10, 12, 15]], ['squat', [10, 12, 15]], ['pushup', [5, 8, 12]], ['lunge', [8, 10, 12]], ['bridge', [10, 12, 15]], ['birddog', [8, 10, 12]], ['plank', [20, 30, 40]]];
const mornOwned = () => realOwner() ? !asUser : !!(ME && ME.morning);
const mornTry = () => !S.set.mtry;
let mornBusy = false, mornErr = '';
function mornCard() {
  if (!S.profile) return '';
  const own = mornOwned(), price = (ME && ME.mornPrice) || 99, lv = S.profile.level;
  const list = MORN.map((m) => '<li><span>' + esc(EX[m[0]].name) + '</span><b>' + m[1][lv] + (EX[m[0]].hold ? ' с' : '') + '</b></li>').join('');
  const btn = own ? '<button class="btn fire block" data-a="morn-go">Начать зарядку</button>' :
    mornTry() ? '<button class="btn fire block" data-a="morn-go">Попробовать бесплатно</button><p class="small muted mrn-note">Первый раз бесплатно, дальше ' + price + ' ⭐ один раз и навсегда.</p>' :
    online && ME && !ME.solo ? '<button class="btn fire block" data-a="morn-buy"' + (mornBusy ? ' disabled' : '') + '>Открыть навсегда · ' + price + ' ⭐</button><p class="small muted mrn-note">Оплата звёздами Telegram, один раз.</p>' : '<p class="small muted mrn-note">Покупка доступна внутри Telegram.</p>';
  return '<div class="card mrn" id="morn"><div class="mrn-head"><span class="mrn-sun" aria-hidden="true"></span><div><span class="eyebrow">Сет · 5 минут · всё тело</span><h3>Утренняя зарядка</h3></div>' + (own ? '<span class="mrn-tag">Открыто</span>' : '') + '</div><p class="mrn-desc">Восемь упражнений без снаряжения и почти без пауз: шея, плечи, ноги, грудь, спина и пресс. Камера считает повторения сама.</p><ul class="mrn-list">' + list + '</ul>' + btn + (mornErr ? '<p class="err">' + esc(mornErr) + '</p>' : '') + '</div>';
}
// Бесплатный сет с гирей: шесть упражнений на всё тело, около десяти минут
const KBSET = [['goblet', [8, 10, 12]], ['deadlift', [8, 10, 12]], ['swing', [10, 15, 20]], ['row', [8, 10, 12]], ['press', [5, 6, 8]], ['plank', [20, 30, 40]]];
const KBW = [8, 12, 16, 20, 24, 32];
const kbItems = () => { const lv = S.profile.level, back = (S.profile.limits || {}).back; return KBSET.filter((m) => !(back && (m[0] === 'swing' || m[0] === 'deadlift'))).map((m) => ({ ex: m[0], sets: 1, n: m[1][lv] })); };
function kbCard() {
  if (!S.profile) return '';
  const kb = S.profile.kb || 0, it = kbItems();
  const list = it.map((m) => '<li><span>' + esc(EX[m.ex].name) + '</span><b>' + m.n + (EX[m.ex].hold ? ' с' : '') + '</b></li>').join('');
  const w = '<div class="kbs-w"><span class="small muted">Вес гири, кг</span><div class="du-chips">' + KBW.map((x) => '<button class="' + (kb === x ? 'on' : '') + '" data-a="kb-w" data-w="' + x + '">' + x + '</button>').join('') + '</div></div>';
  return '<div class="card mrn kbs" id="kbset"><div class="mrn-head"><span class="kbs-ic" aria-hidden="true"></span><div><span class="eyebrow">Сет · 10 минут · 2 круга</span><h3>Тренировка с гирей</h3></div></div><p class="mrn-desc">Одна гиря и ' + (it.length === 6 ? 'шесть упражнений' : 'четыре упражнения') + ' в два круга: ноги, спина, плечи и пресс. Камера считает повторения сама. Бесплатно.' + (it.length < 6 ? ' Махи и становую убрал — в профиле отмечена спина.' : '') + '</p><ul class="mrn-list">' + list + '</ul>' + w + '<button class="btn fire block" data-a="kb-go"' + (kb ? '' : ' disabled') + '>' + (kb ? 'Начать · гиря ' + kb + ' кг' : 'Выбери вес гири') + '</button></div>';
}
function kbGo() { if (!S.profile.kb) return; const it = kbItems(); startRun(it.concat(it.map((x) => Object.assign({}, x))), 'Тренировка с гирей', false); run.rest = 25; }
function mornGo() {
  if (!mornOwned()) { if (!mornTry()) return mornBuy(); S.set.mtry = 1; save(); }
  const lv = S.profile.level; startRun(MORN.map((m) => ({ ex: m[0], sets: 1, n: m[1][lv] })), 'Утренняя зарядка', false); run.rest = 12;
}
async function mornBuy() {
  if (mornBusy) return; mornBusy = true; mornErr = ''; render(); track('share', 'morning');
  const fin = (err) => { mornBusy = false; mornErr = err || ''; if (!run) render(); };
  try {
    const r = await api('/api/morning/invoice', { method: 'POST', body: {} });
    if (r.me) { setMe(r.me); toast('Утренняя зарядка открыта', 'Навсегда'); return fin(); }
    if (!r.link || !tg || !tg.openInvoice) return fin('Оплата работает только внутри Telegram.');
    tg.openInvoice(r.link, (st) => { if (st !== 'paid') return fin(st === 'failed' ? 'Оплата не прошла.' : '');
      let tries = 0; const tick = () => api('/api/me').then((x) => { if (x.me && x.me.morning) { setMe(x.me); toast('Утренняя зарядка открыта', 'Навсегда'); fin(); } else if (++tries < 8) setTimeout(tick, 1500); else fin('Оплата прошла, но сет ещё не открылся. Открой приложение заново через минуту.'); }).catch(() => { if (++tries < 8) setTimeout(tick, 1500); else fin(); });
      tick(); });
  } catch (e) { fin('Не удалось открыть оплату. Попробуй ещё раз.'); }
}
// Магазин заморозок: оплата звёздами Telegram
const SHOP = { d: null, busy: false, err: '' };
function shopShow() {
  let el = $('#sheet'); if (!el) { el = document.createElement('div'); el.id = 'sheet'; document.body.appendChild(el); }
  const d = SHOP.d, full = d && frz() >= d.max;
  el.innerHTML = '<div class="sheet-card frz-card" role="dialog" aria-label="Заморозка серии"><span class="eyebrow">Заморозка серии</span><h3>❄ В запасе: ' + frz() + '</h3><p>Пропустил один день — заморозка сама сохранит серию, когда вернёшься на следующий. Одна штука спасает один день; два дня подряд не спасёт.</p>' +
    (!d ? '<p class="small muted">Загружаю цены…</p>' : full ? '<p class="small muted">Запас полный: больше ' + d.max + ' штук хранить нельзя.</p>' : !d.pay ? '<p class="small muted">Оплата сейчас недоступна.</p>' :
      '<div class="frz-packs"><button class="frz-pack" data-a="frz-buy" data-n="1"' + (SHOP.busy ? ' disabled' : '') + '><b>1 штука</b><span>' + d.prices[1] + ' ⭐</span></button><button class="frz-pack best" data-a="frz-buy" data-n="3"' + (SHOP.busy ? ' disabled' : '') + '><b>3 штуки</b><span>' + d.prices[3] + ' ⭐</span><em>выгоднее</em></button></div><p class="small muted">Оплата звёздами Telegram. Вопросы по оплате — команда /paysupport в чате с ботом.</p>') +
    (SHOP.err ? '<p class="err">' + esc(SHOP.err) + '</p>' : '') + '<button class="btn block" data-a="how-close">Закрыть</button></div>';
  el.hidden = false;
}
function shopOpen() { SHOP.err = ''; shopShow(); api('/api/freeze').then((r) => { SHOP.d = r; if ($('.frz-card')) shopShow(); }).catch(() => { SHOP.err = 'Нет связи с сервером.'; if ($('.frz-card')) shopShow(); }); }
function shopDone(had) { // ждём, пока сервер увидит оплату
  let tries = 0; const tick = () => api('/api/me').then((r) => { if (r.me && (r.me.freezes || 0) > had) { setMe(r.me); SHOP.busy = false; toast('Заморозки добавлены', 'В запасе: ' + r.me.freezes); if ($('.frz-card')) shopShow(); if (!run) render(); } else if (++tries < 8) setTimeout(tick, 1500); else { SHOP.busy = false; SHOP.err = 'Оплата прошла, но заморозки ещё не пришли. Открой приложение заново через минуту.'; if ($('.frz-card')) shopShow(); } }).catch(() => { if (++tries < 8) setTimeout(tick, 1500); else { SHOP.busy = false; if ($('.frz-card')) shopShow(); } });
  tick();
}
async function shopBuy(n) {
  if (SHOP.busy) return; SHOP.busy = true; SHOP.err = ''; shopShow(); const had = frz(); track('share', 'frz' + n);
  try {
    const r = await api('/api/freeze/invoice', { method: 'POST', body: { n } });
    if (r.me) { setMe(r.me); SHOP.busy = false; toast('Заморозки добавлены', 'В запасе: ' + r.me.freezes); shopShow(); if (!run) render(); return; }
    if (!r.link || !tg || !tg.openInvoice) { SHOP.busy = false; SHOP.err = 'Оплата работает только внутри Telegram.'; shopShow(); return; }
    tg.openInvoice(r.link, (st) => { if (st === 'paid') shopDone(had); else { SHOP.busy = false; SHOP.err = st === 'failed' ? 'Оплата не прошла.' : ''; shopShow(); } });
  } catch (e) { SHOP.busy = false; SHOP.err = e.status === 400 ? 'Запас уже полный.' : 'Не удалось открыть оплату. Попробуй ещё раз.'; shopShow(); }
}
// Фоновая музыка владельца: свои файлы загружаются на сервер и играют по кругу
const musOn = () => S.set.music !== false; // включена, пока человек сам не выключит
const MUS = { tracks: null, loading: false, i: 0, audio: null, url: null, busy: '', err: '' };
function musLoad() { if (MUS.loading || !online || (ME && ME.solo)) return; MUS.loading = true; api('/api/music').then((r) => { MUS.tracks = r.tracks || []; }).catch(() => { MUS.tracks = []; }).then(() => { MUS.loading = false; render(); if (musOn()) musArm(); }); }
async function musPlay(step) {
  if (!musOn() || !MUS.tracks || !MUS.tracks.length) return;
  if (!MUS.audio) { MUS.audio = new Audio(); MUS.audio.volume = .5; MUS.audio.addEventListener('ended', () => musPlay(1)); }
  MUS.i = (MUS.i + (step || 0) + MUS.tracks.length) % MUS.tracks.length;
  try { const r = await fetch('/api/music/' + encodeURIComponent(MUS.tracks[MUS.i]), { headers: authHead() }); if (!r.ok) throw new Error('http'); const b = await r.blob(); if (MUS.url) URL.revokeObjectURL(MUS.url); MUS.url = URL.createObjectURL(b); MUS.audio.src = MUS.url; if (musOn()) await MUS.audio.play(); MUS.err = ''; } catch (e) { MUS.err = 'Не удалось включить музыку. Нажми переключатель ещё раз.'; }
  render();
}
function musStop() { if (MUS.audio) MUS.audio.pause(); }
// браузер разрешает звук только после касания экрана
function musArm() { if (MUS.armed) return; MUS.armed = true; const go = () => { document.removeEventListener('pointerdown', go); MUS.armed = false; if (musOn() && (!MUS.audio || MUS.audio.paused)) musPlay(0); }; document.addEventListener('pointerdown', go); }
async function musUpload(files) {
  for (const f of files) { MUS.busy = 'Загружаю: ' + f.name; render(); try { const r = await fetch('/api/music?name=' + encodeURIComponent(f.name), { method: 'POST', headers: authHead(), body: f }); if (!r.ok) throw new Error(r.status === 413 ? 'Файл больше 25 МБ' : 'Подходят только файлы mp3 и m4a, не больше 20 штук'); MUS.tracks = (await r.json()).tracks; MUS.err = ''; } catch (e) { MUS.err = f.name + ': ' + (e.message === 'Failed to fetch' ? 'нет связи' : e.message); } }
  MUS.busy = ''; render(); if (musOn() && (!MUS.audio || MUS.audio.paused)) musPlay(0);
}
function musicRows() {
  if (!online || (ME && ME.solo)) return '';
  if (MUS.tracks === null) { musLoad(); return ''; }
  const own = isOwner(), cur = MUS.audio && !MUS.audio.paused ? MUS.tracks[MUS.i] : '', nm = (t) => esc(t.replace(/\.(mp3|m4a)$/i, ''));
  if (!own && !MUS.tracks.length) return '';
  const sw = '<div class="toggle"><span>Музыка на фоне' + (own ? ' (играет у всех)' : '') + '</span><button class="sw" data-a="tg-music" aria-pressed="' + musOn() + '" aria-label="Музыка"></button></div>';
  if (!own) return sw + (cur ? '<div class="mus"><div class="mus-t on"><span>▶ ' + nm(cur) + '</span><button class="link" data-a="mus-next">Следующий</button></div></div>' : '');
  return sw + '<div class="mus">' + (MUS.tracks.length ? MUS.tracks.map((t, i) => '<div class="mus-t' + (t === cur ? ' on' : '') + '"><span>' + (t === cur ? '▶ ' : '') + nm(t) + '</span><button class="link" data-a="mus-del" data-i="' + i + '" aria-label="Удалить трек">убрать</button></div>').join('') : '<p class="small muted" style="margin:0">Треков пока нет. Добавь свои файлы mp3 или m4a.</p>') +
    '<div class="row" style="gap:12px;margin-top:8px"><label class="link" for="mus-file">Добавить треки</label>' + (cur ? '<button class="link" data-a="mus-next">Следующий</button>' : '') + '<input id="mus-file" type="file" accept=".mp3,.m4a,audio/mpeg,audio/mp4" multiple hidden></div>' +
    (MUS.busy ? '<p class="small muted" style="margin:6px 0 0">' + esc(MUS.busy) + '</p>' : '') + (MUS.err ? '<p class="err" style="margin:6px 0 0">' + esc(MUS.err) + '</p>' : '') + '</div>';
}
function bodyFx() {
  // тело из сетки: чем прокачаннее зона, тем плотнее и ярче её линии
  const lv = (g) => { if (!g) return .25; const li = lvlInfo(S.groups[g] || 0, 20); return Math.min(1, ((li.L - 1) + li.pct / 100) / 8); };
  const show = (g) => !g || heroTab === 'all' || GROUPS[g][1] === heroTab, f1 = (n) => n.toFixed(1);
  let ticks = ''; for (let y = 20; y < 330; y += 44) ticks += '<path d="M190 ' + y + 'h8"/>';
  let data = ''; const r = Object.keys(GROUPS).map((g) => Math.round(S.groups[g] || 0)); for (let n = 0; n < 9; n++) data += '<text x="198" y="' + (70 + n * 7) + '" text-anchor="end">' + String((r[n % 5] * (n + 3) + 7919 * (n + 1)) % 100000000).padStart(8, '0').replace(/0/g, n % 2 ? ' ' : '0') + '</text>';
  // окна-увеличители: самая сильная и самая отстающая зона
  const ZY = { push: [112, 80], pull: [140, 112], core: [100, 127], stab: [112, 165], legs: [116, 236] }, gs = Object.keys(GROUPS).filter((g) => show(g)).sort((a, b) => (S.groups[b] || 0) - (S.groups[a] || 0));
  const cam = (g, n, strong, y) => { const z = ZY[g], li = lvlInfo(S.groups[g] || 0, 20), x = 108, w = 90, h = 44; let art = '';
    if (strong) for (let i = 1; i < 9; i++) art += '<ellipse cx="' + (x + 58) + '" cy="' + (y + 27) + '" rx="' + i * 5 + '" ry="' + f1(i * 3.6) + '"/>'; else for (let i = 0; i < 5; i++) art += '<path d="M' + x + ' ' + (y + 14 + i * 9) + 'q' + (30 + i * 6) + ' ' + (-18 + i * 3) + ' ' + w + ' ' + (4 - i * 5) + '"/>';
    return '<g class="bfx-cam"><path d="M' + z[0] + ' ' + z[1] + 'L' + (x + 4) + ' ' + (y + h / 2) + '" stroke="#F2F2F6" stroke-width=".5" stroke-dasharray="1.5 1.5"/><rect x="' + (z[0] - 2) + '" y="' + (z[1] - 2) + '" width="4" height="4" fill="none" stroke="#F2F2F6" stroke-width=".6"/>' +
      '<clipPath id="bc' + n + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/></clipPath><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + (strong ? '#3A3B42' : '#5A5B66') + '" stroke="#C9CAD4" stroke-width=".6"/><g clip-path="url(#bc' + n + ')" fill="none" stroke="#E9E9F0" stroke-width=".6" opacity="' + (strong ? .75 : .5) + '">' + art + '</g>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="6" fill="#C9CAD4"/><text x="' + (x + 2) + '" y="' + (y + 4.6) + '" class="bfx-ch">● КАМ 0' + n + ' · ' + (strong ? 'ЛИДЕР' : 'ОТСТАЁТ') + '</text><text x="' + (x + 3) + '" y="' + (y + h - 9) + '" class="bfx-ct">[УВЕЛ. 10X]</text><text x="' + (x + 3) + '" y="' + (y + h - 3) + '" class="bfx-ct">' + GROUPS[g][0].toUpperCase() + ' · УР. ' + li.L + '</text></g>'; };
  let cams = ''; if (gs.length > 1 && (S.groups[gs[0]] || 0) > 0) { const a = gs[0], b = gs[gs.length - 1]; let ya = clamp(ZY[a][1] - 30, 150, 270), yb = clamp(ZY[b][1] - 30, 150, 270); if (Math.abs(ya - yb) < 50) { if (ya <= yb) yb = ya + 52; else ya = yb + 52; } cams = cam(a, 5, true, ya) + cam(b, 4, false, yb); }
  const male = (S.set.body || (S.profile && S.profile.sex) || 'm') !== 'f', bkey = (male ? 'm|' : 'f|') + Object.keys(GROUPS).map((g) => g + ':' + lv(g).toFixed(2) + ':' + (show(g) ? 1 : 0)).join(',');
  return '<canvas class="bodyfx bodycv" data-body="' + bkey + '" aria-hidden="true"></canvas><svg class="bodyfx" viewBox="0 0 200 330" aria-hidden="true">' +
    '<g stroke="#8A8E9A" stroke-width=".6" opacity=".7">' + ticks + '<path d="M150 14v14"/></g>' +
    '<g class="bfx-t"><text x="198" y="142" text-anchor="end">ТИП-К ' + String(lvlOf(S.xp)).padStart(2, '0') + '</text><text x="198" y="149" text-anchor="end">ЯДРО: ' + Math.round(S.xp) + '</text>' + data + '</g>' +
    '<g fill="#F2F2F6" opacity=".85"><rect x="186" y="34" width="4" height="4"/><rect x="183" y="39" width="10" height="3"/><rect x="183" y="43" width="2" height="8"/><rect x="191" y="43" width="2" height="8"/><rect x="186" y="43" width="4" height="7"/><rect x="186" y="51" width="1.5" height="7"/><rect x="188.5" y="51" width="1.5" height="7"/></g>' + cams + '</svg>';
}
// Банк данных: блок на упражнение, точки заполняются по мере накопленных повторений
function dataBank() {
  const TH = [50, 100, 250, 500, 1000, 2500, 5000, 10000], p = S.profile || {};
  const blocks = Object.keys(EX).filter((id) => !EX[id].kb || p.kb > 0).map((id, i) => {
    const tot = Math.floor(S.totals[id] || 0), lv = TH.findIndex((t) => tot < t), L = lv < 0 ? TH.length : lv, next = TH[Math.min(L, TH.length - 1)], cols = 12, rows = 3 + Math.min(4, L), n = cols * rows, on = Math.min(n, Math.round(tot / next * n)), w = cols * 6 + 6, h = rows * 6 + 6;
    let dots = ''; for (let k = 0; k < n; k++) { const cx = 6 + (k % cols) * 6, cy = 6 + Math.floor(k / cols) * 6; dots += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (k < on ? 1.5 : 1.1) + '" fill="' + (k < on ? '#F2F2EE' : '#2A34FF') + '"/>'; }
    const tdy = Math.floor(today().reps[id] || 0);
    return '<button class="db" data-a="how" data-ex="' + id + '" aria-label="' + esc(EX[id].name) + ': ' + tot + '"><span class="db-m"><svg viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><rect x="1.5" y="1.5" width="' + (w - 3) + '" height="' + (h - 3) + '" fill="none" stroke="#F2F2EE" stroke-width="1.6" stroke-dasharray="0.1 3" stroke-linecap="round"/>' + dots + '</svg><span class="db-bar"><b>' + id[0].toUpperCase() + L + '</b>' + (tdy ? '<i></i>' : '') + '</span></span><span class="db-n">' + esc(EX[id].name) + '</span><span class="db-v">' + fmtN(tot) + (EX[id].hold ? ' с' : '') + ' / ' + fmtN(next) + '</span></button>'; }).join('');
  return '<div class="dbank"><span class="eyebrow">Банк данных</span><div class="db-grid">' + blocks + '</div></div>';
}
function viewHero() {
  const d = Object.keys(S.days).length, L = lvlOf(S.xp), li = lvlInfo(S.xp), p = S.profile || {};
  const stat = (name, val, pct, inner) => '<div class="st' + (inner ? ' in' : '') + '"><span>' + name + '</span><b>' + val + '</b><i><u style="width:' + clamp(pct, 3, 100) + '%"></u></i></div>';
  const grp = Object.keys(GROUPS).filter((g) => heroTab === 'all' || GROUPS[g][1] === heroTab).map((g) => { const gi = lvlInfo(S.groups[g] || 0, 20); return stat(GROUPS[g][0], gi.L, (gi.L - 1) * 8 + gi.pct * .08, GROUPS[g][1] === 'in'); }).join('');
  const misc = heroTab !== 'all' ? '' : stat('Серия, дней', S.streak.n, S.streak.n / 30 * 100) + stat('Лучшая серия', S.streak.best, S.streak.best / 30 * 100) + stat('Тренировок', S.sessions, S.sessions / 50 * 100) + stat('Активных дней', d, d / 60 * 100) + stat('Железо, кг', fmtN(S.kg), S.kg / 10000 * 100) + stat('Достижения', Object.keys(S.ach).length, Object.keys(S.ach).length / ACH.length * 100);
  const tabs = [['all', 'star', 'Все'], ['out', 'bell', 'Внешние'], ['in', 'core', 'Внутренние']].map((t) => '<button class="chtab' + (heroTab === t[0] ? ' on' : '') + '" data-a="hero-tab" data-t="' + t[0] + '" aria-label="' + t[2] + '" aria-pressed="' + (heroTab === t[0]) + '">' + ic(t[1], 26) + '</button>').join('');
  const best = Math.min.apply(null, Object.keys(S.league || {}).map((k) => S.league[k]).concat([99]));
  const slot = (label, val, icon) => '<div class="slot' + (val ? '' : ' empty') + '">' + (val ? ic(icon, 26) + '<b>' + val + '</b>' : '') + '<span>' + label + '</span></div>';
  return '<div class="char"><h2 class="ch-name">' + esc(rankOf(L)) + '</h2><div class="chtabs">' + tabs + '</div>' +
    '<div class="ch-sex" role="group" aria-label="Фигура">' + [['m', 'Муж.'], ['f', 'Жен.']].map((x) => '<button data-a="body-sex" data-v="' + x[0] + '" aria-pressed="' + (((S.set.body || p.sex || 'm') === 'f' ? 'f' : 'm') === x[0]) + '">' + x[1] + '</button>').join('') + '</div><div class="ch-body">' + bodyFx() + '<div class="ch-stats">' + grp + misc + '</div></div>' +
    '<div class="ch-bars"><div class="ch-xp"><i style="width:' + clamp(li.pct, 2, 100) + '%"></i></div><div class="ch-line"></div><div class="row between small"><span>Уровень ' + L + ' · ' + fmtN(S.xp) + ' XP</span><span>до следующего: ' + fmtN(li.left) + '</span></div></div>' +
    '<div class="ch-h">Снаряжение</div><div class="slots">' + slot('Гиря', p.kb ? p.kb + ' кг' : '', 'bell') + slot('Серия', S.streak.n ? S.streak.n + ' дн.' : '', 'flame') + slot('Друзья', ME && ME.invited ? String(ME.invited) : '', 'team') + slot('Лига', best < 99 ? best + ' место' : '', 'crown') + '</div></div>' +
    tracks() +
    dataBank() +
    partsTray() +
    codex() +
    '<button class="btn block" data-a="share-hero">Поделиться прогрессом</button>' + inviteCard() +
    '<div class="card"><span class="eyebrow">Настройки</span><div class="toggle"><span>Вид камеры на тренировке</span><button class="link" data-a="tg-fx">' + { fx: 'Синий фильтр', raw: 'Обычная камера', off: 'Без картинки' }[camMode()] + '</button></div><div class="toggle"><span>Скин на тренировке</span><button class="link" data-a="tg-skin">' + ({ m: 'Мужчина', f: 'Женщина' }[skinOf()] || 'Нет') + '</button></div><div class="toggle"><span>Голос считает повторения</span><button class="sw" data-a="tg-voice" aria-pressed="' + !!S.set.voice + '" aria-label="Голос"></button></div><div class="toggle"><span>Звук на каждый повтор</span><button class="sw" data-a="tg-sound" aria-pressed="' + !!S.set.sound + '" aria-label="Звук"></button></div>' + musicRows() + '' + (realOwner() ? '<div class="toggle"><span>Смотреть приложение как</span><div class="ch-sex vw" role="group" aria-label="Режим просмотра"><button data-a="view-as" data-v="0" aria-pressed="' + !asUser + '">Владелец</button><button data-a="view-as" data-v="1" aria-pressed="' + asUser + '">Участник</button></div></div>' : '') + '<div class="toggle"><span>Обучение</span><button class="link" data-a="tour-start">Пройти заново</button></div><div class="toggle"><span>Мои данные и план</span><button class="link" data-a="edit">Изменить</button></div><div class="toggle"><span>Версия</span><span class="muted small">' + esc(BUILD || 'нет данных') + '</span></div><div class="toggle"><span>Сбросить весь прогресс</span><button class="link" data-a="reset" style="color:var(--bad)">Сбросить</button></div></div>';
}

/* ---------- Анкета ---------- */
let F = null;
function viewOnboard() {
  const p = S.profile || {};
  F = F || { name: p.name || (TGU && TGU.first_name) || '', sex: p.sex || 'm', age: p.age || '', h: p.h || '', w: p.w || '', city: p.city || '', lat: p.lat == null ? '' : p.lat, level: p.level == null ? 0 : p.level, kb: p.kb == null ? 16 : p.kb, days: p.days || 3, limits: Object.assign({}, p.limits) };
  const seg = (k, opts) => '<div class="seg" data-seg="' + k + '">' + opts.map((o) => '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (String(F[k]) === String(o[0])) + '">' + o[1] + '</button>').join('') + '</div>';
  const lim = (k, t) => '<button type="button" data-lim="' + k + '" aria-pressed="' + !!F.limits[k] + '">' + t + '</button>';
  return '<form class="onb" id="onb" style="display:flex;flex-direction:column;gap:16px" novalidate><div class="cine" aria-hidden="true"><div class="cine-top"><span>S984</span><span>G960</span></div><canvas data-sea="1"></canvas><div class="cine-bot"><span>I465</span><span>X603</span></div><p>Канал . . . подключён<br>Горн . . . ОК<br>Готовность . . . 100%</p></div><div><h1>Выкуй <em>себя</em></h1><p class="muted" style="margin:8px 0 0">' + (isOwner() ? 'Несколько вопросов, и я соберу тренировки, восстановление и добавки под твой возраст, тело и город.' : 'Пара вопросов, и я соберу тренировки под твой возраст и уровень. Дальше: очки, рейтинг и ударный режим.') + '</p></div>' +
    '<div class="field"><label for="f-name">Как тебя звать</label><input id="f-name" maxlength="24" value="' + esc(F.name) + '" autocomplete="off"></div>' +
    (isOwner() ? '<div class="field"><span class="lbl">Пол (для расчёта калорий)</span>' + seg('sex', [['m', 'Мужской'], ['f', 'Женский']]) + '</div>' : '') +
    (isOwner() ? '<div class="grid3"><div class="field"><label for="f-age">Возраст</label><input id="f-age" inputmode="numeric" placeholder="лет" value="' + esc(F.age) + '"></div><div class="field"><label for="f-h">Рост</label><input id="f-h" inputmode="numeric" placeholder="см" value="' + esc(F.h) + '"></div><div class="field"><label for="f-w">Вес</label><input id="f-w" inputmode="decimal" placeholder="кг" value="' + esc(F.w) + '"></div></div>' : '<div class="field"><label for="f-age">Возраст</label><input id="f-age" inputmode="numeric" placeholder="лет" value="' + esc(F.age) + '"></div>') +
    (isOwner() ? '<div class="field"><label for="f-city">Город</label><input id="f-city" maxlength="40" placeholder="например, Екатеринбург" value="' + esc(F.city) + '" autocomplete="off"><select id="f-lat" aria-label="Климатический пояс"><option value="">Пояс: определю по городу</option><option value="62">Север: Петербург и севернее</option><option value="55">Средняя полоса: Москва, Казань, Новосибирск</option><option value="45">Юг: Краснодар, Алматы, Тбилиси</option><option value="28">Субтропики и тропики</option><option value="-30">Южное полушарие</option></select><span class="small muted" id="f-cityhint"></span></div>' : '') +
    '<div class="field"><span class="lbl">Уровень</span>' + seg('level', [[0, 'Начинаю'], [1, 'Тренируюсь'], [2, 'Опытный']]) + '</div>' +
    '<div class="field"><span class="lbl">Гиря, кг</span>' + seg('kb', [[0, 'Нет'], [8, '8'], [12, '12'], [16, '16'], [20, '20'], [24, '24'], [32, '32']]) + '</div>' +
    '<div class="field"><span class="lbl">Тренировок в неделю</span>' + seg('days', [[3, '3'], [4, '4'], [5, '5']]) + '</div>' +
    '<div class="field"><span class="lbl">Что беречь (можно несколько)</span><div class="seg">' + lim('back', 'Поясницу') + lim('knees', 'Колени') + lim('shoulders', 'Плечи') + '</div></div>' +
    '<div class="err" id="f-err" role="alert"></div><button class="btn fire big block" type="submit">Выковать план</button>' + (S.profile ? '<button type="button" class="link" data-a="cancel-edit">Отмена</button>' : '') + '</form>';
}
function bindOnboard() {
  const form = $('#onb'), hint = $('#f-cityhint'), latSel = $('#f-lat'), own = isOwner();
  if (own && F.lat !== '' && cityLat(F.city) == null) latSel.value = [62, 55, 45, 28, -30].reduce((a, b) => (Math.abs(b - F.lat) < Math.abs(a - F.lat) ? b : a));
  const cityCheck = () => { if (!own) return; const v = $('#f-city').value.trim(), l = cityLat(v); hint.textContent = !v ? '' : l != null ? 'Нашёл: широта ' + Math.round(Math.abs(l)) + '°. Учту в плане по витамину D.' : 'Не знаю такой город. Выбери пояс в списке ниже поля.'; };
  cityCheck();
  form.addEventListener('input', (e) => { if (e.target.id === 'f-city') cityCheck(); });
  form.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const seg = b.closest('[data-seg]');
    if (seg) { F[seg.dataset.seg] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); }
    if (b.dataset.lim) { F.limits[b.dataset.lim] = !F.limits[b.dataset.lim]; b.setAttribute('aria-pressed', !!F.limits[b.dataset.lim]); }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); track('onb');
    const n = (id) => ($(id) ? parseFloat(String($(id).value).replace(',', '.')) : NaN);
    const old = S.profile || {}; // в виде юзера рост, вес и город не спрашиваются — сохраняем прежние
    const age = Math.round(n('#f-age')), h = own ? Math.round(n('#f-h')) : old.h || 0, w = own ? Math.round(n('#f-w') * 10) / 10 : old.w || 0, city = own ? $('#f-city').value.trim() : old.city || '';
    let lat = own ? cityLat(city) : old.lat == null ? null : old.lat; if (own && lat == null && latSel.value !== '') lat = +latSel.value;
    const err = !(age >= 12 && age <= 90) ? 'Укажи возраст от 12 до 90 лет.' : !own ? '' : !(h >= 120 && h <= 230) ? 'Укажи рост в сантиметрах, от 120 до 230.' : !(w >= 30 && w <= 250) ? 'Укажи вес в килограммах, от 30 до 250.' : lat == null ? 'Впиши город или выбери климатический пояс: от него зависит план по витамину D.' : '';
    if (err) { $('#f-err').textContent = err; return; }
    const __np = { name: $('#f-name').value.trim().slice(0, 24) || 'Герой', sex: F.sex, age, h, w, city, lat, level: F.level, kb: F.kb, days: F.days, limits: F.limits, start: (S.profile && S.profile.start) || Date.now() };
    const fresh = !S.profile;
    S.profile = __np; if (fresh && S.set.tour !== 1) S.set.tour = 0;
    F = null; save(); tab = 'today'; render(); window.scrollTo(0, 0); haptic('success'); if (S.set.tour === 0) tourStart();
  });
}

/* ================= Звук и голос ================= */
let actx = null;
function audioInit() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} }
function beep(freq = 660, dur = .08, vol = .15, when = 0) { if (!S.set.sound || !actx) return; try { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.value = freq; g.gain.setValueAtTime(vol, actx.currentTime + when); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + when + dur); o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + when); o.stop(actx.currentTime + when + dur + .02); } catch (e) {} }
function fanfare() { [523, 659, 784, 1047].forEach((f, i) => beep(f, .16, .18, i * .11)); }
function say(t) { if (!S.set.voice || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(t)); u.lang = 'ru-RU'; u.rate = 1.15; speechSynthesis.speak(u); } catch (e) {} }

/* ================= Счётчик повторений ================= */
const J = { shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27 };
function angle(a, b, c, W, H) {
  const ax = (a.x - b.x) * W, ay = (a.y - b.y) * H, cx = (c.x - b.x) * W, cy = (c.y - b.y) * H;
  const d = Math.hypot(ax, ay) * Math.hypot(cx, cy); if (!d) return 180;
  return Math.acos(clamp((ax * cx + ay * cy) / d, -1, 1)) * 180 / Math.PI;
}
// Комплекс суставов: кроме главного угла, за повтор должны отработать вспомогательные суставы и положения тела.
// reach — значение должно опуститься до порога, rise — подняться до порога, keep — не опускаться ниже, stay — не подниматься выше.
// Положения считаются в длинах корпуса (плечо — таз), чтобы не зависеть от расстояния до камеры.
const POS = (() => {
  const v = (p) => (p.visibility == null ? 1 : p.visibility), ok = (...a) => a.every((p) => v(p) >= .4);
  const tor = (lm, s, W, H) => Math.hypot((lm[11 + s].x - lm[23 + s].x) * W, (lm[11 + s].y - lm[23 + s].y) * H) || 1;
  const dy = (a, b) => (lm, s, W, H) => { const A = lm[a + s], B = lm[b + s], S = lm[11 + s], Hp = lm[23 + s]; return ok(A, B, S, Hp) ? (B.y - A.y) * H / tor(lm, s, W, H) : null; }; // насколько A выше B
  return {
    hipOverKnee: dy(23, 25), shoulderOverWrist: dy(11, 15), wristOverHip: dy(15, 23), wristUnderKnee: dy(25, 15),
    wristOverNose: (lm, s, W, H) => { const A = lm[15 + s], N = lm[0], S = lm[11 + s], Hp = lm[23 + s]; return ok(A, N, S, Hp) ? (N.y - A.y) * H / tor(lm, s, W, H) : null; },
    torsoLean: (lm, s, W, H) => { const S = lm[11 + s], Hp = lm[23 + s]; return ok(S, Hp) ? Math.atan2(Math.abs(S.x - Hp.x) * W, Math.abs(S.y - Hp.y) * H) * 180 / Math.PI : null; }, // наклон корпуса от вертикали, градусы
  };
})();
function alsoVal(q, lm, s, W, H) {
  if (q.pos) return POS[q.pos](lm, s, W, H);
  const o = q.other ? 1 - s : s, p = q.j.map((k) => lm[J[k] + o]);
  return Math.min.apply(null, p.map((x) => (x.visibility == null ? 1 : x.visibility))) < .4 ? null : angle(p[0], p[1], p[2], W, H);
}
function alsoFail(d, cyc) { // какая проверка не пройдена за цикл повтора; невидимые суставы не штрафуем
  for (let i = 0; i < d.also.length; i++) { const q = d.also[i], r = cyc[i]; if (!r) continue;
    if ((q.reach != null && r.mn > q.reach) || (q.rise != null && r.mx < q.rise) || (q.keep != null && r.mn < q.keep) || (q.stay != null && r.mx > q.stay)) return q; }
  return null;
}
function newCounter(det) { return { det, n: 0, phase: null, ema: null, ext: null, last: 0, combo: 0, held: 0, side: 0, hint: '', range: [{ mn: 999, mx: -1 }, { mn: 999, mx: -1 }], lostT: 0 }; }
// Один кадр. lm: 33 точки позы. Возвращает {rep, gauge, hint, ok, pts}.
function step(c, lm, W, H, now) {
  const d = c.det, out = { rep: false, gauge: 0, hint: '', ok: false, pts: [] };
  if (d.still) { // вакуум: втянутый живот камера не различает, поэтому время идёт, пока человек в кадре и стоит неподвижно
    const a = lm[11], b = lm[12], v = Math.min(a.visibility == null ? 1 : a.visibility, b.visibility == null ? 1 : b.visibility);
    if (v < .5) { if (!c.lostT) c.lostT = now; if (now - c.lostT > 800) out.hint = 'Не вижу плечи. Встань в кадр'; c.px = null; c.lastT = 0; return out; }
    c.lostT = 0; out.pts = [a, b]; out.ok = true;
    const mx = (a.x + b.x) / 2 * W, my = (a.y + b.y) / 2 * H, wd = Math.hypot((a.x - b.x) * W, (a.y - b.y) * H) || 1, dt = c.lastT ? Math.max(.02, (now - c.lastT) / 1000) : 0;
    if (c.px != null && dt) c.mv = (c.mv || 0) * .7 + Math.hypot(mx - c.px, my - c.py) / wd / dt * .3; // скорость в ширинах плеч за секунду
    c.px = mx; c.py = my;
    const good = (c.mv || 0) < .45;
    if (good && dt) c.held += Math.min(.25, dt); c.lastT = now; out.gauge = clamp(1 - (c.mv || 0) / .9, 0, 1); if (!good) out.hint = 'Замри и держи живот втянутым'; out.holding = good; return out;
  }
  const vz = (p) => (p.visibility == null ? 1 : p.visibility), fireRep = (gap) => { if (now - c.last < gap) return; c.combo = now - c.last < 4500 ? c.combo + 1 : 1; c.last = now; c.n++; out.rep = true; };
  if (d.arms || d.head) { // разминка: махи руками и повороты головы, лицом к камере
    const a = lm[11], b = lm[12];
    if (Math.min(vz(a), vz(b)) < .5) { if (!c.lostT) c.lostT = now; if (now - c.lostT > 800) out.hint = 'Не вижу плечи. Встань лицом к камере'; return out; }
    c.lostT = 0; const sw = Math.hypot((a.x - b.x) * W, (a.y - b.y) * H) || 1, sx = (a.x + b.x) / 2 * W, sy = (a.y + b.y) / 2 * H;
    if (d.arms) {
      const ws = [lm[15], lm[16]].filter((p) => vz(p) > .4); if (!ws.length) { out.hint = 'Не вижу руки. Отойди чуть дальше'; return out; }
      out.ok = true; out.pts = [lm[15], a, b, lm[16]].filter((p) => vz(p) > .4);
      const rel = ws.reduce((t, p) => t + (sy - p.y * H), 0) / ws.length / sw; // выше плеч — плюс, в ширинах плеч
      c.ema = c.ema == null ? rel : c.ema * .5 + rel * .5; out.gauge = clamp((c.ema + .5) / 1.1, 0, 1);
      if (c.ema < -.45) c.phase = 'lo'; else if (c.ema > .45) { if (c.phase === 'lo') fireRep(350); else if (c.phase == null) out.hint = 'Опусти руки вниз и начинай'; c.phase = 'hi'; }
      return out;
    }
    const n = lm[0]; if (vz(n) < .5) { out.hint = 'Не вижу лицо. Встань лицом к камере'; return out; }
    out.ok = true; out.pts = [a, n, b];
    const yaw = (n.x * W - sx) / sw; c.ema = c.ema == null ? yaw : c.ema * .5 + yaw * .5; out.gauge = clamp(Math.abs(c.ema) / .14, 0, 1);
    const sd = c.ema > .1 ? 1 : c.ema < -.1 ? -1 : 0;
    if (sd && sd !== c.hs) { if (c.hs) fireRep(300); c.hs = sd; }
    return out;
  }
  const side = (s) => { const p = d.j.map((k) => lm[J[k] + s]); const vis = Math.min.apply(null, p.map((q) => (q.visibility == null ? 1 : q.visibility))); return { p, vis, a: angle(p[0], p[1], p[2], W, H), s }; };
  const L = side(0), Rr = side(1);
  let use;
  if (d.both && L.vis > .5 && Rr.vis > .5) use = L.a < Rr.a ? L : Rr;
  else if (d.pickMoving && L.vis > .5 && Rr.vis > .5) { // рабочая рука = та, что двигается с большей амплитудой
    [L, Rr].forEach((x, i) => { const r = c.range[i]; r.mn = Math.min(r.mn, x.a); r.mx = Math.max(r.mx, x.a); r.mn += .05; r.mx -= .05; });
    const span = (i) => c.range[i].mx - c.range[i].mn; use = Math.abs(span(0) - span(1)) < 15 ? (c.side ? Rr : L) : span(1) > span(0) ? Rr : L;
  } else use = Rr.vis > L.vis + .1 ? Rr : L.vis > Rr.vis + .1 ? L : (c.side ? Rr : L);
  c.side = use.s;
  if (use.vis < .45) { if (!c.lostT) c.lostT = now; if (now - c.lostT > 800) out.hint = 'Не вижу тебя целиком. Отойди дальше'; return out; }
  c.lostT = 0; out.pts = use.p;
  if (d.guard === 'horiz') {
    const a = lm[J.shoulder + use.s], b = lm[(d.j[2] === 'knee' ? J.knee : J.ankle) + use.s];
    if (Math.abs(a.y - b.y) * H > Math.abs(a.x - b.x) * W * .7) { out.hint = 'Прими исходное положение лёжа, боком к камере'; c.phase = null; c.cyc = {}; return out; }
  }
  out.ok = true;
  c.ema = c.ema == null ? use.a : c.ema * .55 + use.a * .45;
  const a = c.ema;
  let nowBad = null;
  if (d.also) { const cyc = c.cyc || (c.cyc = {}); d.also.forEach((q, i) => { let v = alsoVal(q, lm, use.s, W, H); if (v == null) return;
    const r = cyc[i] || (cyc[i] = { e: v, mn: v, mx: v }); r.e = r.e * .5 + v * .5; v = r.e; r.mn = Math.min(r.mn, v); r.mx = Math.max(r.mx, v);
    if (!nowBad && ((q.keep != null && v < q.keep) || (q.stay != null && v > q.stay))) nowBad = q; }); }
  if (d.hold) { let good = a >= d.min; if (good && nowBad) { good = false; out.hint = nowBad.hint; } if (good && c.lastT) c.held += Math.min(.25, (now - c.lastT) / 1000); c.lastT = now; out.gauge = clamp((a - d.min + 20) / 20, 0, 1); if (!good && !out.hint) out.hint = 'Выровняй тело в линию'; out.holding = good; return out; }
  out.gauge = d.on === 'hi' ? clamp((d.hi - a) / (d.hi - d.lo), 0, 1) : clamp((d.hi - a) / (d.hi - d.lo), 0, 1);
  const fire = () => { if (now - c.last < 350) return; const bad = d.also ? alsoFail(d, c.cyc) : null; c.cyc = {}; if (bad) { out.hint = bad.hint; out.miss = true; return; } c.combo = now - c.last < 4500 ? c.combo + 1 : 1; c.last = now; c.n++; out.rep = true; };
  if (d.on === 'hi') {
    c.ext = c.ext == null ? a : Math.min(c.ext, a);
    if (a < d.lo) c.phase = 'lo';
    else if (a > d.hi) {
      let top = true;
      if (d.top === 'wristUp') top = lm[J.wrist + use.s].y < lm[J.shoulder + use.s].y;
      if (c.phase === 'lo' && top) fire();
      else if (c.phase !== 'lo' && d.shallow && c.ext < d.hi - (d.hi - d.lo) * .5) { out.hint = d.shallow; out.miss = true; }
      if (top || c.phase !== 'lo') { c.phase = 'hi'; c.ext = null; }
    }
  } else {
    if (a > d.hi) c.phase = 'hi';
    else if (a < d.lo) { if (c.phase === 'hi') fire(); c.phase = 'lo'; }
  }
  return out;
}

/* ================= Камера и поза ================= */
let pose = null, poseLoading = null, stream = null, facing = 'user', raf = 0, lastVT = -1, camFail = '';
const vid = $('#vid'), ovl = $('#ovl'), camEl = $('#cam');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
function loadPose() {
  if (pose) return Promise.resolve(pose);
  if (poseLoading) return poseLoading;
  poseLoading = (async () => {
    const m = await import('./vendor/mp/vision_bundle.mjs');
    const fs = await m.FilesetResolver.forVisionTasks('./vendor/mp/wasm');
    const mk = (delegate) => m.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: './vendor/mp/pose_landmarker_lite.task', delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minTrackingConfidence: .5 });
    // На iPhone графический режим может зависнуть без ошибки, поэтому там сразу считаем на процессоре.
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (tg && tg.platform === 'ios') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) pose = await mk('CPU');
    else { try { pose = await withTimeout(mk('GPU'), 12000); } catch (e) { pose = await mk('CPU'); } }
    return pose;
  })();
  poseLoading.catch(() => { poseLoading = null; });
  return poseLoading;
}
// Вид камеры: с фильтром, чистая картинка или без картинки (счёт при этом продолжается)
const camMode = () => (S.set.vid === false ? 'off' : S.set.fx === false ? 'raw' : 'fx');
function camView() { const sb = $('#camSkin'); if (sb) sb.textContent = 'Скин: ' + ({ m: 'мужчина', f: 'женщина' }[skinOf()] || 'нет'); const m = camMode(); camEl.classList.toggle('fx', m === 'fx'); camEl.classList.toggle('novid', m === 'off'); const b = $('#camView'); if (b) b.textContent = 'Вид: ' + { fx: 'фильтр', raw: 'камера', off: 'без картинки' }[m]; }
async function camStart() {
  camStop();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  vid.srcObject = stream; camEl.classList.toggle('mirror', facing === 'user'); camView();
  await Promise.race([vid.play().catch(() => {}), sleep(2500)]);
}
function camStop() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } vid.srcObject = null; }
const HEAD = [[7, 2], [2, 0], [0, 5], [5, 8], [9, 10]];
// Скины: фигура из «Героя» повторяет движения человека. Картинка режется на части тела по суставам.
const SKIN = {
  m: { sh: [[395, 205], [205, 205]], el: [[418, 350], [182, 350]], wr: [[420, 470], [180, 470]], hp: [[345, 450], [255, 450]], kn: [[360, 660], [240, 660]], an: [[372, 910], [218, 910]], neck: [300, 170], top: [300, 25], tw: 112, hw: 58 },
  f: { sh: [[378, 200], [222, 200]], el: [[400, 345], [200, 345]], wr: [[412, 465], [190, 465]], hp: [[338, 440], [262, 440]], kn: [[350, 660], [252, 660]], an: [[375, 915], [240, 915]], neck: [300, 170], top: [300, 28], tw: 92, hw: 66 },
};
const skinImg = {}, skinOf = () => (S.set.skin === 'm' || S.set.skin === 'f' ? S.set.skin : '');
function skinLoad(k) { if (!skinImg[k]) { const im = new Image(); im.src = '/body-' + k + '.webp'; skinImg[k] = im; } return skinImg[k]; }
function skinPart(g, img, A, B, A2, B2, hw, p0, p1, across, minLen) {
  const th = Math.atan2(B[1] - A[1], B[0] - A[0]), len = Math.hypot(B[0] - A[0], B[1] - A[1]), th2 = Math.atan2(B2[1] - A2[1], B2[0] - A2[0]), len2 = Math.max(minLen || 0, Math.hypot(B2[0] - A2[0], B2[1] - A2[1]));
  g.save(); g.translate(A2[0], A2[1]); g.rotate(th2); g.scale(len2 / len, across);
  g.beginPath(); g.rect(-p0, -hw, len + p0 + p1, hw * 2); g.clip();
  g.rotate(-th); g.translate(-A[0], -A[1]);
  const r = Math.hypot(len + p0 + p1, hw * 2), x0 = Math.max(0, Math.floor(Math.min(A[0], B[0]) - r * .6)), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1]) - r * .6)), x1 = Math.min(img.naturalWidth, Math.ceil(Math.max(A[0], B[0]) + r * .6)), y1 = Math.min(img.naturalHeight, Math.ceil(Math.max(A[1], B[1]) + r * .6));
  g.drawImage(img, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); g.restore();
}
function drawSkin(g, lm, W, H, k) {
  const img = skinLoad(k), R = SKIN[k]; if (!img.complete || !img.naturalWidth) return false;
  const ok = (i) => (lm[i].visibility || 0) >= .4, P = (i) => [lm[i].x * W, lm[i].y * H], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (!ok(11) || !ok(12)) return false;
  const sm = mid(P(11), P(12)), sw = dist(P(11), P(12)), srcSm = mid(R.sh[0], R.sh[1]), srcHm = mid(R.hp[0], R.hp[1]), srcT = dist(srcSm, srcHm), srcSw = dist(R.sh[0], R.sh[1]);
  const hips = ok(23) && ok(24), hm = hips ? mid(P(23), P(24)) : [sm[0], sm[1] + sw * srcT / srcSw];
  const k0 = Math.max(dist(sm, hm) / srcT, sw / srcSw * .8), across = Math.max(sw / srcSw, k0 * .62); // масштаб фигуры
  g.save(); g.globalAlpha = .96;
  const limb = (a, b, A, B, hw, p1) => { if (ok(a) && ok(b)) skinPart(g, img, A, B, P(a), P(b), hw, 6, p1, k0, k0 * 30); };
  for (let s = 0; s < 2; s++) { limb(23 + s, 25 + s, R.hp[s], R.kn[s], 56, 14); limb(25 + s, 27 + s, R.kn[s], R.an[s], 46, 56); }
  skinPart(g, img, srcSm, srcHm, sm, hm, R.tw, 44, 50, across, k0 * 60);
  for (let s = 0; s < 2; s++) { limb(11 + s, 13 + s, R.sh[s], R.el[s], 36, 10); limb(13 + s, 15 + s, R.el[s], R.wr[s], 32, 86); }
  // голова: наклон по линии ушей, поворот по смещению носа
  const tilt = ok(7) && ok(8) ? Math.atan2(P(7)[1] - P(8)[1], P(7)[0] - P(8)[0]) : Math.atan2(P(11)[1] - P(12)[1], P(11)[0] - P(12)[0]);
  const up = [Math.sin(tilt), -Math.cos(tilt)], nb = [sm[0] + up[0] * 12 * k0, sm[1] + up[1] * 12 * k0], hl = dist(R.neck, R.top) * k0;
  const yaw = ok(0) ? clamp((P(0)[0] - sm[0]) / (sw || 1), -.3, .3) : 0;
  skinPart(g, img, R.neck, R.top, [nb[0] + yaw * sw * .35, nb[1]], [nb[0] + yaw * sw * .35 + up[0] * hl, nb[1] + up[1] * hl], R.hw, 6, 4, k0 * (1 - Math.abs(yaw) * .8), 0);
  g.restore(); return true;
}
// Объёмный скин: части тела — трубки по силуэту картинки, обтянутые её же текстурой; поворачиваются по трёхмерной позе
const S3 = { gl: null, cv: null, prog: null, loc: {}, mesh: {}, tex: {}, bad: false };
const V3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
function s3Init() {
  if (S3.gl || S3.bad) return !!S3.gl;
  const cv = document.createElement('canvas'); cv.id = 'ovl3'; ovl.parentNode.insertBefore(cv, ovl);
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true }); if (!gl) { S3.bad = true; cv.remove(); return false; }
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec3 aL;attribute vec2 aN;attribute vec2 aUV;uniform vec3 uA,uAx,uCx,uZx;uniform vec2 uS,uView;varying vec2 vUV;varying vec3 vN;void main(){vec3 p=uA+uAx*aL.x*uS.x+uCx*aL.y*uS.y+uZx*aL.z*uS.y;vN=normalize(uCx*aN.x+uZx*aN.y);vUV=aUV;gl_Position=vec4(p.x/uView.x*2.-1.,1.-p.y/uView.y*2.,clamp(-p.z/uView.x*.6,-.99,.99),1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D uT;varying vec2 vUV;varying vec3 vN;void main(){vec4 t=texture2D(uT,vUV);float f=abs(normalize(vN).z);float rim=pow(1.-f,2.2);vec3 c=t.rgb*(.55+.6*f)+vec3(.45,.8,1.)*rim*.9;float a=max(t.a*(.5+.5*f),rim*.75)*smoothstep(.02,.2,t.a+rim*.5);if(a<.04)discard;gl_FragColor=vec4(c,min(1.,a));}'));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { S3.bad = true; cv.remove(); return false; }
  ['uA', 'uAx', 'uCx', 'uZx', 'uS', 'uView', 'uT'].forEach((n) => { S3.loc[n] = gl.getUniformLocation(pr, n); }); ['aL', 'aN', 'aUV'].forEach((n) => { S3.loc[n] = gl.getAttribLocation(pr, n); });
  S3.gl = gl; S3.cv = cv; S3.prog = pr; return true;
}
function s3Build(k) { // сетка частей по силуэту картинки
  if (S3.mesh[k]) return S3.mesh[k];
  const img = skinLoad(k); if (!img.complete || !img.naturalWidth) return null;
  const gl = S3.gl, R = SKIN[k], IW = img.naturalWidth, IH = img.naturalHeight, tc = document.createElement('canvas'); tc.width = IW; tc.height = IH;
  const g = tc.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const px = g.getImageData(0, 0, IW, IH).data;
  const alpha = (x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= IW || y >= IH ? 0 : px[(y * IW + x) * 4 + 3]; };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], sm = mid(R.sh[0], R.sh[1]), hm = mid(R.hp[0], R.hp[1]);
  const defs = [];
  for (let s2 = 0; s2 < 2; s2++) { defs.push({ id: 'th' + s2, A: R.hp[s2], B: R.kn[s2], hw: 58, p0: 22, p1: 10, dr: .95 }, { id: 'sn' + s2, A: R.kn[s2], B: R.an[s2], hw: 48, p0: 8, p1: 56, dr: .9 }, { id: 'ua' + s2, A: R.sh[s2], B: R.el[s2], hw: 38, p0: 16, p1: 8, dr: .92 }, { id: 'fa' + s2, A: R.el[s2], B: R.wr[s2], hw: 34, p0: 6, p1: 90, dr: .8 }); }
  defs.push({ id: 'torso', A: sm, B: hm, hw: R.tw, p0: 42, p1: 56, dr: .56 }, { id: 'head', A: R.neck, B: R.top, hw: R.hw, p0: 6, p1: 6, dr: .95 });
  const NU = 22, NA = 16, out = {};
  defs.forEach((d) => {
    const len = Math.hypot(d.B[0] - d.A[0], d.B[1] - d.A[1]), a = [(d.B[0] - d.A[0]) / len, (d.B[1] - d.A[1]) / len], c = [a[1], -a[0]], v = [], idx = [];
    const ext = (u, sg) => { let last = 0, gap = 0; for (let t = 0; t <= d.hw; t++) { if (alpha(d.A[0] + a[0] * u + c[0] * t * sg, d.A[1] + a[1] * u + c[1] * t * sg) > 48) { last = t; gap = 0; } else if (++gap > 24) break; } return last; }; // фигура стеклянная, внутри есть прозрачные места
    for (let i = 0; i < NU; i++) {
      const u = -d.p0 + (len + d.p0 + d.p1) * i / (NU - 1), e1 = ext(u, 1), e0 = ext(u, -1), cap = i === 0 || i === NU - 1 ? .05 : 1, w = Math.max(1, (e1 + e0) / 2) * cap, off = (e1 - e0) / 2;
      for (let j = 0; j <= NA; j++) { const an = j / NA * 6.2832, cx = Math.cos(an), sz = Math.sin(an), x = off + cx * w, rx = d.A[0] + a[0] * u + c[0] * x, ry = d.A[1] + a[1] * u + c[1] * x;
        v.push(u, x, sz * w * d.dr, cx, sz, clamp(rx / IW, .002, .998), clamp(ry / IH, .002, .998)); }
    }
    for (let i = 0; i < NU - 1; i++) for (let j = 0; j < NA; j++) { const p0 = i * (NA + 1) + j, p1 = p0 + NA + 1; idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1); }
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    out[d.id] = { vb, ib, n: idx.length, len };
  });
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  out.tex = tex; out.srcT = Math.hypot(hm[0] - sm[0], hm[1] - sm[1]); out.srcSw = Math.hypot(R.sh[0][0] - R.sh[1][0], R.sh[0][1] - R.sh[1][1]);
  return (S3.mesh[k] = out);
}
function s3Clear() { if (S3.gl && S3.cv.width) { S3.gl.clearColor(0, 0, 0, 0); S3.gl.clear(S3.gl.COLOR_BUFFER_BIT | S3.gl.DEPTH_BUFFER_BIT); } }
function drawSkin3(lm, W, H, k, turn) {
  if (!s3Init()) return false; const M = s3Build(k); if (!M) return false;
  const gl = S3.gl, cv = S3.cv, L = S3.loc; if (cv.width !== W * 2) { cv.width = W * 2; cv.height = H * 2; }
  gl.viewport(0, 0, cv.width, cv.height); s3Clear();
  const ok = (i) => (lm[i].visibility || 0) >= .4; if (!ok(11) || !ok(12)) return false;
  let P = (i) => [lm[i].x * W, lm[i].y * H, -(lm[i].z || 0) * W];
  if (turn) { const cx = (lm[11].x + lm[12].x) / 2 * W, co = Math.cos(turn), si = Math.sin(turn), P0 = P; P = (i) => { const p = P0(i), x = p[0] - cx; return [cx + x * co + p[2] * si, p[1], -x * si + p[2] * co]; }; } // поворот вокруг вертикали — для проверки объёма
  const mid = (a, b) => V3.mul(V3.add(a, b), .5), sm = mid(P(11), P(12)), sw = V3.len(V3.sub(P(11), P(12)));
  const hips = ok(23) && ok(24), hm = hips ? mid(P(23), P(24)) : V3.add(sm, [0, sw * M.srcT / M.srcSw, 0]);
  const U = V3.norm(V3.sub(hm, sm)), F = V3.norm(V3.cross(V3.norm(V3.sub(P(11), P(12))), U)), Rn = V3.norm(V3.cross(U, F));
  const k0 = Math.max(V3.len(V3.sub(hm, sm)) / M.srcT, sw / M.srcSw * .8);
  gl.useProgram(S3.prog); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, M.tex); gl.uniform1i(L.uT, 0); gl.uniform2f(L.uView, W, H);
  const part = (id, A2, ax, cx, along) => { const m = M[id], zx = V3.cross(cx, ax);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
    gl.enableVertexAttribArray(L.aL); gl.vertexAttribPointer(L.aL, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(L.aN); gl.vertexAttribPointer(L.aN, 2, gl.FLOAT, false, 28, 12); gl.enableVertexAttribArray(L.aUV); gl.vertexAttribPointer(L.aUV, 2, gl.FLOAT, false, 28, 20);
    gl.uniform3fv(L.uA, A2); gl.uniform3fv(L.uAx, ax); gl.uniform3fv(L.uCx, cx); gl.uniform3fv(L.uZx, zx); gl.uniform2f(L.uS, along, k0); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); };
  const swing = (v) => { const ax = V3.cross(U, v), sn = V3.len(ax), c = V3.dot(U, v); if (sn < 1e-4) return c > 0 ? Rn : V3.mul(Rn, -1); const kk = V3.mul(ax, 1 / sn); return V3.norm(V3.add(V3.add(V3.mul(Rn, c), V3.mul(V3.cross(kk, Rn), sn)), V3.mul(kk, V3.dot(kk, Rn) * (1 - c)))); };
  const limb = (id, a, b) => { if (!ok(a) || !ok(b)) return; const A2 = P(a), d = V3.sub(P(b), A2), l = V3.len(d); if (l < 1) return; const ax = V3.mul(d, 1 / l); part(id, A2, ax, swing(ax), clamp(l / M[id].len, k0 * .3, k0 * 1.5)); };
  part('torso', sm, U, Rn, V3.len(V3.sub(hm, sm)) / M.srcT);
  for (let s2 = 0; s2 < 2; s2++) { limb('th' + s2, 23 + s2, 25 + s2); limb('sn' + s2, 25 + s2, 27 + s2); limb('ua' + s2, 11 + s2, 13 + s2); limb('fa' + s2, 13 + s2, 15 + s2); }
  let er = ok(7) && ok(8) ? V3.norm(V3.sub(P(7), P(8))) : Rn; if (V3.dot(er, Rn) < .2) er = V3.norm(V3.add(er, Rn));
  const up = V3.mul(U, -1), ha = V3.norm(V3.sub(up, V3.mul(er, V3.dot(up, er)))), hc = V3.norm(V3.mul(V3.sub(er, V3.mul(ha, V3.dot(er, ha))), -1));
  part('head', V3.add(sm, V3.mul(up, 10 * k0)), ha, hc, k0);
  return true;
}
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
function draw(lm, res) {
  const W = vid.videoWidth, H = vid.videoHeight; if (ovl.width !== W) { ovl.width = W; ovl.height = H; }
  const g = ovl.getContext('2d'); g.clearRect(0, 0, W, H); if (!lm) { s3Clear(); return; }
  const u = Math.max(3, W / 160), q8 = (v) => Math.round(v / u) * u; // привязка к сетке даёт «пиксельный» вид
  const vis = (p) => (p.visibility || 0) >= .4, seg = (color, w) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'butt'; BONES.concat(HEAD).forEach(([a, b]) => { const p = lm[a], q = lm[b]; if (!vis(p) || !vis(q)) return; g.beginPath(); g.moveTo(q8(p.x * W), q8(p.y * H)); g.lineTo(q8(q.x * W), q8(q.y * H)); g.stroke(); }); };
  // голограмма: широкая фиолетовая основа, синяя середина, тонкая бирюзовая жила
  const skinned = skinOf() && (drawSkin3(lm, W, H, skinOf()) || drawSkin(g, lm, W, H, skinOf())); if (!skinOf()) s3Clear();
  if (!skinned) { seg('rgba(108,58,255,.55)', u * 4.5); seg('rgba(40,60,255,.7)', u * 2.6); seg('rgba(120,255,230,.95)', u * .8);
    if (vis(lm[0]) && vis(lm[11]) && vis(lm[12])) { // шея и рамка головы
      const nx = q8((lm[11].x + lm[12].x) / 2 * W), ny = q8((lm[11].y + lm[12].y) / 2 * H), hx = lm[0].x * W, hy = lm[0].y * H, hr = Math.max(u * 3, Math.hypot((lm[7].x - lm[8].x) * W, (lm[7].y - lm[8].y) * H) * .75);
      g.strokeStyle = 'rgba(120,255,230,.95)'; g.lineWidth = u * .8; g.beginPath(); g.moveTo(nx, ny); g.lineTo(q8(hx), q8(hy + hr)); g.stroke(); g.strokeRect(q8(hx - hr), q8(hy - hr * 1.15), q8(hr * 2), q8(hr * 2.2)); } }
  const used = {}; if (!skinned) BONES.concat(HEAD).forEach(([a, b]) => { used[a] = used[b] = 1; });
  Object.keys(used).forEach((k, i) => { const p = lm[k]; if (!vis(p)) return; const x = q8(p.x * W), y = q8(p.y * H); g.fillStyle = i % 2 ? '#F2F2EE' : '#0B0A3C'; g.fillRect(x - u, y - u, u * 2, u * 2); g.fillStyle = i % 2 ? '#0B0A3C' : '#F2F2EE'; g.fillRect(x - u, y - u, u, u); });
  if (res && res.pts.length) { g.strokeStyle = res.ok ? '#E4F23A' : '#FF2D55'; g.lineWidth = u * 1.6; g.beginPath(); res.pts.forEach((p, i) => (i ? g.lineTo(p.x * W, p.y * H) : g.moveTo(p.x * W, p.y * H))); g.stroke(); g.fillStyle = '#fff'; res.pts.forEach((p) => g.fillRect(p.x * W - u, p.y * H - u, u * 2, u * 2)); }
  // метка цели: уголки вокруг фигуры, крестики, подпись и жёлтая стрелка-указатель
  const pts = lm.filter(vis); if (pts.length < 6) return;
  const x0 = Math.max(u * 2, Math.min.apply(null, pts.map((p) => p.x)) * W - u * 6), x1 = Math.min(W - u * 2, Math.max.apply(null, pts.map((p) => p.x)) * W + u * 6), y0 = Math.max(H * .2, Math.min.apply(null, pts.map((p) => p.y)) * H - u * 8), y1 = Math.min(H - u * 2, Math.max.apply(null, pts.map((p) => p.y)) * H + u * 5), L = u * 7;
  g.strokeStyle = 'rgba(242,242,238,.95)'; g.lineWidth = u * .7; g.beginPath();
  [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(([x, y, sx, sy]) => { g.moveTo(x + L * sx, y); g.lineTo(x, y); g.lineTo(x, y + L * sy); });
  [[x1 + u * 4, y0 + u * 10], [x0 - u * 4, (y0 + y1) / 2], [x1 + u * 3, y1 - u * 14], [x0 + u * 6, y0 - u * 4]].forEach(([x, y]) => { g.moveTo(x - u * 2, y); g.lineTo(x + u * 2, y); g.moveTo(x, y - u * 2); g.lineTo(x, y + u * 2); });
  g.stroke();
  const it = run && run.items && cur(), c = run && run.c, cx = (x0 + x1) / 2, mir = camEl.classList.contains('mirror');
  const text = (str, x, y, size, color) => { g.save(); g.translate(x, y); if (mir) g.scale(-1, 1); g.font = '700 ' + size + 'px "Inter Tight",system-ui,sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(11,10,60,.55)'; const w = g.measureText(str).width; g.fillRect(-w / 2 - u, -size, w + u * 2, size * 1.3); g.fillStyle = color; g.fillText(str, 0, 0); g.fillRect(-w / 2 - u, size * .3, w + u * 2, u * .5); g.restore(); };
  if (it) { text(c ? (it.n - Math.floor(c.n || c.held || 0) > 0 ? 'ещё ' + (it.n - Math.floor(c.n || c.held || 0)) + (EX[it.ex].hold ? ' с' : '') : 'цель взята') : '', cx, y0 - u * 8, u * 4, '#C9CDE4'); text(EX[it.ex].name.toUpperCase(), cx, y0 - u * 2.5, u * 4.6, '#F2F2EE'); }
  const hp = [lm[23], lm[24]].filter(vis); if (hp.length) { const mx = hp.reduce((t, p) => t + p.x, 0) / hp.length * W, my = hp.reduce((t, p) => t + p.y, 0) / hp.length * H, r = u * 4.5, up = !c || c.phase !== 'hi';
    g.save(); g.translate(mx, my); if (!up) g.rotate(Math.PI); g.fillStyle = '#F2E21A'; g.beginPath(); g.moveTo(0, -r); g.lineTo(r, -r * .1); g.lineTo(r, r); g.lineTo(-r, r); g.lineTo(-r, -r * .1); g.closePath(); g.fill(); g.strokeStyle = '#111214'; g.lineWidth = u * 1.1; g.beginPath(); g.moveTo(0, r * .65); g.lineTo(0, -r * .45); g.moveTo(-r * .45, 0); g.lineTo(0, -r * .5); g.lineTo(r * .45, 0); g.stroke(); g.restore(); }
}
function loop() {
  raf = requestAnimationFrame(loop);
  if (run && run.live) liveOppDraw();
  if (!run || !pose || !stream || vid.readyState < 2 || vid.currentTime === lastVT) return;
  lastVT = vid.currentTime;
  let r; try { r = pose.detectForVideo(vid, performance.now()); } catch (e) { return; }
  const lm = r && r.landmarks && r.landmarks[0];
  if (run.live) run.live.lm = lm || null;
  let res = null;
  if (lm && run.counting && run.c && run.c.det) { res = step(run.c, lm, vid.videoWidth, vid.videoHeight, performance.now()); onStep(res); }
  else if (!lm && run.counting && run.c && run.c.det) setHint('Встань в кадр целиком', true);
  draw(lm, res);
}

/* ================= Ход тренировки ================= */
let run = null, tickT = 0, wake = null, lastRun = null;
const panel = $('#camPanel');
const setHint = (t, bad) => { const el = $('#camHint'); if (el.textContent !== t) el.textContent = t; el.classList.toggle('bad', !!bad); };
function kbMul(id) { return EX[id].kb ? 1 + S.profile.kb / 40 : 1; }

async function startRun(items, title, isPlan) {
  track('cam', title);
  audioInit(); haptic('medium');
  run = { items, title, isPlan, i: 0, s: 1, xp: 0, reps: 0, counting: false, c: null, setXp: 0, t0: Date.now(), rest: buildProgram(S.profile).rest };
  camEl.hidden = false; $('#tabs').hidden = true; camFail = '';
  try { if (navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); } catch (e) {}
  const needCam = items.some((it) => EX[it.ex].det);
  const prep = (title, text) => showPanel(crtFx(title) + '<p>' + text + '</p>' + (needCam ? '<button class="btn" data-a="skip-prep">Не ждать, считать кнопкой</button>' : ''));
  prep('Поиск камеры', 'Разреши доступ к камере. Видео не записывается и никуда не отправляется: поза считается прямо в телефоне.');
  const me = run; let skip; const skipped = new Promise((r) => { skip = r; }); run.skipPrep = () => skip('skip');
  try {
    const cam = await Promise.race([withTimeout(camStart(), 20000).then(() => 'ok'), skipped]);
    if (cam === 'ok' && needCam && !pose) {
      prep('Загрузка счётчика', 'Камера включена. Скачиваю модуль распознавания позы: 15 МБ, в первый раз до минуты, потом открывается сразу.');
      const r = await Promise.race([withTimeout(loadPose(), 60000).then(() => 'ok'), skipped]);
      if (r === 'skip') camFail = 'Счётчик ещё загружается.';
    } else if (cam === 'skip') camFail = 'Камера не включилась.';
  } catch (e) { camFail = e && e.message === 'nocam' ? 'Камера недоступна в этом браузере.' : e && e.message === 'timeout' ? 'Счётчик не успел загрузиться.' : 'Нет доступа к камере или не загрузился счётчик.'; }
  if (run !== me) return;
  cancelAnimationFrame(raf); loop(); clearInterval(tickT); tickT = setInterval(tick, 250);
  beginSet();
}
function cur() { return run.items[run.i]; }
function beginSet() {
  const it = cur(), ex = EX[it.ex], auto = !!(ex.det && pose && stream);
  run.c = newCounter(auto ? ex.det : null); run.setXp = 0; run.counting = false; run.hit = false; run.manualHold = false; run.lastAct = 0; run.shown = 0; run.auto = auto; run.camHeld = null;
  $('#camTitle').textContent = ex.name; $('#camSub').textContent = 'Подход ' + run.s + ' из ' + it.sets + (run.items.length > 1 ? ' · упр. ' + (run.i + 1) + '/' + run.items.length : '');
  $('#camTarget').textContent = '/ ' + it.n + unit(it.ex); $('#camN').textContent = '0'; $('#camN').classList.remove('hit'); $('#camCombo').textContent = ''; $('#camXp').textContent = '+0 XP'; $('#camGauge').style.width = '0%'; setHint('');
  const plus = $('#camPlus'); plus.textContent = ex.hold ? 'Старт таймера' : '+1'; plus.hidden = auto; // камера считает сама — ручного ввода нет; кнопка остаётся только там, где камера считать не может
  let n = 7;
  const tip = auto ? 'Поставь телефон: ' + ex.view + '.' : (ex.det && camFail ? camFail + ' ' : '') + (ex.hold ? 'Запусти таймер кнопкой, когда встанешь в позицию.' : 'Считай кнопкой «+1» или попроси кого-нибудь нажимать.');
  showPanel('<canvas class="warp" data-warp="1" aria-hidden="true"></canvas><span class="warp-code" aria-hidden="true">' + (it.ex.slice(0, 2) + run.s + String(it.n).padStart(2, '0')).toUpperCase() + '<br>' + ('K' + (run.i + 1) + 'Z' + run.items.length).toUpperCase() + '</span><span class="eyebrow">' + esc(ex.name) + ' · цель ' + it.n + (ex.hold ? ' с' : '') + (ex.kb ? ' · гиря ' + S.profile.kb + ' кг' : '') + '</span><div class="row" style="gap:18px">' + demoTag(it.ex, 150) + '<div class="huge" id="cdN">' + n + '</div></div><p><b>' + esc(ex.cue) + '</b></p><p>' + esc(tip) + '</p><button class="btn" data-a="skip-count">Начать сразу</button>');
  if (run.live) return liveLobby(tip);
  clearInterval(run.cd);
  run.cd = setInterval(() => { n--; if (n <= 0) { go(); return; } beep(440, .06); const el = $('#cdN'); if (el) el.textContent = n; }, 1000);
}
function go() { if (!run) return; clearInterval(run.cd); hidePanel(); run.counting = true; run.lastAct = Date.now(); beep(880, .2, .2); say('Начали'); }
function onStep(res) {
  const it = cur(), ex = EX[it.ex], c = run.c;
  $('#camGauge').style.width = Math.round(res.gauge * 100) + '%';
  if (res.miss) { run.missHint = res.hint; run.missT = Date.now(); } // подсказка, почему повтор не засчитан, держится пару секунд
  setHint(res.hint || (run.missT && Date.now() - run.missT < 2500 ? run.missHint : ''), !res.ok);
  if (res.rep) { run.missT = 0; onRep(); }
  if (ex.hold && c.det) { const sec = Math.floor(c.held); if (sec !== run.shown) { run.shown = sec; holdTick(sec); } }
}
function addXp(base) { const g = base * kbMul(cur().ex) * (1 + Math.min(run.c.combo, 25) / 50) * (1 + streakPct() / 100); run.setXp += g; $('#camXp').textContent = '+' + Math.round(run.setXp) + ' XP'; }
function onRep() {
  const it = cur(), ex = EX[it.ex], c = run.c, el = $('#camN');
  run.lastAct = Date.now(); addXp(ex.xp);
  el.textContent = c.n; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  $('#camCombo').textContent = c.combo >= 3 ? 'комбо ×' + c.combo : '';
  haptic('medium'); beep(560 + Math.min(c.combo, 12) * 30, .07);
  if (c.n === it.n) { run.hit = true; el.classList.add('hit'); fanfare(); say('Цель! ' + c.n); haptic('success'); setTimeout(() => setHint('Цель взята. Можешь добавить сверху'), 50); }
  else say(c.n);
}
function holdTick(sec) {
  const it = cur(), el = $('#camN'); el.textContent = sec; run.lastAct = Date.now(); run.c.combo = Math.floor(sec / 5); addXp(EX[it.ex].xp);
  if (sec === it.n) { run.hit = true; el.classList.add('hit'); fanfare(); say('Цель!'); haptic('success'); } else if (sec % 10 === 0 && sec) { say(sec); beep(700, .08); }
}
function tick() {
  if (!run || !run.counting) return;
  const c = run.c, it = cur(), ex = EX[it.ex];
  if (run.manualHold) { c.held += .25; const sec = Math.floor(c.held); if (sec !== run.shown) { run.shown = sec; holdTick(sec); } if (c.held >= it.n + .5 && !c.det) finishSet(); return; }
  // цель взята и 4 секунды нет движения: завершаем подход без рук
  if (run.hit && c.det && Date.now() - run.lastAct > 4000) finishSet();
}
function commitSet() {
  const it = cur(), ex = EX[it.ex], c = run.c, amount = ex.hold ? Math.floor(c.held) : c.n;
  run.counting = false; run.manualHold = false;
  // В рейтинг уходит только то, что посчитала камера: ручные нажатия и ручной таймер остаются личным прогрессом.
  const cam = !run.auto ? 0 : ex.hold ? Math.floor(run.camHeld == null ? c.held : run.camHeld) : Math.max(0, c.n - (c.man || 0));
  run.lastCam = cam;
  if (cam > 0) logEvent({ ex: it.ex, amount: cam, cam: 1 });
  if (run.live) liveDone(run.live.go && Date.now() >= run.live.go ? cam : 0);
  if (amount > 0) {
    const d = today(), xp = Math.round(run.setXp + (amount >= it.n ? 15 : 0));
    d.reps[it.ex] = (d.reps[it.ex] || 0) + amount; S.totals[it.ex] = (S.totals[it.ex] || 0) + amount;
    if (ex.kb && !ex.hold) S.kg += amount * S.profile.kb;
    Object.keys(ex.g).forEach((g) => { S.groups[g] = (S.groups[g] || 0) + xp * ex.g[g]; });
    run.xp += xp; run.reps += ex.hold ? 0 : amount; grant(xp);
  }
  return amount;
}
function finishSet() {
  if (!run || !run.counting) return;
  const it = cur(), ex = EX[it.ex], amount = commitSet();
  const last = run.s >= it.sets && run.i >= run.items.length - 1;
  if (last) return finishRun(true);
  if (run.s < it.sets) run.s++; else { run.i++; run.s = 1; }
  const nx = cur(); let left = run.rest, total = run.rest;
  const show = () => showPanel(glitchFx + '<span class="eyebrow">Отдых</span>' + ringFx(left, total) + '<p>' + (amount > 0 ? 'Подход засчитан: <b>' + amount + (ex.hold ? ' с' : '') + '</b>' + (amount >= it.n ? ' · цель взята, +15 XP' : '') : 'Подход пропущен') + '</p>' + (online && amount > 0 ? '<p class="small">В рейтинг: <b>' + (run.lastCam || 0) + (ex.hold ? ' с' : '') + '</b>' + ((run.lastCam || 0) < amount ? ' (только то, что посчитала камера)' : '') + '</p>' : '') + '<p>Дальше: <b>' + esc(EX[nx.ex].name) + '</b>, подход ' + run.s + ' из ' + nx.sets + ', цель ' + nx.n + (EX[nx.ex].hold ? ' с' : '') + '</p><div class="acts">' + act('skip-rest', '▶', 'Я готов', 'go') + act('more-rest', '+', '20 секунд') + act('cam-close', '✕', 'Закончить') + '</div>');
  show(); clearInterval(run.cd);
  const upd = () => { const r = panel.querySelector('.ring'); if (r) r.outerHTML = ringFx(left, total); else show(); };
  run.restAdd = (n) => { left += n; total = Math.max(total, left); upd(); };
  run.cd = setInterval(() => { left--; if (left <= 0) { clearInterval(run.cd); beginSet(); return; } if (left <= 3) beep(440, .06); upd(); }, 1000);
}
function finishRun(complete) {
  if (!run) return;
  clearInterval(run.cd); clearInterval(tickT); run.counting = false;
  const r = run, before = S.xp;
  if (complete && r.xp > 0) { S.sessions++; if (r.isPlan) today().done = 1; if (r.isPlan) logEvent({ kind: 'done' }); grant(r.isPlan ? 100 : 30, 'done'); r.xp += S.xp - before; }
  const li = lvlInfo(S.xp), mins = Math.max(1, Math.round((Date.now() - r.t0) / 6e4));
  if (r.xp <= 0) return closeCam();
  lastRun = { xp: r.xp, reps: r.reps, mins, title: r.title };
  if (complete) { fanfare(); say('Тренировка завершена'); }
  const sec = Math.max(0, Math.round((Date.now() - r.t0) / 1000)), code = (n) => Math.abs(Math.imul(n + 7, 2654435761) >>> 0).toString(36).toUpperCase().slice(0, 5);
  showPanel('<div class="codefx" aria-hidden="true">RUN&nbsp;&nbsp;&nbsp;' + code(r.xp) + '-' + String(S.sessions).padStart(5, '0') + '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;' + String(S.xp).padStart(7, '0') + '<br>' + dayKey().replace(/-/g, '') + '-' + code(r.reps) + '&nbsp;&nbsp;RT ' + String(sec).padStart(4, '0') + '&nbsp;&nbsp;&nbsp;XP-' + r.xp + '<br>&nbsp;&nbsp;&nbsp;KZN ' + code(S.streak.n) + ' ' + r.reps + '<br><i>//</i></div><span class="eyebrow">' + esc(r.title) + '</span><h2 class="endtag' + (complete ? '' : ' cut') + '"><i>//</i>' + (complete ? 'Тренировка_завершена' : 'Тренировка_прервана') + '</h2><div class="stats"><div><b>+' + fmtN(r.xp) + '</b><span>опыта</span></div><div><b>' + r.reps + '</b><span>повторений</span></div><div><b>' + mins + '</b><span>минут</span></div></div><div class="col"><div class="small muted">Уровень ' + li.L + ' · ' + rankOf(li.L) + '</div>' + bar(li.pct, 'gold') + '<p style="max-width:none">' + (complete ? 'В течение часа съешь 25–40 г белка и выпей воды. Серия: ' + S.streak.n + ' дн.' : 'Опыт за сделанные подходы сохранён.') + '</p><button class="btn fire big" data-a="cam-close">Забрать награду</button><button class="btn" data-a="share-run">Поделиться результатом</button></div>');
}
function closeCam() {
  clearInterval(tickT); if (run) clearInterval(run.cd); run = null; cancelAnimationFrame(raf); camStop(); hidePanel(); camEl.hidden = true;
  try { if (wake) wake.release(); } catch (e) {} wake = null;
  try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
  render();
}
function showPanel(html) { panel.innerHTML = html; panel.hidden = false; }
function hidePanel() { panel.hidden = true; panel.innerHTML = ''; }

/* ================= Подсказка по технике ================= */
let howGuide = false;
const GICON = { legs: 'up', push: 'flame', pull: 'crown', core: 'core', stab: 'star' };
function showHow(id, keep) {
  if (!keep) track('how', id);
  const ex = EX[id]; let el = $('#sheet'); if (!keep) howGuide = false;
  if (!el) { el = document.createElement('div'); el.id = 'sheet'; document.body.appendChild(el); }
  const sub = [exIsInner(id) ? 'Внутренняя сила' : 'Внешняя мощь', ex.kb ? 'с гирей' : 'свой вес', ex.det ? 'счёт камерой' : ex.hold ? 'на время' : 'ручной счёт'].join(' · ');
  const abil = Object.keys(ex.g || {}).sort((a, b) => ex.g[b] - ex.g[a]).map((g) => '<li>' + ic(GICON[g] || 'star', 26) + '<b>' + GROUPS[g][0] + '</b><span>' + Math.round(ex.g[g] * 100) + '%</span></li>').join('');
  const guide = '<ul class="list" style="text-align:left"><li><b>Как делать.</b> ' + esc(ex.cue) + '.</li><li><b>Частая ошибка.</b> ' + esc(MISTAKE[id] || '') + '</li>' + (ex.det ? '<li><b>Камера.</b> Поставь телефон: ' + esc(ex.view) + '. Жёлтая линия на схеме показывает суставы, по которым идёт счёт.</li>' : '<li><b>Счёт.</b> ' + (ex.hold ? 'Таймер запускается кнопкой.' : 'Повторения отмечаются кнопкой «+1».') + '</li>') + '</ul>';
  el.innerHTML = '<div class="sheet-card klass" role="dialog" aria-label="' + esc(ex.name) + '"><div class="kl-art"><div class="demo-stage">' + demoTag(id, 230) + '</div><i class="kl-grid"></i><b class="kl-gx g1"></b><b class="kl-gx g2"></b><b class="kl-gx g3"></b><span class="kl-ret"><u></u><em>01 Подход<br>+' + ex.xp + ' XP</em></span></div>' +
    '<div class="kl-panel"><h2>' + esc(ex.name) + '</h2><p class="kl-sub">' + sub + '</p><ul class="kl-ab">' + abil + '</ul>' +
    '<button class="kl-guide" data-a="how-guide" data-ex="' + id + '" aria-expanded="' + howGuide + '"><kbd>' + (howGuide ? '−' : '?') + '</kbd>Руководство</button>' + (howGuide ? guide : '') + '</div>' +
    '<div style="display:flex;flex-direction:column;gap:8px"><button class="btn fire block" data-a="free" data-ex="' + id + '">Начать упражнение</button><button class="btn block" data-a="how-close">Закрыть</button></div></div>';
  el.hidden = false;
}
const hideHow = () => { const el = $('#sheet'); if (el) { el.hidden = true; el.innerHTML = ''; } };

/* ================= События ================= */
document.addEventListener('click', (e) => {
  if (e.target.id === 'sheet') { hideHow(); return; }
  const tb = e.target.closest('#tabs button'); if (tb) { tab = tb.dataset.tab; track('tab', tab); render(); window.scrollTo(0, 0); haptic('light'); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'start-day' || a === 'start-wd') { const w = buildProgram(S.profile).week[a === 'start-wd' ? +b.dataset.i : wdIdx()]; startRun(w.items, w.name, a === 'start-day' || +b.dataset.i === wdIdx()); }
  else if (a === 'how') showHow(b.dataset.ex);
  else if (a === 'hero-tab') { heroTab = b.dataset.t; render(); }
  else if (a === 'track') { trackOpen = trackOpen === b.dataset.g ? '' : b.dataset.g; render(); }
  else if (a === 'codex') { codexOpen = codexOpen === b.dataset.c ? '' : b.dataset.c; render(); }
  else if (a === 'how-close') hideHow();
  else if (a === 'how-guide') { howGuide = !howGuide; showHow(b.dataset.ex, true); }
  else if (a === 'free') { hideHow(); const id = b.dataset.ex, lv = S.profile.level, n = EX[id].hold ? [20, 40, 60][lv] : id === 'tgu' ? [2, 4, 6][lv] : [8, 12, 16][lv]; startRun([{ ex: id, sets: 1, n }], 'Свободная тренировка', false); }
  else if (a === 'skip-count') go();
  else if (a === 'skip-prep') { if (run && run.skipPrep) run.skipPrep(); }
  else if (a === 'cam-done') finishSet();
  else if (a === 'cam-plus') {
    if (!run || !run.counting || run.auto) return; const ex = EX[cur().ex];
    if (ex.hold) { if (run.camHeld == null) run.camHeld = run.c.held; run.manualHold = !run.manualHold; run.c.det = null; b.textContent = run.manualHold ? 'Пауза' : 'Старт таймера'; setHint(run.manualHold ? '' : 'Таймер на паузе'); }
    else { const c = run.c, now = performance.now(); c.combo = now - c.last < 4500 ? c.combo + 1 : 1; c.last = now; c.n++; c.man = (c.man || 0) + 1; onRep(); if (online && c.man === 1) setTimeout(() => setHint('Ручные нажатия не идут в рейтинг'), 60); }
  }
  else if (a === 'skip-rest') { clearInterval(run.cd); beginSet(); }
  else if (a === 'more-rest') run.restAdd(20);
  else if (a === 'cam-exit') { if (!run) return; clearInterval(run.cd); if (run.counting) commitSet(); finishRun(false); }
  else if (a === 'cam-close') closeCam();
  else if (a === 'cam-skin' || a === 'tg-skin') { S.set.skin = { '': 'm', m: 'f', f: '' }[skinOf()]; save(); if (skinOf()) skinLoad(skinOf()); if (a === 'tg-skin') render(); else camView(); }
  else if (a === 'cam-view') { const m = camMode(); S.set.fx = m === 'off'; S.set.vid = m !== 'raw'; save(); camView(); }
  else if (a === 'cam-flip') { facing = facing === 'user' ? 'environment' : 'user'; camStart().catch(() => { setHint('Вторая камера недоступна', true); }); }
  else if (a === 'body-sex') { S.set.body = b.dataset.v; save(); render(); }
  else if (a === 'tg-fx') { const m = camMode(); S.set.fx = m === 'off'; S.set.vid = m !== 'raw'; save(); render(); }
  else if (a === 'tg-voice') { S.set.voice = !S.set.voice; save(); render(); }
  else if (a === 'tour-next') { if (TOUR_STEPS[TOUR.i].last || TOUR.i >= TOUR_STEPS.length - 1) tourEnd(); else { TOUR.i++; tourShow(); } }
  else if (a === 'tour-skip') tourEnd();
  else if (a === 'frz-shop') shopOpen();
  else if (a === 'bk-now') { toast('Делаю копию базы…'); api('/api/admin/backup', { method: 'POST', body: {} }).then((r) => toast(r.sent ? 'Копия отправлена тебе в Telegram' : r.ok ? 'Копия сохранена на диске' : 'Не получилось', r.sent ? '' : 'Бот не смог отправить файл')).catch(() => toast('Не получилось сделать копию')); }
  else if (a === 'morn-go') mornGo();
  else if (a === 'kb-go') kbGo();
  else if (a === 'kb-w') { S.profile.kb = +b.dataset.w; save(); render(); }
  else if (a === 'du-new') { DU.err = ''; duelSheet(); loadDuels(true); }
  else if (a === 'du-pick') { DU.f.to = +b.dataset.id; duelSheet(); }
  else if (a === 'du-kind') { DU.f.kind = b.dataset.k; duelSheet(); }
  else if (a === 'du-ex') { DU.f.ex = b.dataset.k; duelSheet(); }
  else if (a === 'du-send') duelSend();
  else if (a === 'du-inv') duelInvite();
  else if (a === 'du-act') duelAct(+b.dataset.id, b.dataset.do);
  else if (a === 'du-go') duelGo(+b.dataset.id);
  else if (a === 'lv-share') { S.set.dshare = !S.set.dshare; save(); }
  else if (a === 'du-refresh') loadDuels(true);
  else if (a === 'du-open') { tab = 'rank'; render(); setTimeout(() => { const el = $('#duels'); if (el) el.scrollIntoView({ block: 'start' }); }, 60); }
  else if (a === 'morn-buy') mornBuy();
  else if (a === 'frz-buy') shopBuy(+b.dataset.n);
  else if (a === 'view-as') { if (!realOwner()) return; asUser = b.dataset.v == null ? false : b.dataset.v === '1'; try { localStorage.setItem(KEY + '.asuser', asUser ? '1' : '0'); } catch (e) {} RB.data = null; ADMIN = null; STATS.d = null; viewChip(); render(); toast(asUser ? 'Вид участника' : 'Вид владельца', asUser ? 'Так приложение видят остальные' : 'Вернулись все твои разделы'); }
  else if (a === 'tour-start') tourStart();
  else if (a === 'tg-music') { S.set.music = !musOn(); save(); if (musOn()) musPlay(0); else { musStop(); render(); } }
  else if (a === 'mus-next') musPlay(1);
  else if (a === 'mus-del') { const t = MUS.tracks[+b.dataset.i]; if (t && confirm('Убрать трек «' + t + '»?')) api('/api/music/' + encodeURIComponent(t), { method: 'DELETE' }).then((r) => { const was = MUS.audio && !MUS.audio.paused && MUS.tracks[MUS.i] === t; MUS.tracks = r.tracks; MUS.i = 0; if (was) { musStop(); musPlay(0); } render(); }).catch(() => { MUS.err = 'Не удалось убрать трек'; render(); }); }
  else if (a === 'tg-sound') { S.set.sound = !S.set.sound; save(); render(); }
  else if (a === 'edit') { F = null; $('#tabs').hidden = true; app.innerHTML = viewOnboard(); bindOnboard(); window.scrollTo(0, 0); }
  else if (a === 'cancel-edit') { F = null; render(); }
  else if (a === 'rb-per') { RB.period = b.dataset.v; RB.data = null; render(); }
  else if (a === 'st-open') { tab = 'rank'; render(); const go = () => { const el = $('#funnel'); if (el) el.scrollIntoView({ block: 'start' }); }; setTimeout(go, 60); setTimeout(go, 700); }
  else if (a === 'st-refresh') { STATS.acts = {}; loadStats(true); if (STATS.open) api('/api/admin/user?id=' + STATS.open).then((r) => { STATS.acts[STATS.open] = r.acts || []; render(); }).catch(() => {}); }
  else if (a === 'st-user') { const id = +b.dataset.id; STATS.open = STATS.open === id ? 0 : id; render(); if (STATS.open && !STATS.acts[id]) api('/api/admin/user?id=' + id).then((r) => { STATS.acts[id] = r.acts || []; render(); }).catch(() => { STATS.acts[id] = []; render(); }); }
  else if (a === 'hide') { api('/api/admin/hide', { method: 'POST', body: { id: +b.dataset.id, hidden: true } }).then(() => { RB.data = null; ADMIN = null; render(); }).catch(() => {}); }
  else if (a === 'unhide') { api('/api/admin/hide', { method: 'POST', body: { id: +b.dataset.id, hidden: false } }).then(() => { RB.data = null; ADMIN = null; render(); }).catch(() => {}); }
  else if (a === 'invite') share(INVITE_TEXT);
  else if (a === 'share-rank') { const d = RB.data, nm = (RB_EX.find((x) => x[0] === RB.ex) || [])[1] || '', per = { day: 'за сегодня', week: 'за неделю', month: 'за месяц', all: 'за всё время' }[RB.period]; if (d && d.me) share('Я на ' + d.me.rank + ' месте из ' + d.total + ' в Кузне. ' + nm + (RB.ex === 'streak' ? ': ' + d.me.v + ' дн. подряд' : ' ' + per + ': ' + fmtN(d.me.v)) + '. Попробуй обогнать.'); }
  else if (a === 'share-hero') { const L = lvlOf(S.xp); share('Мой прогресс в Кузне: уровень ' + L + ' («' + rankOf(L) + '»), ' + fmtN(S.xp) + ' XP, тренировок: ' + S.sessions + ', ударный режим: ' + S.streak.n + ' дн. Присоединяйся.'); }
  else if (a === 'share-run') { if (lastRun) share('Только что в Кузне: ' + (lastRun.reps ? lastRun.reps + ' повторений, ' : '') + '+' + fmtN(lastRun.xp) + ' XP за ' + lastRun.mins + ' мин (' + lastRun.title + '). Ударный режим: ' + S.streak.n + ' дн. Догоняй.'); }
  else if (a === 'reset') { if (b.dataset.sure) { S = blank(); outbox = []; outSave(); save(); if (online) api('/api/reset', { method: 'POST' }).catch(() => {}); F = null; RB.data = null; render(); } else { b.dataset.sure = 1; b.textContent = 'Точно? Нажми ещё раз'; } }
});
document.addEventListener('change', (e) => { if (e.target.id === 'mus-file') { const fl = Array.from(e.target.files || []); if (fl.length) musUpload(fl); return; } if (e.target.id === 'rb-ex') { RB.ex = e.target.value; if (RB.ex === 'streak') RB.period = 'week'; else if (RB.ex !== 'xp' && RB.period === 'all') RB.period = 'month'; RB.data = null; render(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && run && run.counting && run.manualHold) run.manualHold = false; });

/* ================= Запуск ================= */
load();
if (tg) { try { tg.ready(); tg.expand(); tg.setHeaderColor && tg.setHeaderColor('#12107A'); tg.setBackgroundColor && tg.setBackgroundColor('#12107A'); tg.disableVerticalSwipes && tg.disableVerticalSwipes(); tg.enableClosingConfirmation && tg.enableClosingConfirmation(); } catch (e) {} }
async function boot() {
  if (ME) render(); else app.innerHTML = '<div class="bootfx"><canvas class="dunes" data-dunes="1" aria-hidden="true"></canvas><img class="boot-logo" src="/logo-mark.png" alt="Кузня" width="120" height="120">' + frameFx(2, 'Активация кузни') + '</div>';
  const wasOwner = isOwner(), lm = mondayOf(Date.now() - 7 * 864e5), lw = dayKey(lm);
  let adopted = false;
  try {
    const r = await Promise.race([api('/api/me?lastFrom=' + lw + '&lastTo=' + dayKey(lm.getTime() + 6 * 864e5)), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 7000))]);
    online = true; BOT = r.bot || ''; setMe(r.me);
    if (r.state && r.state.v === 1 && (r.state.t || 0) > (S.t || 0) && !run) { S = Object.assign(blank(), r.state); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} adopted = true; }
    else if (S.t && (!r.state || S.t > (r.state.t || 0))) pushState();
    if (r.league && r.league.rank <= 3 && S.profile && !(S.league || {})[lw]) { S.league = S.league || {}; S.league[lw] = r.league.rank; const prize = [300, 200, 100][r.league.rank - 1]; toast('Лига недели: ' + r.league.rank + ' место', '+' + prize + ' XP'); logEvent({ kind: 'league' }); grant(prize, 'bonus'); adopted = true; }
    takeGifts(r.gifts); flush();
  } catch (e) { if (e.status === 503) ME = { owner: true, solo: true }; else if (!ME) ME = { owner: false }; }
  if (!run && (adopted || !$('#onb') || wasOwner !== isOwner())) render();
  if (online && !ME.solo && musOn() && MUS.tracks === null) musLoad();
  track('open'); viewChip();
  if (S.profile && S.set.tour === 0 && !$('#onb')) tourStart();
}
// Анимация входа: частицы собирают знак, затем заставка уезжает вверх, а экран приложения выезжает по частям
(function splash() {
  const sp = $('#splash'); if (!sp) return;
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches, quick = /[?&]nosplash/.test(location.search);
  let done = false;
  const out = () => { if (done) return; done = true; sp.classList.add('out'); document.body.classList.add('enter'); setTimeout(() => sp.remove(), calm ? 250 : 700); setTimeout(() => document.body.classList.remove('enter'), 1700); };
  if (quick) { done = true; sp.remove(); return; }
  sp.addEventListener('pointerdown', out);
  setTimeout(out, calm ? 700 : 3000);
})();
boot(); startDemos();
(() => { // столбцы «данных» на фоне: случайные служебные строки, смысла не несут
  const words = ['REP', 'SET', 'XP', 'POSE', 'KNEE', 'HIP', 'CORE', 'SYNC', 'LVL', 'CAM', 'OK', 'RUN'], rnd = (n) => Math.floor(Math.random() * n);
  const line = () => words[rnd(words.length)] + ' ' + rnd(256).toString(16).toUpperCase().padStart(2, '0') + ' ' + (rnd(9000) + 1000) + ' ' + words[rnd(words.length)];
  document.querySelectorAll('#bgfx .col').forEach((el) => { const half = Array.from({ length: 26 }, line).join('   '); el.textContent = half + '   ' + half; });
})();
setTimeout(() => { if (S.profile && !run) loadPose().catch(() => {}); }, 2500); // заранее греем счётчик
window.__kuznya = { startRun, drawSkin3, S3, drawSkin, grant, step, newCounter, draw, EX, buildProgram, plan, get S() { return S; } }; // для проверки логики
