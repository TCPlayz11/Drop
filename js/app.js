import { THEMES, themeById, drawItem, drawBucket, heartPath } from './themes.js';
import * as store from './store.js';
import * as game from './game.js';
import * as acct from './account.js';
import { LOG, VERSION } from './changelog.js';
import { POWERS, icon } from './powers.js';
import { sfx, haptic, unlock, setupTapHaptics } from './fx.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

function paint(canvas, fn) {
  const dpr = Math.min(devicePixelRatio || 1, 3);
  const w = +canvas.dataset.w, h = +canvas.dataset.h;
  canvas.width = w * dpr; canvas.height = h * dpr;
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  const c = canvas.getContext('2d'); c.scale(dpr, dpr);
  fn(c, w, h);
}

let screen = 'home';
function show(name) {
  screen = name;
  $$('.screen').forEach((el) => { el.hidden = el.id !== name; });
  render();
  if (name === 'themes') $(`[data-level="${store.levelInfo().level}"]`)?.scrollIntoView({ block: 'center' });
}

function render() {
  const s = store.get(), info = store.levelInfo(), t = themeById(s.theme);
  document.body.classList.toggle('nohaptics', !s.haptics);
  document.documentElement.style.setProperty('--theme-top', t.top);
  document.documentElement.style.setProperty('--theme-bottom', t.bottom);
  $('meta[name="theme-color"]').content = t.top;

  $$('[data-level-num]').forEach((e) => { e.textContent = info.level; });
  $('#xp-fill').style.width = `${info.pct * 100}%`;
  $('#xp-text').textContent = info.need ? `${info.into}/${info.need}` : 'MAX';
  $$('[data-coins]').forEach((e) => { e.textContent = s.coins; });
  $('#stars').textContent = s.prestige ? '★' + s.prestige : '';

  paint($('#play-art'), (c) => { drawItem(c, t.id, 40, 80, 27, -.3); drawItem(c, t.id, 88, 40, 19, .4); drawItem(c, t.id, 112, 98, 13, 1); });
  paint($('#theme-art'), (c, w, h) => drawItem(c, t.id, w / 2, h / 2, 34));
  $('#theme-name').textContent = t.name;
  paint($('#home-bucket'), (c, w) => { drawItem(c, t.id, w / 2 + 6, 24, 18, -.4); drawBucket(c, w / 2, 72, 124, t.id, s.prestige); });

  if (screen === 'themes') renderThemes();
  if (screen === 'shop') renderShop();
  if (screen === 'settings') {
    const a = acct.account();
    $('#who').textContent = a ? '@' + a.handle : '';
    $('#notice').hidden = acct.CLOUD;   // goes away once online accounts are on
    $('#where').textContent = acct.CLOUD ? 'Saved online.' : 'Saved on this phone only. Cloud saving is not set up yet, so keep a backup code somewhere safe.';
  }
  if (screen === 'stats') {
    const rows = [['Best score', s.best], ['Total caught', s.caught], ['Games played', s.games], ['Power-ups used', s.powerups], ['Level', info.level], ['Prestige', s.prestige], ['Themes unlocked', `${store.unlockedLevel()}/${THEMES.length}`]];
    $('#stat-list').innerHTML = rows.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('');
  }
  if (screen === 'settings') {
    $('#sound').value = s.sound;
    $('#sound').style.setProperty('--v', s.sound + '%');
    $('#haptics').setAttribute('aria-checked', s.haptics);
    $$('[data-side]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.side === s.side));
  }
}

function renderThemes() {
  const s = store.get(), info = store.levelInfo(), open = store.unlockedLevel();
  $('#tower').innerHTML = THEMES.map((t) => {
    const got = t.level <= open, on = s.theme === t.id;
    return `<li class="floor ${got ? 'got' : 'locked'} ${on ? 'on' : ''}" data-level="${t.level}" style="--a:${t.top};--b:${t.bottom}">
      <span class="node">${t.level}</span>
      <button type="button" class="card" data-theme="${t.id}" ${got ? '' : 'disabled'}>
        <canvas data-w="62" data-h="62"></canvas>
        <span class="name">${t.name}</span>
        <span class="tag">${on ? 'Equipped' : got ? 'Equip' : 'Level ' + t.level}</span>
      </button></li>`;
  }).join('');
  THEMES.forEach((t, n) => paint($$('#tower canvas')[n], (c) => drawItem(c, t.id, 31, 31, 23)));
  const p = $('#prestige');
  p.disabled = info.level < store.MAX_LEVEL;
  p.textContent = p.disabled ? `Prestige at level ${store.MAX_LEVEL}` : 'Prestige!';
}

function paintPower(canvas, id) {
  paint(canvas, (c, w) => {
    c.translate(w / 2, w / 2);
    c.beginPath(); c.arc(0, 0, w / 2 - 3, 0, 6.29); c.fillStyle = POWERS[id].color; c.fill(); c.lineWidth = 4; c.strokeStyle = '#15132b'; c.stroke();
    icon(c, id, w / 2 - 4);
  });
}

// Swipe shop: the middle card is sharp, the ones beside it shrink and blur.
let slide = 0, ticking = false;
const cards = () => $$('#shop-list .item');
function focusCards() {
  ticking = false;
  const list = $('#shop-list'), mid = list.scrollLeft + list.clientWidth / 2;
  let near = 1e9;
  cards().forEach((el, n) => {
    const off = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid), d = Math.min(1, off / el.offsetWidth);
    el.style.transform = `scale(${1 - d * .18})`;
    el.style.filter = d > .02 ? `blur(${(d * 3).toFixed(1)}px)` : 'none';
    el.style.opacity = 1 - d * .3;
    if (off < near) { near = off; slide = n; }
  });
  cards().forEach((el, n) => el.classList.toggle('active', n === slide));
  $$('#dots i').forEach((el, n) => el.classList.toggle('on', n === slide));
}
function goTo(n, behavior = 'smooth') {
  const list = $('#shop-list'), el = cards()[n];
  if (el) list.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - list.clientWidth / 2, behavior });
}
$('#shop-list').addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(focusCards); } }, { passive: true });
$('#shop-list').addEventListener('click', (e) => {
  const el = e.target.closest('.item');
  if (el && !el.classList.contains('active')) goTo(cards().indexOf(el));
});

