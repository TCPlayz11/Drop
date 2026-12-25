// Sounds are made in code (no audio files). Vibration: Android uses the motor, iPhone tries the system switch tap.
import { get } from './store.js';
let ctx;
export function unlock() {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
  } catch { /* no audio */ }
}
function tone(freq, dur = .1, when = 0, type = 'sine', to = freq) {
  const vol = get().sound / 100;
  if (!ctx || !vol) return;
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.3 * vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + .02);
}
export const sfx = {
  grab: () => tone(420, .06, 0, 'sine', 620),
  catch: () => { tone(660, .09, 0, 'triangle'); tone(990, .12, .06, 'triangle'); },
  miss: () => tone(220, .35, 0, 'sawtooth', 70),
  boing: () => tone(180, .2, 0, 'sine', 520),
  power: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, i * .06, 'square')),
  level: () => [523, 784, 1047, 1319].forEach((f, i) => tone(f, .2, i * .09, 'triangle')),
  over: () => [392, 330, 262].forEach((f, i) => tone(f, .25, i * .16, 'triangle')),
  click: () => tone(500, .05, 0, 'triangle', 700),
};

// Android: the vibration motor. iPhone has no vibrate, and since iOS 26.5 code can't fake it:
// only a real finger tap on a system switch buzzes. So we slip an invisible switch under the finger.
export function haptic(kind = 'tap') {
  if (!get().haptics || !navigator.vibrate) return;
  try { navigator.vibrate({ tap: 10, catch: 18, miss: [40, 60, 40] }[kind] || 10); } catch { /* ignored */ }
}

export const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let armed = false;
export const armTap = (v) => { armed = v; };   // the game asks for a buzz on this tap

export function setupTapHaptics() {
  if (!isIOS) return;
  const overlay = (button) => {
    if (button.type === 'submit' || button.querySelector(':scope > .hap')) return;
    const label = document.createElement('label');
    label.className = 'hap'; label.setAttribute('aria-hidden', 'true');
    label.innerHTML = '<input type="checkbox" switch tabindex="-1">';
    button.append(label);
  };
  const all = () => document.querySelectorAll('button').forEach(overlay);
  all();
  // Buttons that get redrawn (shop, themes, powers) need a new one.
  new MutationObserver(all).observe(document.body, { childList: true, subtree: true });
  // The game area: only let the switch flip when the tap earned a buzz.
  document.getElementById('tapzone').addEventListener('click', (e) => {
    if (e.target.tagName !== 'INPUT' && (!armed || !get().haptics)) e.preventDefault();
    armed = false;
  });
}
