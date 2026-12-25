// Everything is saved on this phone only. Keys start with "drop-" so nothing else on the site touches them.
const KEY = 'drop-save-v1';
import { POWERS, START_CAP, TOP_CAP, UPGRADE_PRICES } from './powers.js';
export const MAX_LEVEL = 25;
const fresh = () => ({ xp: 0, best: 0, caught: 0, games: 0, powerups: 0, prestige: 0, theme: 'snowflake', sound: 70, haptics: true, side: 'left', coins: 0,
  owned: ['tramp', 'slow', 'magnet', 'heart'], inv: { tramp: 1, slow: 1, magnet: 1, heart: 1 }, cap: {} });

let data = fresh();
export let returning = false;   // had progress from before this opening
try { const raw = localStorage.getItem(KEY); returning = !!raw; data = { ...data, ...JSON.parse(raw || '{}') }; } catch { /* private mode */ }

export const get = () => data;
const listeners = [];
export const onSave = (fn) => listeners.push(fn);
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage off */ } };
export function save() { data.updatedAt = Date.now(); write(); listeners.forEach((fn) => fn()); }
// Swap in a whole save (cloud or backup code).
export function replace(next) { data = { ...fresh(), ...next }; write(); }
export function set(patch) { Object.assign(data, patch); save(); }
export function reset(quiet) { data = { ...fresh(), seen: data.seen }; if (quiet) write(); else save(); }

// XP needed to go from level L to L+1 is 20, 30, 40 ... (3,240 catches to reach 25).
export function levelInfo(xp = data.xp) {
  let level = 1, left = xp;
  while (level < MAX_LEVEL && left >= 20 + 10 * (level - 1)) { left -= 20 + 10 * (level - 1); level++; }
  const need = level < MAX_LEVEL ? 20 + 10 * (level - 1) : 0;
  return { level, into: level < MAX_LEVEL ? left : 0, need, pct: need ? left / need : 1 };
}
// Themes stay unlocked after a prestige.
export const unlockedLevel = () => (data.prestige ? MAX_LEVEL : levelInfo().level);
export function prestige() {
  if (levelInfo().level < MAX_LEVEL) return false;
  set({ prestige: data.prestige + 1, xp: 0 });
  return true;
}

export const owns = (id) => data.owned.includes(id);
export const count = (id) => data.inv[id] || 0;
export const cap = (id) => data.cap[id] || START_CAP;
export function addPower(id, n = 1) { set({ inv: { ...data.inv, [id]: Math.max(0, Math.min(cap(id), count(id) + n)) } }); }
export const upgradePrice = (id) => (cap(id) < TOP_CAP ? UPGRADE_PRICES[cap(id) - START_CAP] : null);
export function upgrade(id) {
  const price = upgradePrice(id);
  if (price === null || !owns(id) || data.coins < price) return false;
  set({ coins: data.coins - price, cap: { ...data.cap, [id]: cap(id) + 1 } });
  return true;
}
export function buy(id) {
  const { price } = POWERS[id];
  if (owns(id) || data.coins < price) return false;
  set({ coins: data.coins - price, owned: [...data.owned, id], inv: { ...data.inv, [id]: 1 } });
  return true;
}
// Coins only come from good runs: 20 points or more.
export const COIN_MIN = 20;
export const coinsFor = (score, record) => (score < COIN_MIN ? 0 : Math.floor(score / 2) + (record ? 10 : 0));