function renderShop() {
  const s = store.get(), keep = slide;
  $('#shop-list').innerHTML = Object.entries(POWERS).map(([id, p]) => {
    const got = store.owns(id), up = store.upgradePrice(id);
    const main = !got ? `<button type="button" class="buy" data-buy="${id}" ${s.coins < p.price ? 'disabled' : ''}>Unlock · ${p.price}<i class="coin"></i></button>`
      : up === null ? `<button type="button" class="buy" disabled>Max ${store.cap(id)}</button>`
      : `<button type="button" class="buy" data-up="${id}" ${s.coins < up ? 'disabled' : ''}>Hold ${store.cap(id) + 1} · ${up}<i class="coin"></i></button>`;
    const have = store.count(id), max = store.cap(id);
    const pips = Array.from({ length: max }, (_, n) => `<i class="${n < have ? 'full' : ''}"></i>`).join('');
    return `<li class="item ${got ? '' : 'new'}" style="--c:${p.color}"><canvas data-power="${id}" data-w="128" data-h="128"></canvas>
      <b>${p.name}</b><p>${p.info}</p>
      ${got ? `<span class="pips" aria-label="You have ${have} of ${max}">${pips}</span>` : '<span class="lock">Locked</span>'}
      <div class="acts">${main}<button type="button" class="try" data-test="${id}">Test</button></div></li>`;
  }).join('');
  $$('#shop-list canvas').forEach((cv) => paintPower(cv, cv.dataset.power));
  $('#dots').innerHTML = cards().map(() => '<i></i>').join('');
  goTo(keep, 'instant');
  focusCards();
}

function powerBar() {
  const demo = game.state()?.demo;
  const ids = demo ? [demo] : Object.keys(POWERS).filter(store.owns);
  $('#powers').innerHTML = ids.map((id) => `<button type="button" data-use="${id}" aria-label="${POWERS[id].name}"><canvas data-w="52" data-h="52"></canvas><b></b></button>`).join('');
  $$('#powers button').forEach((b) => paintPower(b.querySelector('canvas'), b.dataset.use));
}

