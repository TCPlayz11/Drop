// The game and the drifting background share one canvas.
import { drawItem, drawBucket, themeById, INK } from './themes.js';
import * as store from './store.js';
import { POWERS, icon } from './powers.js';
import { sfx, haptic, armTap } from './fx.js';

const canvas = document.getElementById('stage');
const c = canvas.getContext('2d');
const probe = document.getElementById('safe');
let W = 0, H = 0, safeTop = 0, safeBottom = 0, k = 1;

export function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 3);
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const s = getComputedStyle(probe);
  safeTop = parseFloat(s.paddingTop) || 0; safeBottom = parseFloat(s.paddingBottom) || 0;
  k = Math.max(1, Math.min(1.7, Math.min(W, H * .6) / 390));   // bigger pieces on iPad
  document.documentElement.style.setProperty('--k', k);
  if (g) for (const i of g.items) { i.x = Math.min(i.x, W - i.r); i.r = radius() * (i.power ? .92 : 1); }
}

let g = null;            // the current run, or null in the menus
let onEvent = () => {};
export const listen = (fn) => { onEvent = fn; };
export const running = () => !!g && !g.paused && !g.over;
export const state = () => g;

const bucket = () => {
  const w = Math.min(120, W * .29) * k * (g && g.effects.big ? 1.7 : 1);
  return { w, x: store.get().side === 'left' ? w / 2 + 14 : W - w / 2 - 14, y: safeTop + 158 * k };
};
const trampY = () => H - safeBottom - 46;
const radius = () => Math.max(24, Math.min(32, W * .072)) * k;
// Keep falling things out from under the side buttons.
const bounds = () => { const col = 76 * k; return store.get().side === 'left' ? [0, W - col] : [col, W]; };

// `demo` is a superpower id when testing one from the shop: nothing is lost or saved.
export function start(demo = null) {
  g = { demo, score: 0, lives: demo === 'heart' ? 2 : 3, items: [], pops: [], effects: {}, spawnIn: .2, powerIn: 9, demoIn: 2.2, paused: false, over: false, squash: 0, shake: 0, time: 0, startBest: store.get().best };
  if (!demo) store.set({ games: store.get().games + 1 });
}
// Ends a real run and pays out coins.
export function finish() {
  if (!g || g.demo || g.over) return null;
  g.over = true; g.items = [];
  const record = g.score > g.startBest, coins = store.coinsFor(g.score, record);
  if (coins) store.set({ coins: store.get().coins + coins });
  return { score: g.score, record, coins };
}
export function stop() { g = null; }
export function pause(v) {
  if (!g || g.over) return;
  g.paused = v;
  g.items.forEach((i) => { i.held = null; });
}

// Faster and more often the higher the score. A run starts at the old score-60 pace.
const HEAD_START = 60;
export const fallSpeed = (score) => { const n = score + HEAD_START; return Math.min(520, 80 + 220 * (1 - Math.exp(-n / 80)) + n * .3); };
export const spawnGap = (score) => Math.max(.48, .4 + 1.45 * Math.exp(-(score + HEAD_START) / 65));

function spawn(power) {
  const r = power ? radius() * .92 : radius(), b = bucket(), [lo, hi] = bounds();
  // Never drop straight into the bucket.
  const left = store.get().side === 'left';
  const min = left ? b.x + b.w / 2 + r : lo + r + 8;
  const max = left ? hi - r - 8 : b.x - b.w / 2 - r;
  g.items.push({ x: min + Math.random() * Math.max(1, max - min), y: -r, vx: 0, vy: fallSpeed(g.score) * (H / 800), r, rot: Math.random() * 6, spin: (Math.random() - .5) * 2, held: null, power });
}

function pop(x, y, text, color) {
  g.pops.push({ x, y, text, color, t: 0, bits: Array.from({ length: 9 }, () => [Math.random() * 6.28, 60 + Math.random() * 130]) });
}

function score(i) {
  const b = bucket(), before = store.levelInfo().level, d = store.get();
  const n = g.effects.double ? 2 : 1;
  g.score += n; g.squash = 1;
  if (!g.demo) store.set({ xp: d.xp + n, caught: d.caught + 1, best: Math.max(d.best, g.score) });
  pop(b.x, b.y - 8, '+' + n, n > 1 ? '#ffd429' : '#fff'); sfx.catch(); haptic('catch');
  g.items.splice(g.items.indexOf(i), 1);
  const after = store.levelInfo().level;
  if (after > before) { sfx.level(); onEvent('level', after); }
  onEvent('hud');
}

// Tapping a falling power-up puts it in your inventory.
function collect(i) {
  const p = POWERS[i.power], full = store.count(i.power) >= store.cap(i.power);
  if (!g.demo) store.addPower(i.power);
  pop(i.x, i.y, full ? 'Full!' : p.name, p.color); sfx.grab(); haptic('catch');
  g.items.splice(g.items.indexOf(i), 1);
  onEvent('hud');
}

