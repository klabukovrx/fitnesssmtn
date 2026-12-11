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
  if (cv.width !== px) { cv.width = px; cv.height = px; }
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
// Один общий цикл рисует все схемы, которые сейчас есть на странице.
let started = false;
export function startDemos() {
  if (started) return; started = true;
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0;
  const loop = (t) => { requestAnimationFrame(loop); if (t - last < 33) return; last = t; if (document.hidden) return; document.querySelectorAll('canvas[data-demo]').forEach((cv) => { if (cv.offsetParent !== null) draw(cv, cv.dataset.demo, still ? 1100 : t); }); };
  requestAnimationFrame(loop);
}
export const demoTag = (id, size) => '<canvas class="demo" data-demo="' + id + '" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="Схема движения"></canvas>';