/* ---------- game screens ---------- */
function hud() {
  const g = game.state();
  if (!g) return;
  $('#score').textContent = g.score;
  $$('#powers button').forEach((b) => {
    const id = b.dataset.use, n = g.demo ? 1 : store.count(id);
    b.querySelector('b').textContent = n;
    b.classList.toggle('empty', !n || (id === 'heart' && g.lives >= 3));
  });
  $$('#lives canvas').forEach((cv, n) => paint(cv, (c) => {
    c.translate(15, 15); heartPath(c, 11);
    c.fillStyle = n < g.lives ? '#ff3b6b' : 'rgba(21,19,43,.35)'; c.fill();
    c.lineWidth = 3; c.strokeStyle = '#15132b'; c.stroke();
  }));
}

let chips = '';
function effects(active) {
  const html = Object.entries(active).map(([k, v]) => `<span class="chip" style="background:${POWERS[k].color}">${POWERS[k].name} ${Math.ceil(v)}</span>`).join('');
  if (html !== chips) $('#effects').innerHTML = chips = html;
}

let toastTimer;
function toast(text) {
  const el = $('#toast');
  el.textContent = text; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
}

function play(demo = null) {
  unlock();
  game.start(demo);
  $$('.screen').forEach((el) => { el.hidden = true; });
  screen = 'game';
  $('#hud').hidden = false; $('#pause-menu').hidden = true; $('#over').hidden = true;
  $('#hud').dataset.side = store.get().side;
  $('#demo').hidden = !demo;
  $('.pause').hidden = !!demo;
  if (demo) { $('#demo-name').textContent = 'Testing: ' + POWERS[demo].name; $('#demo-info').textContent = POWERS[demo].info; }
  powerBar();
  hud();
}
function quit(to = 'home') {
  const result = game.finish();
  if (result?.coins) toast(`+${result.coins} coins`);
  game.stop();
  $('#hud').hidden = true; $('#pause-menu').hidden = true; $('#over').hidden = true;
  show(to);
}
function pause() {
  if (!game.running() || game.state().demo) return;
  game.pause(true);
  $('#pause-menu').hidden = false;
}

game.listen((type, v) => {
  if (type === 'hud') hud();
  if (type === 'effects') effects(v);
  if (type === 'level') {
    const t = THEMES[v - 1];
    toast(store.get().prestige ? `Level ${v}!` : `Level ${v}! ${t.name} unlocked`);
  }
  if (type === 'over') {
    const info = store.levelInfo();
    $('#final').textContent = v.score;
    $('#earned').textContent = v.coins ? `+${v.coins} coins` : `Score ${store.COIN_MIN}+ to earn coins`;
    $('#record').hidden = !v.record;
    $('#over-level').textContent = info.need ? `Level ${info.level} · ${info.need - info.into} to level ${info.level + 1}` : 'Level 25 · ready to prestige';
    $('#over-fill').style.width = `${info.pct * 100}%`;
    $('#over').hidden = false;
  }
});

