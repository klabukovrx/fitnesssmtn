// Анимированные схемы упражнений: человечек из отрезков, вид сбоку.
// Координаты в поле 100 × 106 (y от -10 до 96), пол на y = 92.
// hd голова, sh плечо, hp таз, e/w локоть и кисть, k/a колено и стопа; 1 = ближняя сторона, 2 = дальняя.
const STAND = { hd: [50, 14], sh: [50, 26], hp: [50, 54], e1: [51, 40], w1: [52, 53], k1: [50, 73], a1: [50, 92] };
const P = (o) => Object.assign({}, STAND, o);
const HINGE = { hp: [40, 57], sh: [65, 44], hd: [76, 40], k1: [51, 74], a1: [49, 92] };
const PUSH = { a1: [14, 90], w1: [76, 92] };
const LYING = { hd: [15, 85], sh: [26, 87], hp: [53, 87] };

export const DEMOS = {
  squat: { f: [P({ e1: [59, 33], w1: [70, 30] }), P({ hp: [40, 70], sh: [50, 44], hd: [54, 33], k1: [60, 72], a1: [52, 92], e1: [61, 47], w1: [73, 44] })], hot: ['hp', 'k1', 'a1'] },
  goblet: { kb: 'w1', f: [P({ e1: [55, 40], w1: [57, 31] }), P({ hp: [40, 70], sh: [50, 44], hd: [54, 33], k1: [60, 72], a1: [52, 92], e1: [56, 57], w1: [58, 48] })], hot: ['hp', 'k1', 'a1'] },
  pushup: { f: [P(Object.assign({}, PUSH, { k1: [32, 84], hp: [50, 77], sh: [76, 66], hd: [86, 60], e1: [76, 79] })), P(Object.assign({}, PUSH, { k1: [32, 87], hp: [50, 84], sh: [76, 82], hd: [87, 78], e1: [64, 84] }))], hot: ['sh', 'e1', 'w1'] },
  swing: { kb: 'w1', f: [P(Object.assign({}, HINGE, { e1: [57, 53], w1: [46, 63] })), P({ e1: [62, 28], w1: [76, 28] })], hot: ['sh', 'hp', 'k1'] },
  deadlift: { kb: 'w1', f: [P(Object.assign({}, HINGE, { e1: [64, 58], w1: [63, 72] })), P({ e1: [51, 40], w1: [52, 54] })], hot: ['sh', 'hp', 'k1'] },
  lunge: { f: [P({ e1: [45, 39], w1: [51, 50] }), P({ hp: [50, 66], sh: [50, 38], hd: [50, 26], k1: [67, 72], a1: [66, 92], k2: [42, 86], a2: [24, 90], e1: [45, 51], w1: [52, 61] })], hot: ['hp', 'k1', 'a1'] },
  bridge: { f: [P(Object.assign({}, LYING, { k1: [68, 70], a1: [80, 91], e1: [38, 90], w1: [50, 91] })), P(Object.assign({}, LYING, { hp: [53, 71], k1: [70, 68], a1: [80, 91], e1: [38, 90], w1: [50, 91] }))], hot: ['sh', 'hp', 'k1'] },
  press: { kb: 'w1', f: [P({ e1: [58, 40], w1: [56, 28], e2: [49, 40], w2: [48, 53] }), P({ e1: [53, 12], w1: [54, -2], e2: [49, 40], w2: [48, 53] })], hot: ['sh', 'e1', 'w1'] },
  row: { kb: 'w1', f: [P(Object.assign({}, HINGE, { e1: [65, 59], w1: [65, 73], e2: [70, 56], w2: [62, 66] })), P(Object.assign({}, HINGE, { e1: [56, 43], w1: [63, 56], e2: [70, 56], w2: [62, 66] }))], hot: ['sh', 'e1', 'w1'] },
  plank: { hold: 1, f: [P({ a1: [14, 90], k1: [34, 84], hp: [52, 78], sh: [76, 72], hd: [87, 68], e1: [76, 90], w1: [88, 90] }), P({ a1: [14, 90], k1: [34, 83.4], hp: [52, 77], sh: [76, 71.5], hd: [87, 67.5], e1: [76, 90], w1: [88, 90] })], hot: ['sh', 'hp', 'a1'] },
  sideplank: { hold: 1, f: [P({ a1: [16, 90], k1: [34, 79], hp: [50, 68], sh: [74, 52], hd: [83, 44], e1: [74, 90], w1: [87, 90], e2: [73, 37], w2: [73, 22] }), P({ a1: [16, 90], k1: [34, 78], hp: [50, 66.5], sh: [74, 51.5], hd: [83, 43.5], e1: [74, 90], w1: [87, 90], e2: [73, 36.5], w2: [73, 21.5] })], hot: ['sh', 'hp', 'a1'] },
  vacuum: { hold: 1, f: [P({ sh: [53, 27], hd: [56, 15], hp: [48, 54], e1: [43, 41], w1: [47, 53], belly: [59, 43] }), P({ sh: [53, 27], hd: [56, 15], hp: [48, 54], e1: [43, 41], w1: [47, 53], belly: [47, 41] })], hot: [] },
  deadbug: { f: [P(Object.assign({}, LYING, { hp: [56, 87], e1: [27, 73], w1: [27, 60], e2: [29, 73], w2: [30, 60], k1: [56, 68], a1: [73, 68], k2: [58, 68], a2: [75, 68] })), P(Object.assign({}, LYING, { hp: [56, 87], e1: [15, 80], w1: [3, 80], e2: [29, 73], w2: [30, 60], k1: [56, 68], a1: [73, 68], k2: [74, 81], a2: [92, 82] }))], hot: [] },
  birddog: { f: [P({ hp: [36, 62], sh: [66, 62], hd: [78, 58], e1: [67, 76], w1: [67, 91], e2: [66, 76], w2: [65, 91], k1: [37, 91], a1: [19, 91], k2: [36, 91], a2: [18, 91] }), P({ hp: [36, 62], sh: [66, 62], hd: [78, 58], e1: [80, 60], w1: [94, 58], e2: [66, 76], w2: [65, 91], k1: [37, 91], a1: [19, 91], k2: [20, 62], a2: [3, 61] })], hot: [] },
  tgu: { kb: 'w1', f: [P(Object.assign({}, LYING, { hd: [16, 85], k1: [66, 72], a1: [76, 91], k2: [70, 89], a2: [88, 91], e1: [26, 73], w1: [26, 59], e2: [37, 90], w2: [47, 92] })), P({ hp: [50, 87], sh: [42, 60], hd: [40, 48], e1: [42, 46], w1: [42, 32], e2: [33, 74], w2: [28, 91], k1: [64, 72], a1: [74, 91], k2: [68, 89], a2: [86, 91] }), P({ e1: [52, 12], w1: [53, -2], e2: [49, 40], w2: [48, 53] })], hot: [] },
};