// The side buttons call this.
export function use(id) {
  if (!running()) return false;
  if (id === 'heart' && g.lives >= 3) return false;
  if (!g.demo) {
    if (!store.count(id)) return false;
    store.addPower(id, -1);
    store.set({ powerups: store.get().powerups + 1 });
  }
  const p = POWERS[id], b = bucket();
  if (id === 'heart') g.lives++;
  else if (id === 'blast') [...g.items].filter((i) => !i.power).forEach(score);
  else g.effects[id] = p.secs;
  pop(W / 2, H * .42, p.name + '!', p.color); sfx.power(); haptic('catch');
  onEvent('hud');
  return true;
}

const inMouth = (i, b) => Math.abs(i.x - b.x) < b.w / 2 + i.r * .25 && i.y > b.y - i.r - 10 && i.y < b.y + b.w * .45;

function update(dt) {
  g.time += dt;
  for (const k in g.effects) { g.effects[k] -= dt; if (g.effects[k] <= 0) delete g.effects[k]; }
  const slow = g.effects.slow ? .45 : 1, b = bucket(), fall = fallSpeed(g.score) * (H / 800);

  g.spawnIn -= dt * slow;
  if (g.spawnIn <= 0) { spawn(); g.spawnIn = spawnGap(g.score) * (.8 + Math.random() * .4); }
  g.powerIn -= dt;
  if (!g.demo && g.powerIn <= 0) {
    const mine = store.get().owned, open = mine.filter((id) => store.count(id) < store.cap(id));
    const from = open.length ? open : mine;
    spawn(from[Math.random() * from.length | 0]);
    g.powerIn = 9 + Math.random() * 7;
  }
  if (g.demo) {
    g.demoIn -= dt;
    if (g.demoIn <= 0) { use(g.demo); g.demoIn = (POWERS[g.demo].secs || 3) + 2.5; if (g.demo === 'heart') setTimeout(() => { if (g && g.demo === 'heart') { g.lives = 2; onEvent('hud'); } }, 2500); }
  }

  for (const i of [...g.items]) {
    if (g.over) break;
    if (i.held !== null) { if (inMouth(i, b)) score(i); continue; }
    i.rot += i.spin * dt * slow;
    if (g.effects.magnet && !i.power && i.y > 0) {
      const dx = b.x - i.x, dy = b.y - i.y, d = Math.hypot(dx, dy) || 1;
      i.x += dx / d * 620 * dt; i.y += dy / d * 620 * dt;
    } else {
      // A flicked or bounced item eases back to the normal fall.
      i.vy += (fall - i.vy) * Math.min(1, dt * 1.7);
      i.vx *= Math.exp(-dt * 1.6);
      i.x += i.vx * dt * slow; i.y += i.vy * dt * slow;
    }
    const [lo, hi] = bounds();
    if (i.x < lo + i.r) { i.x = lo + i.r; i.vx = Math.abs(i.vx); }
    if (i.x > hi - i.r) { i.x = hi - i.r; i.vx = -Math.abs(i.vx); }
    if (!i.power && inMouth(i, b) && (i.vy > 0 || g.effects.magnet)) { score(i); continue; }
    if (g.effects.tramp && i.vy > 0 && i.y + i.r >= trampY()) {
      i.y = trampY() - i.r; i.vy = -H * (.7 + Math.random() * .2); i.vx = (Math.random() - .5) * 120;
      g.tramp = 1; sfx.boing();
    } else if (i.y - i.r > H) {
      g.items.splice(g.items.indexOf(i), 1);
      if (i.power) continue;
      g.shake = 1; sfx.miss(); haptic('miss');
      if (g.demo) continue;
      g.lives--; onEvent('hud');
      if (g.lives <= 0) { const result = finish(); sfx.over(); onEvent('over', result); }
    }
  }
}

/* ---------- touch ---------- */
const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; };

canvas.addEventListener('pointerdown', (e) => {
  armTap(false);
  if (!running()) return;
  const p = at(e);
  let best = null, bd = 1e9;
  for (const i of g.items) {
    const d = Math.hypot(i.x - p.x, i.y - p.y);
    if (i.held === null && d < i.r + 28 * k && d < bd) { best = i; bd = d; }
  }
  if (!best) return;
  if (best.power) { collect(best); armTap(true); return; }
  canvas.setPointerCapture(e.pointerId);
  best.held = e.pointerId; best.dx = best.x - p.x; best.dy = best.y - p.y; best.last = p; best.vx = best.vy = 0;
  sfx.grab(); haptic('tap');
});

canvas.addEventListener('pointermove', (e) => {
  if (!running()) return;
  const i = g.items.find((n) => n.held === e.pointerId);
  if (!i) return;
  const p = at(e), dt = Math.max(8, p.t - i.last.t) / 1000;
  i.vx = (p.x - i.last.x) / dt; i.vy = (p.y - i.last.y) / dt; i.last = p;
  i.x = p.x + i.dx; i.y = p.y + i.dy;
});

