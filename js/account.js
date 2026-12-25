// Handle + password. With Firebase filled in (config.js) your progress is saved online.
// Without it the account lives on this phone, and the backup code is the safety net.
import { firebase } from './config.js';
import * as store from './store.js';

export const CLOUD = !!(firebase.apiKey && firebase.projectId);
const KEY = 'drop-account-v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage off */ } };

export const account = () => read();
export const signedIn = () => { const a = read(); return !!a && !a.out && !!a.cloud === CLOUD; };

export function check(handle, password) {
  if (!/^[a-z0-9_]{3,16}$/.test(handle)) return 'Handle: 3 to 16 letters, numbers or _';
  if (password.length < 6) return 'Password: at least 6 characters';
  return '';
}

async function hash(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- Firebase over plain web requests ---------- */
const WORDS = {
  EMAIL_EXISTS: 'That handle is taken.',
  INVALID_LOGIN_CREDENTIALS: 'Wrong handle or password.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a bit.',
};
async function post(url, body) {
  let res;
  try { res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new Error('No connection. Try again.'); }
  const json = await res.json();
  if (!res.ok) { const code = String(json.error?.message || '').split(' ')[0]; throw new Error(WORDS[code] || 'Sign-in failed: ' + code); }
  return json;
}
let token = null, expires = 0;
async function idToken() {
  if (token && Date.now() < expires) return token;
  const a = read();
  const j = await post(`https://securetoken.googleapis.com/v1/token?key=${firebase.apiKey}`, { grant_type: 'refresh_token', refresh_token: a.refresh });
  token = j.id_token; expires = Date.now() + 50 * 60e3;
  return token;
}
const docUrl = () => `https://firestore.googleapis.com/v1/projects/${firebase.projectId}/databases/(default)/documents/saves/${read().uid}`;

async function pull() {
  const res = await fetch(docUrl(), { headers: { authorization: 'Bearer ' + await idToken() } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Could not load your save.');
  return JSON.parse((await res.json()).fields.data.stringValue);
}
const openedAt = store.get().updatedAt || 0;
let checked = false;   // true once we know how the online copy compares
// Resolves true only when the online copy was really updated.
export async function push(leaving = false) {
  if (!CLOUD || !signedIn()) return false;
  if (!checked) { await sync(); return false; }
  try {
    const res = await fetch(docUrl(), { method: 'PATCH', keepalive: leaving, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + await idToken() },
      body: JSON.stringify({ fields: { data: { stringValue: JSON.stringify(store.get()) } } }) });
    return res.ok;
  } catch { return false; /* offline: the next save tries again */ }
}
let timer;
store.onSave(() => { clearTimeout(timer); timer = setTimeout(() => push(), 2500); });


// On opening: whichever copy was changed last wins.
export async function sync() {
  if (!CLOUD || !signedIn()) return false;
  try {
    const cloud = await pull();
    checked = true;
    if (cloud && cloud.updatedAt > openedAt) { store.replace(cloud); return true; }
    await push();
  } catch { /* offline */ }
  return false;
}

/* ---------- sign up / in / out ---------- */
export async function signUp(handle, password) {
  if (CLOUD) {
    const j = await post(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${firebase.apiKey}`, { email: `${handle}@drop.example.com`, password, returnSecureToken: true });
    token = j.idToken; expires = Date.now() + 50 * 60e3;
    write({ handle, cloud: true, uid: j.localId, refresh: j.refreshToken });
    checked = true;
    await push();
  } else {
    const salt = Math.random().toString(36).slice(2);
    write({ handle, cloud: false, salt, hash: await hash(salt + password) });
  }
  navigator.storage?.persist?.();
}
export async function signIn(handle, password) {
  if (CLOUD) {
    const j = await post(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebase.apiKey}`, { email: `${handle}@drop.example.com`, password, returnSecureToken: true });
    token = j.idToken; expires = Date.now() + 50 * 60e3;
    write({ handle, cloud: true, uid: j.localId, refresh: j.refreshToken });
    const cloud = await pull();
    checked = true;
    if (cloud) store.replace(cloud); else await push();
  } else {
    const a = read();
    if (!a || a.handle !== handle || a.hash !== await hash(a.salt + password)) throw new Error('Wrong handle or password on this phone.');
    write({ ...a, out: false });
  }
}
export async function signOut() {
  if (CLOUD) {
    checked || await sync();
    if (!await push()) throw new Error('Connect to the internet first, so nothing is lost.');
    write({ ...read(), out: true, refresh: '' }); token = null;
    store.reset(true);   // the next player starts clean
  } else write({ ...read(), out: true });
}

/* ---------- backup code ---------- */
export const backupCode = () => 'DROP1.' + btoa(JSON.stringify(store.get()));
export function restore(code) {
  try {
    const data = JSON.parse(atob(code.trim().replace(/^DROP1\./, '')));
    if (typeof data.xp !== 'number' || !Array.isArray(data.owned)) return false;
    store.replace({ ...data, updatedAt: Date.now() });
    push();
    return true;
  } catch { return false; }
}