const KEYS = ['hd', 'sh', 'hp', 'e1', 'w1', 'e2', 'w2', 'k1', 'a1', 'k2', 'a2', 'belly'];
const FALL = { e2: 'e1', w2: 'w1', k2: 'k1', a2: 'a1' };
const get = (p, k) => p[k] || (FALL[k] ? p[FALL[k]] : null);
const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
function poseAt(d, ms) {
  const n = d.f.length - 1, seg = d.hold ? 1600 : 1100, pause = d.hold ? 0 : 320, cyc = 2 * n * (seg + pause);
  let t = ms % cyc, i = Math.floor(t / (seg + pause)), u = Math.min(1, (t - i * (seg + pause)) / seg);
  let a, b; if (i < n) { a = d.f[i]; b = d.f[i + 1]; } else { a = d.f[2 * n - i]; b = d.f[2 * n - i - 1]; }
  const e = ease(u), out = {};
  KEYS.forEach((k) => { const p = get(a, k), q = get(b, k); if (p && q) out[k] = [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e]; });
  return out;
}
const css = (name, fb) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;
let colors = null;
function draw(cv, id, ms) {
  const d = DEMOS[id]; if (!d) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), size = cv.clientWidth || 64, px = Math.round(size * dpr);
  if (cv.width !== px || cv.height !== px) { cv.width = px; cv.height = px; }
  colors = colors || { ink: css('--ink', '#F2F0EA'), dim: css('--muted', '#9499A8'), fire: css('--fire2', '#FFB02E'), line: css('--line', '#2E3240'), inner: css('--inner', '#35D0C2') };
  const g = cv.getContext('2d'), s = px / 106, X = (p) => (p[0] + 3) * s, Y = (p) => (p[1] + 10) * s, p = poseAt(d, ms);
  g.clearRect(0, 0, px, px); g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = colors.line; g.lineWidth = 1.2 * s; g.beginPath(); g.moveTo(4 * s, 103.5 * s); g.lineTo(102 * s, 103.5 * s); g.stroke();
  const seg = (keys, color, w) => { g.strokeStyle = color; g.lineWidth = w * s; g.beginPath(); keys.forEach((k, i) => (i ? g.lineTo(X(p[k]), Y(p[k])) : g.moveTo(X(p[k]), Y(p[k])))); g.stroke(); };
  const bell = (k) => { const x = X(p[k]), y = Y(p[k]); g.fillStyle = colors.fire; g.beginPath(); g.arc(x, y + 5.5 * s, 4.6 * s, 0, 7); g.fill(); g.strokeStyle = colors.fire; g.lineWidth = 1.6 * s; g.beginPath(); g.arc(x, y + 1.2 * s, 2.6 * s, Math.PI, 0); g.stroke(); };
  seg(['hp', 'k2', 'a2'], colors.dim, 3.6); seg(['sh', 'e2', 'w2'], colors.dim, 3.2);
  if (p.belly) { g.strokeStyle = colors.inner; g.lineWidth = 4.4 * s; g.beginPath(); g.moveTo(X(p.sh), Y(p.sh)); g.quadraticCurveTo(X(p.belly) * 2 - (X(p.sh) + X(p.hp)) / 2, Y(p.belly), X(p.hp), Y(p.hp)); g.stroke(); }
  seg(['sh', 'hp'], colors.ink, 5.2);
  seg(['hp', 'k1', 'a1'], colors.ink, 4.2); seg(['sh', 'e1', 'w1'], colors.ink, 3.6);
  g.fillStyle = colors.ink; g.beginPath(); g.arc(X(p.hd), Y(p.hd), 6.2 * s, 0, 7); g.fill();
  if (d.hot && d.hot.length) { seg(d.hot, colors.fire, 1.6); g.fillStyle = colors.fire; g.beginPath(); g.arc(X(p[d.hot[1]]), Y(p[d.hot[1]]), 2.6 * s, 0, 7); g.fill(); }
  if (d.kb) bell(d.kb);
}
// Баннер контракта: пиксельная картинка с растром. Узор и фигурки генерируются здесь, готовых изображений нет.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const TONES = { red: ['#FF2A1F', '#170404'], mag: ['#FF4FC3', '#17041A'], cyan: ['#2BD9FF', '#04101C'] };
function hash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
function drawBanner(cv, tick) {
  const W = 132, H = 44, ids = (cv.dataset.banner || '').split(',').filter((id) => DEMOS[id]), tone = TONES[cv.dataset.tone] || TONES.red;
  if (cv.width !== W) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), rnd = hash((cv.dataset.seed || cv.dataset.banner || 'x') + cv.dataset.tone);
  const waves = Array.from({ length: 5 }, () => [rnd() * .5 + .08, rnd() * .6 + .1, rnd() * 6.28, rnd() * 6.28]);
  const img = g.createImageData(W, H), px = img.data, A = hex(tone[0]).map((v) => v * .78), B = hex(tone[1]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const mx = x < W / 2 ? x : W - 1 - x; // орнамент зеркален по бокам
    let v = 0; waves.forEach((w) => { v += Math.sin(mx * w[0] + w[2]) * Math.cos(y * w[1] + w[3]); });
    v = v / 5 * .9 + .42 - (y > H * .4 && Math.abs(x - W / 2) < W * .34 ? .3 : 0);
    const on = v > (BAYER[(y & 3) * 4 + ((x + (tick & 1)) & 3)] + .5) / 16, c = on ? A : B, i = (y * W + x) * 4;
    px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
  }
  for (let k = 0; k < 5; k++) { const bx = Math.floor(rnd() * (W - 26)) + 4, by = Math.floor(rnd() * 10) + 3, bw = 8 + Math.floor(rnd() * 14); for (let x = 0; x < bw; x++) for (let y = 0; y < 2; y++) if (rnd() > .35) { const i = ((by + y * 2) * W + bx + x) * 4; px[i] = px[i + 1] = px[i + 2] = 245; } }
  g.putImageData(img, 0, 0);
  // ряд белых фигурок: позы упражнений контракта (у босса — «зубцы»)
  if (cv.dataset.plain) return;
  const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d'); o.strokeStyle = '#fff'; o.fillStyle = '#fff'; o.lineCap = 'square';
  const n = ids.length || 7, cell = Math.min(17, (W - 16) / n), x0 = (W - cell * n) / 2, y0 = H - cell - 3;
  o.fillRect(x0 - 2, y0 - 3, cell * n + 4, 1);
  for (let k = 0; k < n; k++) {
    if (!ids.length) { const hh = Math.round(cell * (.45 + rnd() * .5)); o.fillRect(Math.round(x0 + k * cell + cell * .3), y0 + Math.round(cell) - hh, Math.round(cell * .36), hh); continue; }
    const sc = cell / 106, X = (p) => x0 + k * cell + (p[0] + 3) * sc, Y = (p) => y0 + (p[1] + 10) * sc;
    const dm = DEMOS[ids[k]], p = poseAt(dm, dm.hold ? 0 : 1100 + ((tick + k) % 2) * 1420);
    o.lineWidth = 1.5; [['sh', 'hp'], ['hp', 'k1', 'a1'], ['sh', 'e1', 'w1'], ['hp', 'k2', 'a2']].forEach((ks) => { if (!ks.every((key) => p[key])) return; o.beginPath(); ks.forEach((key, i) => (i ? o.lineTo(X(p[key]), Y(p[key])) : o.moveTo(X(p[key]), Y(p[key])))); o.stroke(); });
    if (p.hd) o.fillRect(Math.round(X(p.hd)) - 1, Math.round(Y(p.hd)) - 1, 3, 3);
  }
  const fg = o.getImageData(0, 0, W, H).data, out = g.getImageData(0, 0, W, H);
  for (let i = 0; i < fg.length; i += 4) if (fg[i + 3] > 90) { out.data[i] = out.data[i + 1] = out.data[i + 2] = 245; }
  g.putImageData(out, 0, 0);
}
// Падающие пиксельные «капли» для зелёного экрана загрузки
const drops = [];
function drawRain(cv, t) {
  const W = 96, H = 44; if (cv.width !== W) { cv.width = W; cv.height = H; }
  if (!drops.length) { const r = hash('rain'); for (let i = 0; i < 70; i++) drops.push([Math.floor(r() * W / 3) * 3, r() * H, 4 + r() * 9, Math.floor(r() * 3)]); }
  const g = cv.getContext('2d'); g.fillStyle = '#041204'; g.fillRect(0, 0, W, H);
  drops.forEach((d, i) => { const y = Math.floor((d[1] + t / 1000 * d[2]) % (H + 6)) - 4; g.fillStyle = i % 5 ? '#3DF04A' : '#1E8A28'; g.fillRect(d[0], y, 2, 3); if (d[3] === 1) g.fillRect(d[0] - 1, y, 4, 1); if (d[3] === 2) g.fillRect(d[0] - 1, y + 2, 2, 1); });
}
// «Перелёт» перед подходом: синее пиксельное поле, зелёные линии-маршруты, белые крестики
let warp = null;
function drawWarp(cv, t) {
  const W = 90, H = 160; if (cv.width !== W) { cv.width = W; cv.height = H; }
  if (!warp) { const r = hash('warp'); warp = { cols: Array.from({ length: W }, () => [r(), r() * H, .4 + r() * 1.6]), lines: Array.from({ length: 6 }, (_, i) => [8 + i * 15 + r() * 4, 3 + r() * 9, .015 + r() * .03, r() * 6.28, r() > .5]) }; }
  const g = cv.getContext('2d'), s = t / 1000; g.fillStyle = '#04040F'; g.fillRect(0, 0, W, H);
  warp.cols.forEach((c, x) => { if (c[0] < .22) return; for (let k = 0; k < 14; k++) { const y = Math.floor((c[1] + k * 23 * c[2] + s * 26 * c[2]) % H); g.fillStyle = (x + k) % 3 ? '#1418C8' : '#2A34FF'; g.globalAlpha = .35 + c[0] * .6; g.fillRect(x, y, 1, 2 + (k % 3) * 2); } });
  g.globalAlpha = 1; g.fillStyle = '#5CFF2E';
  warp.lines.forEach((l) => { let px = 0; for (let y = 0; y < H; y++) { const x = Math.round(l[0] + Math.sin(y * l[2] + l[3] + s * .5) * l[1] * (l[4] ? 1 : .15)); g.fillRect(x, y, 1, 1); if (px && Math.abs(x - px) > 1) g.fillRect(Math.min(x, px), y, Math.abs(x - px), 1); px = x; }
    const ay = H - 8 - Math.floor((s * 30 + l[3] * 40) % 1) , ax = Math.round(l[0] + Math.sin(ay * l[2] + l[3] + s * .5) * l[1] * (l[4] ? 1 : .15)); g.fillRect(ax - 1, ay + 1, 3, 1); g.fillRect(ax - 2, ay + 2, 5, 1); g.fillRect(ax - 2, ay + 3, 1, 1); g.fillRect(ax + 2, ay + 3, 1, 1); });
  g.fillStyle = '#F2F2EE'; [26, 63].forEach((x) => { for (let k = 0; k < 6; k++) { const y = Math.floor((k * 30 + s * 30) % (H + 6)) - 3; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } });
}
// Заставка: серое море, остров-кузня с оранжевыми огнями. Всё рисуется здесь, готовых картинок нет.
let sea = null;
function drawSea(cv, t) {
  const W = 168, H = 72, hz = 28; if (cv.width !== W) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), s = t / 1000;
  if (!sea) { const r = hash('sea'); sea = { cl: Array.from({ length: 46 }, () => [r() * W, r() * (hz - 2), 6 + r() * 26, r()]), bl: [], rk: [] };
    for (let i = 0; i < 26; i++) { const w = 3 + Math.floor(r() * 7), h = 3 + Math.floor(r() * 14), x = 66 + Math.floor(r() * 30), y = hz - 2 - h - Math.floor(r() * 10); sea.bl.push([x, Math.max(1, y), w, h, r() < .34 ? '#F2551E' : ['#E9E9E6', '#BDBDBA', '#8C8C8A', '#5E5E5C'][Math.floor(r() * 4)]]); }
    for (let i = 0; i < 40; i++) { const x = 44 + r() * 84, d = Math.abs(x - 86) / 44, h = 2 + (1 - d) * 9 * r(); sea.rk.push([Math.floor(x), hz - Math.floor(h), 3 + Math.floor(r() * 6), Math.ceil(h), r() < .5 ? '#2C2C2E' : '#474749']); } }
  const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#2E2E31'); sky.addColorStop(1, '#6A6A6E'); g.fillStyle = sky; g.fillRect(0, 0, W, hz);
  sea.cl.forEach((c) => { g.fillStyle = c[3] > .5 ? 'rgba(160,160,165,.35)' : 'rgba(20,20,22,.4)'; g.fillRect(Math.floor((c[0] + s * (1 + c[3] * 2)) % (W + 30)) - 30, Math.floor(c[1]), Math.floor(c[2]), 1 + Math.floor(c[3] * 2)); });
  sea.rk.forEach((b) => { g.fillStyle = b[4]; g.fillRect(b[0], b[1], b[2], b[3]); });
  sea.bl.forEach((b, i) => { g.fillStyle = b[4]; g.fillRect(b[0], b[1], b[2], b[3]); if (b[4] === '#F2551E' && Math.floor(s * 2 + i) % 5 === 0) { g.fillStyle = '#FFB08A'; g.fillRect(b[0], b[1], b[2], 1); } });
  g.fillStyle = '#1D1D1F'; for (let i = 0; i < 5; i++) g.fillRect(72 + i * 4, hz - 12, 1, 9);
  g.fillStyle = '#19191B'; g.fillRect(0, hz, W, H - hz);
  for (let y = hz; y < H; y++) { const d = (y - hz) / (H - hz), step = 2 + d * 9, ph = s * (4 + d * 22); for (let x = -12; x < W + 12; x += step) { const xx = x + Math.sin(y * .9 + x * .3) * step * .5 + ((ph + y * 3.7) % step), v = Math.sin(x * 1.7 + y * 2.3 + s * 2) * .5 + .5; if (v > .38) { const c = Math.floor(70 + v * 150 * (.45 + d * .55)); g.fillStyle = 'rgb(' + c + ',' + c + ',' + (c + 4) + ')'; g.fillRect(Math.floor(xx), y, Math.max(1, Math.floor(step * (.3 + v * .4))), 1); } } }
}
// Крупинки, собирающиеся в гребни: фон экрана запуска
let grains = null, logoPts = null, logoAsk = false;
// Точки логотипа: берём светлые пиксели картинки, из них частицы и соберут кольцо
function loadLogoPts() {
  if (logoAsk) return; logoAsk = true;
  const im = new Image(); im.onload = () => { try { const n = 132, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.drawImage(im, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, r = hash('logo'), out = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, l = (d[o] + d[o + 1] + d[o + 2]) / 3; if (l > 70 && r() < .25 + l / 340) out.push([x / n - .5, y / n - .5, l, r() < .05 ? 1 : 0, r(), r()]); }
    logoPts = out; } catch (e) { logoPts = []; } };
  im.onerror = () => { logoPts = []; }; im.src = '/logo-pts.png';
}
function drawDunes(cv, t) {
  const W = 300, H = 600; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  if (!grains) { const r = hash('dunes'); grains = Array.from({ length: 16000 }, () => [r() * 150, r() * 300, r(), r()]); }
  loadLogoPts(); if (cv._t0 == null) cv._t0 = t;
  const g = cv.getContext('2d'), s = t / 1000, age = (t - cv._t0) / 1000; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const img = g.getImageData(0, 0, W, H), px = img.data;
  const put = (o, c, w, org) => { if (org) { px[o] = Math.min(255, px[o] + 150 * w); px[o + 1] = Math.min(255, px[o + 1] + 232 * w); px[o + 2] = Math.min(255, px[o + 2] + 255 * w); } else { px[o] = Math.min(255, px[o] + c * w); px[o + 1] = Math.min(255, px[o + 1] + c * w); px[o + 2] = Math.min(255, px[o + 2] + (c + 6) * w); } };
  // крупинки-дюны: плавно плывут вбок, каждая — квадратик 2×2 с мягким краем
  for (let i = 0; i < grains.length; i++) { const p = grains[i], y = p[1]; const x = (p[0] + s * (2 + p[3] * 4)) % 150;
    let dens = .015; for (let k = 0; k < 5; k++) { const ry = 30 + k * 58 + Math.sin(x * .035 + k * 1.9 + s * .18) * 22 + Math.sin(x * .09 + k + s * .1) * 7, dy = y - ry; dens += dy > 0 ? Math.exp(-dy / 20) * 1.1 : Math.exp(dy / 2.5) * 1.1; }
    const vis = Math.max(0, Math.min(1, (dens - p[2]) * 18 + 1)); if (vis <= 0) continue;
    const tw = .55 + .45 * Math.sin(s * 2.4 + p[3] * 40), c = (120 + 135 * tw * p[3]) * vis, X = x * 2, x0 = Math.floor(X), fx = X - x0, org = p[3] > .988;
    for (let r2 = 0; r2 < 2; r2++) { const row = (Math.floor(y) * 2 + r2) * W; put((row + x0) * 4, c, 1 - fx, org); put((row + (x0 + 1) % W) * 4, c, 1, org); put((row + (x0 + 2) % W) * 4, c, fx, org); } }
  // частицы слетаются в кольцо логотипа, затем уступают место чёткой картинке
  if (logoPts && logoPts.length && cv.clientWidth) { const sx = W / cv.clientWidth, sy = H / cv.clientHeight, cxp = W / 2, cyp = (cv.clientHeight * .1 + 75) * sy, szx = 150 * sx, szy = 150 * sy, fade = Math.max(0, Math.min(1, 1 - (age - 2.0) / .7));
    if (fade > 0) for (let i = 0; i < logoPts.length; i++) { const q = logoPts[i], k = Math.max(0, Math.min(1, (age - .15 - q[4] * .55) / 1.15)), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const tx = cxp + q[0] * szx, ty = cyp + q[1] * szy, a0 = q[5] * 6.283, rad = (.45 + q[4] * .75) * H * .5, bx = cxp + Math.cos(a0) * rad * .8, by = cyp + H * .22 + Math.sin(a0) * rad * .6;
      const sw = (1 - e) * 34 * Math.sin(k * 5 + q[5] * 6), x = bx + (tx - bx) * e + Math.cos(a0 + 1.6) * sw, y = by + (ty - by) * e + Math.sin(a0 + 1.6) * sw;
      if (x < 0 || x >= W - 1 || y < 0 || y >= H - 1) continue;
      const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, c = q[2] * (.55 + .45 * e) * fade * (.85 + .15 * Math.sin(s * 5 + q[5] * 30)), o = (y0 * W + x0) * 4;
      put(o, c, (1 - fx) * (1 - fy), q[3]); put(o + 4, c, fx * (1 - fy), q[3]); put(o + W * 4, c, (1 - fx) * fy, q[3]); put(o + W * 4 + 4, c, fx * fy, q[3]); } }
  g.putImageData(img, 0, 0);
}
// Слоистый рельеф из изолиний: шапка рейтинга
function drawStrata(cv, t) {
  const W = 168, H = 72; if (cv.width !== W) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), s = t / 1000, img = g.createImageData(W, H), px = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x * .022 + s * .02, v = y * .034;
    const wx = u + Math.sin(v * 1.9 + s * .08) * .55 + Math.sin(u * .7 + v * 2.6) * .3, wy = v + Math.sin(u * 1.5 - s * .05) * .45;
    const h = Math.sin(wx * 1.3) * Math.cos(wy * 1.6) + .45 * Math.sin(wx * 2.1 + wy * 1.7);
    const f = h * 6 - Math.floor(h * 6), line = f < .3 ? 1 - f / .3 : 0;
    const lit = .5 + .5 * Math.sin(wx * 1.6 + wy * .7 + 1), dark = Math.max(0, Math.sin(u * .9 + v * 1.1 + 2));
    let c = (18 + 30 * lit + 150 * line * (.35 + .65 * lit)) * (1 - .45 * dark);
    if (((x ^ y) & 1) && c < 50) c *= .8;
    const o = (y * W + x) * 4; px[o] = c; px[o + 1] = c; px[o + 2] = c + 5; px[o + 3] = 255; }
  g.putImageData(img, 0, 0);
  g.fillStyle = '#F2F2EE'; [[38, 24], [36, 40]].forEach((m, i) => { if (Math.floor(s * 1.5 + i) % 4) { g.fillRect(m[0], m[1], 1, 5); g.fillRect(m[0] + (i ? 0 : -2), m[1] + (i ? 0 : 0), 3, 1); } });
}
// Сцена босса: серый зал, световая плита, идол-гиря с оранжевым ядром и кабелями
function drawStage(cv, t) {
  const W = 168, H = 56, fl = 46; if (cv.width !== W) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), s = t / 1000, hp = Math.max(0, Math.min(1, +cv.dataset.hp || 0)), r = hash(cv.dataset.seed || 'boss');
  const bg = g.createLinearGradient(0, 0, 0, fl); bg.addColorStop(0, '#4A4A4D'); bg.addColorStop(1, '#8E8E92'); g.fillStyle = bg; g.fillRect(0, 0, W, fl);
  // световая плита и её сияние
  const gl = g.createRadialGradient(84, 12, 4, 84, 12, 70); gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, fl);
  g.fillStyle = '#F4F4F2'; g.fillRect(40, 3, 100, 9); g.fillRect(104, 22, 36, 7); g.fillStyle = 'rgba(244,244,242,.5)'; g.beginPath(); g.moveTo(84, 12); g.lineTo(104, 22); g.lineTo(104, 29); g.lineTo(70, 12); g.fill();
  // дымка
  for (let i = 0; i < 40; i++) { const x = (r() * (W + 40) + s * (2 + r() * 3)) % (W + 40) - 20, y = 14 + r() * 30; g.fillStyle = r() > .5 ? 'rgba(210,210,214,.16)' : 'rgba(40,40,44,.14)'; g.fillRect(Math.floor(x), Math.floor(y), 8 + Math.floor(r() * 22), 1 + Math.floor(r() * 2)); }
  // пол и подиум
  g.fillStyle = '#C9C9CC'; g.fillRect(0, fl, W, 2); g.fillStyle = '#18181A'; g.fillRect(0, fl + 2, W, H - fl - 2);
  // стопка блинов слева с двумя огнями
  for (let i = 0; i < 5; i++) { const w = 34 - i * 4, c = 44 + i * 9; g.fillStyle = 'rgb(' + c + ',' + c + ',' + (c + 3) + ')'; g.fillRect(34 - w / 2, fl - 4 - i * 4, w, 4); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(34 - w / 2, fl - 1 - i * 4, w, 1); }
  if (hp > 0 && Math.floor(s * 1.2) % 6) { g.fillStyle = '#FFFFFF'; g.fillRect(29, fl - 15, 2, 2); g.fillRect(37, fl - 15, 2, 2); }
  // идол: гиря
  const cx = 88, cy = 31, R = 14;
  g.strokeStyle = '#1E1E20'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy - R - 1, 6, Math.PI, 0); g.stroke();
  g.fillStyle = '#232325'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.fillRect(cx - 9, fl - 3, 18, 3);
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * (R - 1), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; g.fillStyle = x < cx - 3 ? 'rgba(120,120,124,.5)' : 'rgba(0,0,0,.4)'; g.fillRect(Math.floor(x), Math.floor(y), 1, 1); }
  // оранжевое ядро: сколько осталось сил у босса
  const ch = 18, fill = Math.round(ch * hp), pulse = .8 + .2 * Math.sin(s * 3);
  g.fillStyle = '#0C0C0D'; g.fillRect(cx - 4, cy - 9, 8, ch);
  if (fill) { g.fillStyle = 'rgba(242,85,30,' + pulse + ')'; g.fillRect(cx - 4, cy - 9 + ch - fill, 8, fill); g.fillStyle = '#FFB08A'; g.fillRect(cx - 4, cy - 9 + ch - fill, 8, 1); g.fillStyle = '#3A1206'; g.fillRect(cx - 1, cy + 5, 2, 2); if (fill > 9) g.fillRect(cx - 1, cy - 2, 2, 2); }
  g.fillStyle = '#E8E8E4'; [[-7, -11], [6, -11], [-7, 10], [6, 10]].forEach((m) => g.fillRect(cx + m[0], cy + m[1], 1, 1));
  // кабели
  g.strokeStyle = '#0E0E10'; g.lineWidth = 1.2; [[-12, 52, 70], [-10, 20, 56], [12, 124, 108], [10, 150, 122]].forEach((c) => { g.beginPath(); g.moveTo(cx + c[0], cy - 6); g.quadraticCurveTo(c[2], cy - 26, c[1], fl); g.stroke(); });
  g.fillStyle = '#0E0E10'; g.fillRect(20, fl - 1, 132, 1);
}
// Тело из плотной сетки: силуэт задан профилями ширины, линии светлеют и темнеют по форме
const crv = (pts) => (y) => { let i = 0; while (i < pts.length - 2 && y > pts[i + 1][0]) i++; const p1 = pts[i], p2 = pts[i + 1], p0 = pts[i - 1] || p1, p3 = pts[i + 2] || p2, t = Math.max(0, Math.min(1, (y - p1[0]) / (p2[0] - p1[0]))), t2 = t * t, t3 = t2 * t;
  return .5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3); };