function release(e) {
  const i = g && g.items.find((n) => n.held === e.pointerId);
  if (!i) return;
  i.held = null;
  const still = performance.now() - i.last.t > 90;
  const cap = (v) => Math.max(-900, Math.min(900, v));
  i.vx = still ? 0 : cap(i.vx); i.vy = still ? 0 : cap(i.vy);
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);

/* ---------- drawing ---------- */
const drift = Array.from({ length: 14 }, (_, n) => ({ x: (n * .618) % 1, y: (n * .377) % 1, s: 12 + (n * 7) % 20, v: .012 + (n % 5) * .004, rot: n }));

function background(dt) {
  const t = themeById(store.get().theme);
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, t.top); grad.addColorStop(1, t.bottom);
  c.fillStyle = grad; c.fillRect(0, 0, W, H);
  c.globalAlpha = g ? .12 : .2;
  for (const d of drift) {
    d.y += d.v * dt; d.rot += dt * .25;
    if (d.y > 1.02) d.y = -.05;
    // Fade in at the top and melt away into the bottom, so nothing hits an edge.
    const y = d.y * H, soft = Math.max(0, Math.min(1, y / (H * .12), (H - y) / (H * .25)));
    c.globalAlpha = (g ? .12 : .2) * soft;
    drawItem(c, t.id, d.x * W, y, d.s, d.rot);
  }
  c.globalAlpha = 1;
}

function badge(i) {
  const p = POWERS[i.power], r = i.r;
  c.save(); c.translate(i.x, i.y);
  const pulse = 1 + Math.sin(g.time * 8) * .08; c.scale(pulse, pulse);
  c.beginPath(); c.arc(0, 0, r + 9, 0, 6.29); c.fillStyle = p.color + '55'; c.fill();
  c.beginPath(); c.arc(0, 0, r, 0, 6.29); c.fillStyle = p.color; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
  icon(c, i.power, r);
  c.restore();
}

function trampoline() {
  const y = trampY(), left = g.effects.tramp, dip = (g.tramp || 0) * 14;
  if (left < 2 && Math.floor(left * 8) % 2) return;   // blinks before it goes away
  c.lineCap = 'round';
  for (const [col, w] of [[INK, 18], ['#39e06b', 10]]) {
    c.strokeStyle = col; c.lineWidth = w;
    c.beginPath(); c.moveTo(14, y); c.quadraticCurveTo(W / 2, y + dip * 2, W - 14, y); c.stroke();
  }
  c.strokeStyle = INK; c.lineWidth = 6;
  c.beginPath(); for (const x of [28, W / 2, W - 28]) { c.moveTo(x, y + 8 + (x === W / 2 ? dip : 0)); c.lineTo(x, y + 30); } c.stroke();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(.033, (now - last) / 1000); last = now;
  if (running()) update(dt);
  c.save();
  if (g && g.shake > 0) { g.shake = Math.max(0, g.shake - dt * 3); c.translate((Math.random() - .5) * 16 * g.shake, (Math.random() - .5) * 16 * g.shake); }
  background(g && g.paused ? 0 : dt);
  if (g) {
    const b = bucket(), s = store.get();
    if (!g.paused) { g.squash = Math.max(0, g.squash - dt * 5); g.tramp = Math.max(0, (g.tramp || 0) - dt * 5); }
    if (g.effects.slow) { c.fillStyle = 'rgba(120,200,255,.16)'; c.fillRect(0, 0, W, H); }
    drawBucket(c, b.x, b.y, b.w, s.theme, s.prestige, g.squash);
    if (g.effects.tramp) trampoline();
    for (const i of g.items) {
      if (i.power) badge(i);
      else {
        if (i.held === null && !g.effects.tramp) c.globalAlpha = Math.max(0, Math.min(1, (H - i.y) / (H * .11)));
        drawItem(c, s.theme, i.x, i.y, i.held !== null ? i.r * 1.15 : i.r, i.rot);
        c.globalAlpha = 1;
      }
    }
    for (const p of [...g.pops]) {
      if (!g.paused) p.t += dt;
      if (p.t > .8) { g.pops.splice(g.pops.indexOf(p), 1); continue; }
      c.globalAlpha = 1 - p.t / .8;
      c.fillStyle = p.color;
      for (const [a, v] of p.bits) { c.beginPath(); c.arc(p.x + Math.cos(a) * v * p.t, p.y + Math.sin(a) * v * p.t, 4, 0, 6.29); c.fill(); }
      c.font = `${30 * k}px Lilita`; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = 'round';
      const x = Math.max(70, Math.min(W - 70, p.x)), y = p.y - 30 - p.t * 50;
      c.strokeText(p.text, x, y); c.fillText(p.text, x, y);
      c.globalAlpha = 1;
    }
    onEvent('effects', g.effects);
  }
  c.restore();
  requestAnimationFrame(frame);
}

addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
