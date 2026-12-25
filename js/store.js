// Everything is saved on this phone only. Keys start with "drop-" so nothing else on the site touches them.
const KEY = 'drop-save-v1';
export const MAX_LEVEL = 25;
const fresh = () => ({ xp: 0, best: 0, caught: 0, games: 0, powerups: 0, prestige: 0, theme: 'snowflake', sound: 70, haptics: true, side: 'left' });

let data = fresh();
try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode */ }

export const get = () => data;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage off */ } }
export function set(patch) { Object.assign(data, patch); save(); }
export function reset() { data = fresh(); save(); }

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
