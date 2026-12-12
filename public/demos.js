// Анимированные схемы упражнений: человечек из отрезков, вид сбоку.
// Координаты в поле 100 × 106 (y от -10 до 96), пол на y = 92.
// hd голова, sh плечо, hp таз, e/w локоть и кисть, k/a колено и стопа; 1 = ближняя сторона, 2 = дальняя.
const STAND = { hd: [50, 14], sh: [50, 26], hp: [50, 54], e1: [51, 40], w1: [52, 53], k1: [50, 73], a1: [50, 92] };
const P = (o) => Object.assign({}, STAND, o);
const HINGE = { hp: [40, 57], sh: [65, 44], hd: [76, 40], k1: [51, 74], a1: [49, 92] };
const PUSH = { a1: [14, 90], w1: [76, 92] };
const LYING = { hd: [15, 85], sh: [26, 87], hp: [53, 87] };

export const DEMOS = {
  armswing: { f: [P({}), P({ e1: [53, 13], w1: [55, 0] })], hot: ['sh', 'e1', 'w1'] },
  headturn: { f: [P({ hd: [47, 14] }), P({ hd: [53, 14] })], hot: ['hd', 'sh'] },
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
  if (logoPts && logoPts.length && cv.clientWidth) { const sx = W / cv.clientWidth, sy = H / cv.clientHeight, cxp = W / 2, cyp = (cv.dataset.cy ? cv.clientHeight * +cv.dataset.cy : cv.clientHeight * .1 + 75) * sy, szx = 150 * sx, szy = 150 * sy, fade = Math.max(0, Math.min(1, 1 - (age - 2.0) / .7));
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
const bodyImg = {};
function drawBody(cv) {
  // стеклянная фигура-картинка; яркость каждой зоны зависит от её прокачки
  const key = cv.dataset.body; if (cv._k === key) return;
  const M = key[0] === 'm', nm = M ? 'm' : 'f'; let im = bodyImg[nm];
  if (!im) { im = bodyImg[nm] = new Image(); im.src = '/body-' + nm + '.webp'; }
  if (!im.complete || !im.naturalWidth) return;
  cv._k = key;
  const SC = 3, W = 200, H = 330; cv.width = W * SC; cv.height = H * SC;
  const g = cv.getContext('2d'); g.setTransform(SC, 0, 0, SC, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H);
  const lv = {}, sh = {}; key.slice(2).split(',').forEach((x) => { const a = x.split(':'); lv[a[0]] = +a[1]; sh[a[0]] = a[2] === '1'; });
  const some = Object.keys(sh).some((q) => !sh[q]); // выбрана вкладка: показанные зоны горят в полную силу
  const al = (q) => (sh[q] ? (some ? 1 : .62 + .38 * (lv[q] || 0)) : .07), N = some ? .3 : .85, T = M ? 27 : 21, T2 = M ? 35 : 31;
  const arms = () => { g.beginPath(); [-1, 1].forEach((m) => { g.moveTo(100 + m * T, 84); g.lineTo(100 + m * (T + 1), 150); g.lineTo(100 + m * T2, 176); g.lineTo(100 + m * T2, 214); g.lineTo(100 + m * 100, 214); g.lineTo(100 + m * 100, 84); g.closePath(); }); };
  const rest = () => { arms(); g.rect(0, 0, W, H); };
  const grad = (stops, f) => { const gr = g.createLinearGradient(0, 0, 0, H); stops.forEach((x) => gr.addColorStop(x[0] / H, f(x[1]))); return gr; };
  const BODY = [[0, ''], [54, ''], [61, 'push'], [98, 'push'], [107, 'core'], [145, 'core'], [152, 'stab'], [167, 'stab'], [176, 'legs'], [316, 'legs'], [321, ''], [330, '']], ARM = [[0, 'push'], [84, 'push'], [94, 'pull'], [330, 'pull']];
  const pass = (f) => { g.save(); rest(); g.clip('evenodd'); g.fillStyle = grad(BODY, f); g.fillRect(0, 0, W, H); g.restore(); g.save(); arms(); g.clip(); g.fillStyle = grad(ARM, f); g.fillRect(0, 0, W, H); g.restore(); };
  g.globalCompositeOperation = 'destination-out';
  pass((q) => 'rgba(0,0,0,' + (1 - (q ? al(q) : N)).toFixed(3) + ')');
  // второй слой той же картинки прибавляет свет показанным зонам: чем выше уровень, тем ярче
  const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const og = o.getContext('2d'); og.setTransform(SC, 0, 0, SC, 0, 0); og.drawImage(im, 0, 0, W, H);
  const boost = (q) => (q && sh[q] ? (some ? .75 : .3) + .45 * (lv[q] || 0) : 0);
  og.globalCompositeOperation = 'destination-in'; const main = g; { const gg = og;
    const armsO = () => { gg.beginPath(); [-1, 1].forEach((m) => { gg.moveTo(100 + m * T, 84); gg.lineTo(100 + m * (T + 1), 150); gg.lineTo(100 + m * T2, 176); gg.lineTo(100 + m * T2, 214); gg.lineTo(100 + m * 100, 214); gg.lineTo(100 + m * 100, 84); gg.closePath(); }); };
    const gradO = (stops) => { const gr = gg.createLinearGradient(0, 0, 0, H); stops.forEach((x) => gr.addColorStop(x[0] / H, 'rgba(0,0,0,' + boost(x[1]).toFixed(3) + ')')); return gr; };
    const tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height; const tg = tmp.getContext('2d'); tg.setTransform(SC, 0, 0, SC, 0, 0);
    tg.save(); tg.beginPath(); [-1, 1].forEach((m) => { tg.moveTo(100 + m * T, 84); tg.lineTo(100 + m * (T + 1), 150); tg.lineTo(100 + m * T2, 176); tg.lineTo(100 + m * T2, 214); tg.lineTo(100 + m * 100, 214); tg.lineTo(100 + m * 100, 84); tg.closePath(); }); tg.rect(0, 0, W, H); tg.clip('evenodd'); tg.fillStyle = gradO(BODY); tg.fillRect(0, 0, W, H); tg.restore();
    tg.save(); tg.beginPath(); [-1, 1].forEach((m) => { tg.moveTo(100 + m * T, 84); tg.lineTo(100 + m * (T + 1), 150); tg.lineTo(100 + m * T2, 176); tg.lineTo(100 + m * T2, 214); tg.lineTo(100 + m * 100, 214); tg.lineTo(100 + m * 100, 84); tg.closePath(); }); tg.clip(); tg.fillStyle = gradO(ARM); tg.fillRect(0, 0, W, H); tg.restore();
    gg.setTransform(1, 0, 0, 1, 0, 0); gg.drawImage(tmp, 0, 0); }
  main.globalCompositeOperation = 'lighter'; main.setTransform(1, 0, 0, 1, 0, 0); main.drawImage(o, 0, 0); main.setTransform(SC, 0, 0, SC, 0, 0);
  // цвет зоны: внутренние мышцы — голубой, внешние — жёлто-зелёный
  g.globalCompositeOperation = 'source-atop';
  const INNER = { core: 1, stab: 1 };
  pass((q) => (q && sh[q] ? 'rgba(' + (INNER[q] ? '60,205,255,' : '228,242,58,') + ((INNER[q] ? .2 : .1) + (some ? .2 : 0) + .25 * (lv[q] || 0)).toFixed(3) + ')' : 'rgba(0,0,0,0)'));
  g.globalCompositeOperation = 'source-over';
}
// Один общий цикл рисует все схемы, которые сейчас есть на странице.
let started = false;
export function startDemos() {
  if (started) return; started = true;
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0;
  const loop = (t) => { requestAnimationFrame(loop); if (!document.hidden) document.querySelectorAll('canvas[data-dunes]').forEach((cv) => { if (cv.offsetParent !== null) drawDunes(cv, still ? 0 : t); }); if (t - last < 30) return; last = t; if (document.hidden) return; document.querySelectorAll('canvas[data-demo]').forEach((cv) => { if (cv.offsetParent !== null) draw(cv, cv.dataset.demo, still ? 1100 : t); }); document.querySelectorAll('canvas[data-strata]').forEach((cv) => { if (cv.offsetParent !== null) drawStrata(cv, still ? 0 : t); }); document.querySelectorAll('canvas[data-stage]').forEach((cv) => { if (cv.offsetParent !== null) drawStage(cv, still ? 0 : t); }); document.querySelectorAll('canvas[data-body]').forEach((cv) => { if (cv.offsetParent !== null) drawBody(cv); }); document.querySelectorAll('canvas[data-sea]').forEach((cv) => { if (cv.offsetParent !== null) drawSea(cv, still ? 0 : t); }); document.querySelectorAll('canvas[data-warp]').forEach((cv) => { if (cv.offsetParent !== null) drawWarp(cv, still ? 0 : t); }); document.querySelectorAll('canvas[data-rain]').forEach((cv) => { if (cv.offsetParent !== null) drawRain(cv, still ? 0 : t); }); const tick = still ? 0 : Math.floor(t / 900); document.querySelectorAll('canvas[data-banner]').forEach((cv) => { if (cv.offsetParent !== null && cv.dataset.tick !== String(tick)) { cv.dataset.tick = tick; drawBanner(cv, tick); } }); };
  requestAnimationFrame(loop);
}
export const demoTag = (id, size) => '<canvas class="demo" data-demo="' + id + '" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="Схема движения"></canvas>';