/* ---------- buttons ---------- */
let armed = null;
document.addEventListener('click', (e) => {
  if (e.target.matches('.hap input')) return;   // the echo from the iPhone haptic switch
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  unlock(); sfx.click(); haptic('tap');
  // Wait a beat so the switch flips (and buzzes) before anything gets redrawn.
  if (e.target.matches('.hap')) setTimeout(() => press(b), 0); else press(b);
});
function press(b) {
  const d = b.dataset;
  if (d.go) show(d.go);
  if (b.id === 'news-open') showNews(true);
  if (b.id === 'news-close') $('#news').hidden = true;
  if (b.id === 'copy-code' || b.id === 'copy-banner') {
    const code = acct.backupCode();
    $('#code').value = code;
    navigator.clipboard?.writeText(code).then(() => toast('Backup code copied'), () => toast('Select the code and copy it'));
  }
  if (b.id === 'restore') {
    if (acct.restore($('#code').value)) { toast('Progress restored'); $('#code').value = ''; render(); }
    else toast("That code didn't work");
  }
  if (b.id === 'signout') acct.signOut().then(openAuth, (err) => toast(err.message));
  if (d.act === 'play') play();
  if (d.act === 'done') quit('shop');
  if (d.use) { game.use(d.use); hud(); }
  if (d.test) play(d.test);
  if (d.buy && store.buy(d.buy)) { sfx.level(); toast(`${POWERS[d.buy].name} unlocked`); play(d.buy); }
  if (d.up && store.upgrade(d.up)) { sfx.power(); render(); }
  if (d.act === 'pause') pause();
  if (d.act === 'resume') { $('#pause-menu').hidden = true; game.pause(false); }
  if (d.act === 'quit') quit();
  if (d.theme) { store.set({ theme: d.theme }); const y = $('#tower').scrollTop; render(); $('#tower').scrollTop = y; }
  if (d.side) { store.set({ side: d.side }); render(); }
  if (b.id === 'haptics') { store.set({ haptics: !store.get().haptics }); render(); }
  if (b.id === 'prestige' && store.prestige()) { sfx.level(); toast('Prestige! Your bucket is gold now'); render(); }
  if (b.id === 'wipe') {
    if (armed) { clearTimeout(armed); armed = null; store.reset(); b.textContent = 'Delete progress'; toast('Progress deleted'); render(); }
    else { b.textContent = 'Tap again to delete'; armed = setTimeout(() => { armed = null; b.textContent = 'Delete progress'; }, 3000); }
  }
}
$('#sound').addEventListener('input', (e) => { store.set({ sound: +e.target.value }); e.target.style.setProperty('--v', e.target.value + '%'); });
$('#sound').addEventListener('change', () => { unlock(); sfx.catch(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- what's new ---------- */
function showNews(all) {
  $('#news-title').textContent = all ? 'CHANGE LOG' : "WHAT'S NEW";
  $('#news-list').innerHTML = (all ? LOG : LOG.slice(0, 1)).map(([v, items]) => `<h3>${v}</h3><ul>${items.map((t) => `<li>${t}</li>`).join('')}</ul>`).join('');
  $('#news').hidden = false;
}
function newsIfUpdated() {
  const s = store.get();
  if (s.seen === VERSION) return;
  if (s.seen || store.returning) showNews(false);
  store.set({ seen: VERSION });
}

/* ---------- account ---------- */
let mode = 'up';
function authMode(next) {
  mode = next;
  const a = acct.account();
  $('#auth-title').textContent = mode === 'up' ? 'CREATE ACCOUNT' : 'SIGN IN';
  $('#auth-go').textContent = mode === 'up' ? 'Create account' : 'Sign in';
  $('#auth-swap').textContent = mode === 'up' ? 'I already have one' : 'Make a new account';
  // Without cloud saving a phone holds one account, so there is nothing to swap to.
  $('#auth-swap').hidden = !acct.CLOUD && !!a;
  $('#auth-note').textContent = acct.CLOUD ? "Your progress is saved online. There's no password reset, so write it down."
    : "Saved on this phone only for now. There's no password reset, so write it down.";
  $('#auth-error').textContent = '';
  $('#handle').value = a?.handle || '';
  $('#password').autocomplete = mode === 'up' ? 'new-password' : 'current-password';
}
function openAuth() {
  const a = acct.account();
  $$('.screen').forEach((el) => { el.hidden = true; });
  $('#auth').hidden = false;
  authMode(a && (!acct.CLOUD || a.cloud) ? 'in' : 'up');
}
$('#auth-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  unlock();
  const handle = $('#handle').value.trim().replace(/^@/, '').toLowerCase(), password = $('#password').value;
  const bad = acct.check(handle, password);
  if (bad) { $('#auth-error').textContent = bad; return; }
  $('#auth-go').disabled = true;
  try {
    await (mode === 'up' ? acct.signUp(handle, password) : acct.signIn(handle, password));
    $('#password').value = '';
    show('home'); toast(`Hi @${handle}`); newsIfUpdated();
  } catch (err) { $('#auth-error').textContent = err.message; }
  $('#auth-go').disabled = false;
});
$('#auth-swap').addEventListener('click', () => authMode(mode === 'up' ? 'in' : 'up'));
document.addEventListener('visibilitychange', () => { if (document.hidden) acct.push(true); });

setupTapHaptics();
document.fonts.ready.then(render);
if (acct.signedIn()) { show('home'); newsIfUpdated(); acct.sync().then((changed) => { if (changed && screen !== 'game') render(); }); }
else openAuth();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js');