const G = (x, c, w) => Math.exp(-((x - c) / w) * ((x - c) / w));
function drawBody(cv) {
  const key = cv.dataset.body; if (cv._k === key) return; cv._k = key;
  const SC = 3, W = 200, H = 330; cv.width = W * SC; cv.height = H * SC;
  const g = cv.getContext('2d'); g.setTransform(SC, 0, 0, SC, 0, 0); g.clearRect(0, 0, W, H);
  const M = key[0] === 'm', lv = {}, sh = {}; key.slice(2).split(',').forEach((x) => { const a = x.split(':'); lv[a[0]] = +a[1]; sh[a[0]] = a[2] === '1'; });
  const haze = g.createRadialGradient(118, 232, 6, 118, 232, 110); haze.addColorStop(0, 'rgba(196,138,78,.26)'); haze.addColorStop(1, 'rgba(196,138,78,0)'); g.fillStyle = haze; g.fillRect(0, 0, W, H);
  g.lineWidth = .34; g.lineCap = 'round';
  const light = (f) => { const z = Math.sqrt(Math.max(0, 1 - f * f)); return .1 + .9 * Math.pow(Math.max(0, f * -.55 + z * .84), 1.8) + .85 * f * f * f * f; };
  const part = (P) => {
    const grp = (y) => (typeof P.g === 'function' ? P.g(y) : P.g), base = (y) => { const q = grp(y); if (!q) return [.8, '236,238,250', 1.5]; const k = lv[q] || 0, on = sh[q]; return [on ? .7 + k * .3 : .13, q === 'core' || q === 'stab' ? '214,244,255' : '240,241,252', 1.9 - k * .7]; };
    const pt = (f, y) => { const w = Math.max(.2, P.w(y)); return [P.cx(y) + w * f, y + P.bow * w * Math.sqrt(Math.max(0, 1 - f * f)) + (P.dy ? P.dy(f, y) : 0)]; };
    const seg = (a, b, f, y) => { const B = base(y), al = Math.min(1, B[0] * light(f) * (P.sh ? P.sh(f, y) : 1)); if (al < .03) return; g.strokeStyle = 'rgba(' + B[1] + ',' + al.toFixed(3) + ')'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
    const N = P.n || 14;
    for (let y = P.y0; y <= P.y1; y += base(y)[2]) { let prev = pt(-1, y); for (let i = 1; i <= N; i++) { const f = Math.sin((i / N - .5) * Math.PI), fm = Math.sin(((i - .5) / N - .5) * Math.PI), cur = pt(f, y); seg(prev, cur, fm, y); prev = cur; } }
    const nl = P.nl || 12;
    for (let j = 0; j <= nl; j++) { const f = Math.sin((j / nl - .5) * Math.PI); let prev = pt(f, P.y0); for (let y = P.y0 + 1.5; y <= P.y1 + .01; y += 1.5) { const cur = pt(f, y); seg(prev, cur, f, y - .75); prev = cur; } }
  };
  const C = (v) => () => v, K = M ? 1 : .55;
  // мышца — светлый бугор [где по ширине, где по высоте, ширина, высота, сила]; складки — тёмные линии
  const bel = (L, f, y) => { let v = 0; for (let i = 0; i < L.length; i++) { const b = L[i]; v += b[4] * G(f, b[0], b[2]) * G(y, b[1], b[3]); } return v; };
  const rng = (y, a, b) => (y > a && y < b ? 1 : 0);
  // туловище
  const TB = (M ? [[.42, 80, .27, 8, 1], [.2, 110, .13, 4, .6], [.2, 122, .13, 4, .6], [.2, 134, .13, 4, .55], [.17, 148, .14, 6, .4], [.74, 128, .14, 14, .5], [.7, 100, .08, 2.2, .45], [.73, 106.5, .08, 2.2, .45], [.76, 113, .08, 2.2, .4], [.32, 58.5, .25, 3, .5], [.72, 158, .2, 6, .35]]
    : [[.42, 86, .25, 8.5, .9], [.2, 112, .14, 5, .28], [.2, 126, .14, 5, .28], [.17, 142, .15, 7, .25], [.72, 128, .15, 14, .25], [.3, 58.5, .25, 3, .35], [.7, 166, .25, 11, .4]]);
  part({ g: (y) => (y < 104 ? 'push' : y < 150 ? 'core' : 'stab'), y0: 55, y1: 186, n: 34, nl: 44, bow: .2, cx: C(100),
    w: crv(M ? [[55, 10.5], [58, 27], [62, 36], [70, 38], [80, 36.5], [92, 33.5], [108, 30], [124, 27.5], [138, 26.5], [152, 27.5], [166, 28.5], [178, 28], [186, 25]] : [[55, 9], [58, 24], [62, 32], [70, 33.5], [80, 31], [90, 28.5], [108, 24.5], [122, 22.5], [136, 24.5], [152, 29], [166, 31.5], [178, 31], [186, 27]]),
    dy: (f, y) => 1.9 * bel(TB, Math.abs(f), y),
    sh: (f, y) => { const a = Math.abs(f); let m = 1 + bel(TB, a, y);
      m *= 1 - .8 * G(f, 0, .035) * rng(y, 60, 178);                                   // срединная линия
      m *= 1 - (M ? .85 : .6) * G(y, (M ? 95 : 96) + 5 * (a - .42) * (a - .42) * 4, 2.2) * (a < .86 ? 1 : 0); // нижний край груди
      m *= 1 - .5 * G(a, .87, .05) * rng(y, 62, 92);                                  // борозда между грудью и плечом
      m *= 1 + .8 * G(y, 61.5 + 3.5 * a, 1.3) * (a > .08 ? 1 : 0);                    // ключицы
      m *= 1 - .6 * G(y, 61, 2.2) * G(f, 0, .09);                                     // ярёмная ямка
      m *= 1 - .45 * K * G(y, 99 + a * 30, 2) * (a < .48 ? 1 : 0) * rng(y, 98, 116);  // рёберная дуга
      [116, 128, 140].forEach((c) => { m *= 1 - .6 * K * G(y, c, 1.5) * (a < .42 ? 1 : 0); }); // перемычки пресса
      m *= 1 - .55 * K * G(a, .43, .045) * rng(y, 104, 150);                          // края пресса
      m *= 1 - .7 * G(y, 143, 1.8) * G(f, 0, .055);                                   // пупок
      m *= 1 - .65 * G(y, 152 + (1 - a) * 26, 2.4) * rng(y, 148, 186);                // паховые складки
      m *= 1 + .5 * G(y, 153, 2.5) * G(a, .8, .12);                                   // гребень таза
      return m; } });
  // голова: лоб, надбровья, глазницы, нос, скулы, губы, подбородок, уши
  const HB = [[0, 14, .6, 5, .3], [.42, 22.3, .3, 1.2, .6], [.56, 29.5, .2, 3, .5], [0, 27, .07, 5, .8], [0, 32.2, .13, 1.5, .7], [0, 42, .26, 2.4, .5], [0, 37.4, .2, .9, .35]];
  const hw = crv(M ? [[5, 1], [8, 9.6], [15, 14.2], [25, 14.6], [33, 13.8], [39, 11.6], [45, 8]] : [[5, 1], [8, 9], [15, 13.6], [25, 14], [33, 12.6], [39, 9.8], [45, 6.4]]);
  part({ g: '', y0: 5, y1: 45, n: 26, nl: 30, bow: .16, cx: C(100), w: (y) => hw(y) + .9 * G(y, 27, 3),
    dy: (f, y) => .8 * bel(HB, Math.abs(f), y),
    sh: (f, y) => { const a = Math.abs(f); let m = 1 + bel(HB, a, y);
      m *= 1 - .85 * G(a, .4, .17) * G(y, 25.6, 1.7);          // глазницы
      m *= 1 + .9 * G(a, .4, .09) * G(y, 25.8, .6);            // блик глаза
      m *= 1 - .6 * G(a, .17, .05) * G(y, 32.6, 1);            // ноздри
      m *= 1 - .7 * G(y, 36.4, .7) * (a < .3 ? 1 : 0);         // линия рта
      m *= 1 - .45 * G(y, 39.4, .9) * (a < .2 ? 1 : 0);        // под губой
      m *= 1 - .4 * G(a, .3 + (y - 30) * .02, .05) * rng(y, 31, 37); // носогубные
      m *= 1 - .5 * G(a, .9, .06) * rng(y, 23, 31);            // перед ухом
      return m; } });
  // шея: кивательные мышцы, кадык, трапеции
  part({ g: '', y0: 43, y1: 57, n: 16, nl: 16, bow: .25, cx: C(100), w: crv(M ? [[43, 8], [50, 8], [57, 11.5]] : [[43, 6.4], [50, 6.1], [57, 8.6]]),
    sh: (f, y) => { const a = Math.abs(f), v = .78 - (y - 43) / 14 * .62; return (1 + .8 * G(a, v, .11)) * (1 - .55 * G(a, v - .22, .08)) * (1 + (M ? .6 : .2) * G(f, 0, .12) * G(y, 49, 2.2)) * (1 - .5 * G(a, .95, .08)); } });
  [-1, 1].forEach((m) => {
    const ax = crv(M ? [[57, 35.5], [90, 42.5], [122, 46], [150, 48.5], [186, 51.5], [208, 53.5]] : [[57, 31.5], [90, 38], [122, 41.5], [150, 44.5], [186, 48], [208, 50]]), lx = crv(M ? [[172, 14.6], [210, 15.6], [250, 15], [290, 14.6], [324, 14.2]] : [[172, 16], [210, 16.6], [250, 15.6], [290, 15], [324, 14.4]]);
    // рука: дельта, бицепс, трицепс, мышцы предплечья, запястье, костяшки, пальцы (o > 0 — наружная сторона)
    const AB = [[.1, 70, .6, 8, .7 * K + .2], [-.25, 97, .34, 11, .8 * K], [.62, 99, .24, 12, .5 * K], [.38, 134, .3, 10, .65 * K], [-.42, 139, .27, 11, .5 * K], [0, 196.5, .7, 1, .5]];
    part({ g: (y) => (y < 186 ? 'pull' : ''), y0: 57.5, y1: 208, n: 16, nl: 18, bow: .3, cx: (y) => 100 + m * ax(y), w: crv(M ? [[57, .4], [59, 6.8], [63, 10.8], [72, 12], [88, 10], [102, 9.8], [120, 7.4], [130, 8.8], [150, 7.3], [176, 5], [186, 6.1], [198, 5.3], [208, 1.8]] : [[57, .4], [59, 5.5], [63, 8.6], [72, 9.6], [90, 7.6], [108, 7], [120, 6], [130, 7.1], [150, 6], [176, 4.2], [186, 5.3], [198, 4.6], [208, 1.6]]),
      dy: (f, y) => 1.1 * bel(AB, f * m, y),
      sh: (f, y) => { const o = f * m; let v = 1 + bel(AB, o, y);
        v *= 1 - .55 * G(y, 83 + o * 4, 1.6);                              // нижний край дельты
        v *= 1 - .5 * K * G(o, .25, .07) * rng(y, 86, 115);                // между бицепсом и трицепсом
        v *= 1 - .5 * G(y, 121 - o * 1.5, 1.8);                            // локтевой сгиб
        v *= 1 - .4 * K * G(o, 0, .06) * rng(y, 127, 172);                 // борозда предплечья
        v *= 1 - .45 * G(y, 179, 1.3);                                     // запястье
        [-.5, 0, .5].forEach((c) => { v *= 1 - .85 * G(o, c, .08) * rng(y, 198, 209); }); // пальцы
        return v; } });
    // большой палец
    part({ g: '', y0: 184, y1: 200, n: 6, nl: 5, bow: .3, cx: (y) => 100 + m * (ax(y) - 5 - (y - 184) * .22), w: crv([[184, .5], [188, 2.3], [195, 2], [200, .6]]), sh: (f, y) => 1 - .4 * G(y, 192, 1) });
    // нога: четырёхглавая, «капля» над коленом, приводящие, надколенник, икры, большеберцовая, лодыжки, пальцы
    const LB = [[.05, 206, .3, 22, .65 * K + .1], [.62, 212, .22, 20, .55 * K], [-.5, 234, .22, 7, .75 * K], [-.66, 196, .2, 14, .3], [0, 246, .32, 4, .9], [-.46, 271, .25, 11, .65 * K + .1], [.5, 266, .22, 10, .5 * K], [.2, 286, .14, 16, .35], [.82, 311, .15, 2.4, .6], [-.82, 309.5, .15, 2.4, .6], [0, 319, .5, 2.5, .3]];
    const lw = crv(M ? [[172, 12.5], [182, 14.2], [200, 14.2], [225, 12.4], [246, 10.3], [254, 10], [270, 11.8], [290, 8.7], [308, 6.1], [316, 6.5], [325, 8.2]] : [[172, 13], [182, 15.6], [200, 15], [225, 12.5], [246, 9.9], [254, 9.6], [270, 10.8], [290, 8], [308, 5.6], [316, 6], [325, 7.6]]);
    part({ g: 'legs', y0: 172, y1: 325, n: 22, nl: 26, bow: .22, cx: (y) => 100 + m * (lx(y) - .9 * G(y, 271, 11) + .5 * G(y, 266, 9)), w: lw,
      dy: (f, y) => 1.1 * bel(LB, f * m, y) + 1.2 * Math.sin((y - 246) / 4) * G(y, 246, 7) * G(f, 0, .6),
      sh: (f, y) => { const o = f * m; let v = 1 + bel(LB, o, y);
        v *= 1 - .45 * G(o, .75 - (y - 178) / 58 * 1.35, .07) * rng(y, 178, 238);   // портняжная мышца
        v *= 1 - .4 * K * G(o, .34, .05) * rng(y, 194, 236);                        // борозды четырёхглавой
        v *= 1 - .4 * K * G(o, -.24, .05) * rng(y, 200, 232);
        v *= 1 - .45 * G(y, 240, 1.5) * (Math.abs(o) < .6 ? 1 : 0);                 // над и под коленом
        v *= 1 - .45 * G(y, 252.5, 1.5) * (Math.abs(o) < .6 ? 1 : 0);
        v *= 1 + .6 * G(o, -.06, .05) * rng(y, 256, 306);                           // гребень голени
        v *= 1 - .4 * G(o, -.22, .05) * rng(y, 258, 296);                           // край икры
        v *= 1 - .45 * G(y, 314.5, 1.2);                                            // подъём стопы
        [-.6, -.2, .2, .6].forEach((c) => { v *= 1 - .8 * G(o, c, .07) * rng(y, 320.5, 326); }); // пальцы ног
        return v; } });
  });
  // свет как на старой картине: тёплый луч слева сверху, правая сторона уходит в тень
  g.globalCompositeOperation = 'source-atop';
  const lg = g.createLinearGradient(40, 20, 165, 150); lg.addColorStop(0, 'rgba(255,190,96,.7)'); lg.addColorStop(.45, 'rgba(255,196,110,.15)'); lg.addColorStop(.62, 'rgba(8,5,3,.35)'); lg.addColorStop(1, 'rgba(8,5,3,.8)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
}
// Крылья из перьев и круг с квадратом позади фигуры: перо открывается за каждый уровень
function drawWings(cv) {
  const key = cv.dataset.wings; if (cv._k === key) return; cv._k = key;
  const SC = 3, W = 300, H = 330, cx = 150, n = +key || 0; cv.width = W * SC; cv.height = H * SC;
  const g = cv.getContext('2d'); g.setTransform(SC, 0, 0, SC, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
  // построение пропорций
  g.strokeStyle = 'rgba(226,186,120,.22)'; g.lineWidth = .4;
  g.beginPath(); g.arc(cx, 150, 176, 0, 7); g.stroke(); g.strokeRect(cx - 142, 6, 284, 319);
  g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, H); g.moveTo(0, 150); g.lineTo(W, 150); g.stroke();
  g.setLineDash([1.5, 2.5]); g.beginPath(); [57, 104, 186, 246].forEach((y) => { g.moveTo(cx - 142, y); g.lineTo(cx + 142, y); }); g.stroke(); g.setLineDash([]);
  for (let i = 0; i <= 16; i++) { const x = cx - 142 + i * 17.75; g.beginPath(); g.moveTo(x, 325); g.lineTo(x, 325 - (i % 4 ? 2.5 : 5)); g.stroke(); }
  const feather = (x, y, ang, len, wid, al, rgb) => {
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, bend = len * .07;
    const at = (s) => { const c = bend * Math.sin(s * Math.PI); return [x + dx * len * s + nx * c, y + dy * len * s + ny * c]; };
    const hw = (s) => wid * Math.pow(Math.sin(Math.min(1, s * 1.04 + .03) * Math.PI), .55) * (s < .12 ? s / .12 : 1);
    g.strokeStyle = 'rgba(' + rgb + ',' + al.toFixed(3) + ')'; g.lineWidth = .8; g.beginPath(); for (let s = 0; s <= 1.001; s += .05) { const q = at(s); if (s) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } g.stroke();
    g.lineWidth = .42; g.strokeStyle = 'rgba(' + rgb + ',' + (al * .8).toFixed(3) + ')'; g.beginPath();
    const st = Math.max(.012, 1.5 / len);
    for (let s = .1; s < .99; s += st) { const q = at(s), w = hw(s), fx = dx * w * .7, fy = dy * w * .7; g.moveTo(q[0], q[1]); g.lineTo(q[0] + nx * w + fx, q[1] + ny * w + fy); g.moveTo(q[0], q[1]); g.lineTo(q[0] - nx * w * .8 + fx, q[1] - ny * w * .8 + fy); }
    g.stroke();
    g.beginPath(); [1, -.8].forEach((sd) => { for (let s = .1; s <= 1.001; s += .05) { const q = at(s), w = hw(Math.min(.99, s)) * (s > .98 ? 0 : 1), fx = dx * w * .7, fy = dy * w * .7, X = q[0] + nx * w * sd + fx, Y = q[1] + ny * w * sd + fy; if (s < .11) g.moveTo(X, Y); else g.lineTo(X, Y); } }); g.stroke();
  };
  const GOLD = '236,192,118', DIM = '170,160,140', R = Math.PI / 180;
  [-1, 1].forEach((m) => {
    const lit = m < 0 ? 1 : .5, A = (deg) => (m > 0 ? deg * R : (180 - deg) * R);
    const P0 = [cx + m * 20, 74], P1 = [cx + m * 60, 40], P2 = [cx + m * 94, 26], bone = (u) => (u < .5 ? [P0[0] + (P1[0] - P0[0]) * u * 2, P0[1] + (P1[1] - P0[1]) * u * 2] : [P1[0] + (P2[0] - P1[0]) * (u * 2 - 1), P1[1] + (P2[1] - P1[1]) * (u * 2 - 1)]);
    const F = [];
    for (let i = 0; i < 11; i++) { const u = .08 + i / 10 * .86, b = bone(u); F.push([b[0], b[1] + 3, A(104 - i * 1.6), 92 + i * 4.5, 7.5]); }          // маховые второго ряда
    for (let i = 0; i < 10; i++) { const b = bone(.95 + i * .005); F.push([b[0] + m * i * .5, b[1] + 2 + i * .2, A(88 - i * 4.2), 138 - i * 3.2, 7]); }   // длинные маховые
    F.forEach((f, i) => { const on = i < n; feather(f[0], f[1], f[2], f[3], f[4], on ? 1 * lit : .16 * lit + .03, on ? GOLD : DIM); });
    for (let row = 0; row < 3; row++) for (let i = 0; i < 15 - row * 2; i++) { const u = .05 + i / (14 - row * 2) * .93, b = bone(u); feather(b[0], b[1] - 2 + row * 1.5, A(100 - u * 34), 46 - row * 12 + u * 6, 4.4 - row * .6, (.75 - row * .1) * lit, GOLD); } // кроющие
    g.strokeStyle = 'rgba(' + GOLD + ',' + (.9 * lit).toFixed(2) + ')'; g.lineWidth = .8; g.beginPath(); g.moveTo(P0[0], P0[1]); g.quadraticCurveTo(P1[0], P1[1] - 6, P2[0], P2[1]); g.stroke();
  });
}
// Один общий цикл рисует все схемы, которые сейчас есть на странице.
let started = false;
export function startDemos() {
  if (started) return; started = true;
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0;
  const loop = (t) => { requestAnimationFrame(loop); if (!document.hidden) document.querySelectorAll('canvas[data-dunes]').forEach((cv) => { if (cv.offsetParent !== null) drawDunes(cv, still ? 0 : t); }); if (t - last < 30) return; last = t; if (document.hidden) return; document.querySelectorAll('canvas[data-demo]').forEach((cv) => { if (cv.offsetParent !== null) draw(cv, cv.dataset.demo, still ? 1100 : t); }); document.querySelectorAll('canvas[data-strata]').forEach((cv) => { if (cv.offsetParent !== null) drawStrata(cv, still ? 0 : t); }); document.querySelectorAll('canvas[data-stage]').forEach((cv) => { if (cv.offsetParent !== null) drawStage(cv, still ? 0 : t); }); document.querySelectorAll('canvas[data-body]').forEach((cv) => { if (cv.offsetParent !== null) drawBody(cv); }); document.querySelectorAll('canvas[data-wings]').forEach((cv) => { if (cv.offsetParent !== null) drawWings(cv); }); document.querySelectorAll('canvas[data-sea]').forEach((cv) => { if (cv.offsetParent !== null) drawSea(cv, still ? 0 : t); }); document.querySelectorAll('canvas[data-warp]').forEach((cv) => { if (cv.offsetParent !== null) drawWarp(cv, still ? 0 : t); }); document.querySelectorAll('canvas[data-rain]').forEach((cv) => { if (cv.offsetParent !== null) drawRain(cv, still ? 0 : t); }); const tick = still ? 0 : Math.floor(t / 900); document.querySelectorAll('canvas[data-banner]').forEach((cv) => { if (cv.offsetParent !== null && cv.dataset.tick !== String(tick)) { cv.dataset.tick = tick; drawBanner(cv, tick); } }); };
  requestAnimationFrame(loop);
}
export const demoTag = (id, size) => '<canvas class="demo" data-demo="' + id + '" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="Схема движения"></canvas>';
