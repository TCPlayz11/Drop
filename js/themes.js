// The 25 themes. Themes only change the look; every falling thing plays the same.
const TAU = Math.PI * 2;
export const INK = '#15132b';

function ink(c, r) { c.lineWidth = Math.max(2, r * 0.13); c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; }
function circle(c, x, y, rad, fill, stroke = true) {
  c.beginPath(); c.arc(x, y, rad, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) c.stroke();
}
function ball(c, r, fill) { circle(c, 0, 0, r, fill); }
function shine(c, r) { c.beginPath(); c.ellipse(-r * .38, -r * .42, r * .22, r * .13, -.7, 0, TAU); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); }
function lines(c, fn) { c.beginPath(); fn(); c.stroke(); }
function poly(c, pts, fill) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  c.fillStyle = fill; c.fill(); c.stroke();
}
function starPts(n, outer, inner) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / n, d = i % 2 ? inner : outer;
    return [Math.cos(a) * d, Math.sin(a) * d];
  });
}
export function heartPath(c, r) {
  c.beginPath(); c.moveTo(0, r * .9);
  c.bezierCurveTo(-r * 1.4, -r * .05, -r * .75, -r * 1.15, 0, -r * .42);
  c.bezierCurveTo(r * .75, -r * 1.15, r * 1.4, -r * .05, 0, r * .9);
  c.closePath();
}
function leafShape(c, x, y, r, a, fill) {
  c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -r);
  c.quadraticCurveTo(r * .9, 0, 0, r); c.quadraticCurveTo(-r * .9, 0, 0, -r);
  c.fillStyle = fill; c.fill(); c.stroke(); c.restore();
}

const D = {
  snowflake(c, r) {
    for (const [col, w] of [[INK, r * .38], ['#fff', r * .17]]) {
      c.strokeStyle = col; c.lineWidth = w;
      for (let i = 0; i < 6; i++) {
        c.save(); c.rotate(i * TAU / 6);
        lines(c, () => { c.moveTo(0, 0); c.lineTo(0, -r * .92); c.moveTo(-r * .28, -r * .82); c.lineTo(0, -r * .56); c.lineTo(r * .28, -r * .82); });
        c.restore();
      }
    }
    circle(c, 0, 0, r * .16, '#9fe4ff', false);
  },
  basketball(c, r) {
    ball(c, r, '#ff8a2a'); shine(c, r);
    lines(c, () => { c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); });
    lines(c, () => c.arc(-r * 1.25, 0, r * .9, -.75, .75));
    lines(c, () => c.arc(r * 1.25, 0, r * .9, Math.PI - .75, Math.PI + .75));
  },
  bouncy(c, r) {
    ball(c, r, '#ff4f9a'); c.save(); c.clip();
    c.lineWidth = r * .36;
    c.strokeStyle = '#ffe14a'; lines(c, () => c.arc(-r, r, r * 1.35, -Math.PI / 2, 0));
    c.strokeStyle = '#36d6ff'; lines(c, () => c.arc(-r, r, r * 1.95, -Math.PI / 2, 0));
    c.restore(); ink(c, r); circle(c, 0, 0, r, null); shine(c, r);
  },
  soccer(c, r) {
    ball(c, r, '#fff');
    poly(c, Array.from({ length: 5 }, (_, i) => [Math.cos(i * TAU / 5 - Math.PI / 2) * r * .38, Math.sin(i * TAU / 5 - Math.PI / 2) * r * .38]), INK);
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; lines(c, () => { c.moveTo(Math.cos(a) * r * .38, Math.sin(a) * r * .38); c.lineTo(Math.cos(a) * r * .95, Math.sin(a) * r * .95); }); }
  },
  tennis(c, r) {
    ball(c, r, '#d8f545'); c.strokeStyle = '#fff'; c.lineWidth = r * .14;
    lines(c, () => c.arc(-r * 1.15, 0, r * .85, -.72, .72));
    lines(c, () => c.arc(r * 1.15, 0, r * .85, Math.PI - .72, Math.PI + .72));
  },
  baseball(c, r) {
    ball(c, r, '#fffaf0'); c.strokeStyle = '#e8384f'; c.lineWidth = r * .11;
    for (const s of [-1, 1]) {
      lines(c, () => c.arc(s * r * 1.15, 0, r * .8, s < 0 ? -.8 : Math.PI - .8, s < 0 ? .8 : Math.PI + .8));
      for (let k = -2; k <= 2; k++) lines(c, () => { c.moveTo(s * r * .22, k * r * .22); c.lineTo(s * r * .5, k * r * .22 - r * .05); });
    }
  },
  apple(c, r) {
    c.beginPath(); c.moveTo(0, -r * .55);
    c.bezierCurveTo(r * 1.35, -r * 1.05, r * 1.15, r * 1.25, 0, r * .85);
    c.bezierCurveTo(-r * 1.15, r * 1.25, -r * 1.35, -r * 1.05, 0, -r * .55);
    c.fillStyle = '#ff4455'; c.fill(); c.stroke();
    lines(c, () => { c.moveTo(0, -r * .55); c.lineTo(r * .1, -r); });
    leafShape(c, r * .42, -r * .85, r * .34, 1.15, '#5fe05a'); shine(c, r);
  },
  orange(c, r) {
    ball(c, r, '#ffa51f'); c.fillStyle = '#e07b00';
    for (const [x, y] of [[.3, .2], [-.1, .45], [.45, -.15], [.05, .05], [-.4, .15], [.2, .55]]) { c.beginPath(); c.arc(x * r, y * r, r * .05, 0, TAU); c.fill(); }
    leafShape(c, r * .18, -r * .92, r * .34, 1.2, '#5fe05a'); shine(c, r);
  },
  melon(c, r) {
    c.beginPath(); c.arc(0, -r * .3, r * 1.1, 0, Math.PI); c.closePath(); c.fillStyle = '#3fcf5b'; c.fill(); c.stroke();
    c.beginPath(); c.arc(0, -r * .3, r * .82, 0, Math.PI); c.closePath(); c.fillStyle = '#ff5468'; c.fill(); c.stroke();
    c.fillStyle = INK; for (const [x, y] of [[-.4, -.02], [0, .2], [.4, -.02]]) { c.beginPath(); c.ellipse(x * r, y * r, r * .07, r * .12, 0, 0, TAU); c.fill(); }
  },
  donut(c, r) {
    ball(c, r, '#f2b266'); circle(c, 0, -r * .05, r * .78, '#ff7ec0', false); circle(c, 0, 0, r * .3, '#7a4a2a');
    const cols = ['#fff', '#ffe14a', '#36d6ff'];
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9; c.save(); c.translate(Math.cos(a) * r * .55, Math.sin(a) * r * .55 - r * .03); c.rotate(a * 2.3); c.fillStyle = cols[i % 3]; c.fillRect(-r * .12, -r * .045, r * .24, r * .09); c.restore(); }
  },
  cookie(c, r) {
    ball(c, r, '#e6a75c'); c.fillStyle = '#5a321c';
    for (const [x, y, s] of [[-.4, -.35, .18], [.35, -.4, .14], [.05, .05, .2], [-.45, .35, .13], [.45, .3, .17], [0, .6, .1]]) { c.beginPath(); c.arc(x * r, y * r, s * r, 0, TAU); c.fill(); }
  },
  star(c, r) { poly(c, starPts(5, r * 1.12, r * .55), '#ffd429'); shine(c, r * .7); },
  gem(c, r) {
    poly(c, [[-r * .55, -r * .7], [r * .55, -r * .7], [r, -r * .15], [0, r * .95], [-r, -r * .15]], '#35e0d0');
    lines(c, () => { c.moveTo(-r, -r * .15); c.lineTo(r, -r * .15); c.moveTo(-r * .55, -r * .7); c.lineTo(-r * .35, -r * .15); c.lineTo(0, r * .95); c.lineTo(r * .35, -r * .15); c.lineTo(r * .55, -r * .7); });
  },
  coin(c, r) { ball(c, r, '#ffc933'); circle(c, 0, 0, r * .66, '#ffe27a'); poly(c, starPts(4, r * .48, r * .16), '#ffb000'); },
  bubble(c, r) {
    circle(c, 0, 0, r, 'rgba(180,240,255,.55)');
    c.strokeStyle = '#fff'; c.lineWidth = r * .14; lines(c, () => c.arc(0, 0, r * .68, Math.PI * 1.05, Math.PI * 1.45));
    circle(c, r * .38, r * .42, r * .11, '#fff', false);
  },
  balloon(c, r) {
    c.beginPath(); c.ellipse(0, -r * .18, r * .78, r * .9, 0, 0, TAU); c.fillStyle = '#8b5cff'; c.fill(); c.stroke();
    poly(c, [[0, r * .7], [r * .18, r * .92], [-r * .18, r * .92]], '#8b5cff');
    lines(c, () => { c.moveTo(0, r * .92); c.quadraticCurveTo(r * .25, r * 1.1, 0, r * 1.3); }); shine(c, r);
  },
  leaf(c, r) {
    leafShape(c, 0, 0, r * 1.1, .75, '#ff9a2e');
    lines(c, () => { c.moveTo(-r * .78, r * .84); c.lineTo(r * .5, -r * .54); c.moveTo(0, 0); c.lineTo(r * .42, 0); c.moveTo(0, 0); c.lineTo(0, -r * .42); });
  },
  pumpkin(c, r) {
    for (const [x, w] of [[-.45, .55], [.45, .55], [0, .6]]) { c.beginPath(); c.ellipse(x * r, r * .1, w * r, r * .78, 0, 0, TAU); c.fillStyle = '#ff8c1a'; c.fill(); c.stroke(); }
    poly(c, [[-r * .1, -r * .65], [r * .02, -r * 1.02], [r * .3, -r * .9], [r * .12, -r * .64]], '#4cc94f');
  },
  planet(c, r) {
    const ring = () => { c.beginPath(); c.ellipse(0, 0, r * 1.3, r * .38, -.35, 0, Math.PI); c.lineWidth = r * .3; c.strokeStyle = INK; c.stroke(); c.lineWidth = r * .13; c.strokeStyle = '#ffe14a'; c.stroke(); ink(c, r); };
    ball(c, r * .76, '#5aa9ff'); shine(c, r * .76); ring();
  },
  moon(c, r) {
    ball(c, r, '#e9e6ff'); for (const [x, y, s] of [[-.35, -.25, .25], [.35, .1, .18], [-.1, .5, .15], [.3, -.5, .1]]) circle(c, x * r, y * r, s * r, '#bdb7e8');
  },
  heart(c, r) { heartPath(c, r); c.fillStyle = '#ff3b6b'; c.fill(); c.stroke(); shine(c, r * .85); },
  cupcake(c, r) {
    poly(c, [[-r * .72, r * .05], [r * .72, r * .05], [r * .5, r], [-r * .5, r]], '#36d6ff');
    lines(c, () => { for (const x of [-.3, 0, .3]) { c.moveTo(x * r, r * .15); c.lineTo(x * r * .75, r * .9); } });
    c.beginPath(); c.moveTo(-r * .9, r * .1);
    c.bezierCurveTo(-r * 1.1, -r * .5, -r * .4, -r * .55, -r * .45, -r * .55);
    c.bezierCurveTo(-r * .3, -r, r * .3, -r, r * .45, -r * .55);
    c.bezierCurveTo(r * .4, -r * .55, r * 1.1, -r * .5, r * .9, r * .1); c.closePath();
    c.fillStyle = '#ff9fd0'; c.fill(); c.stroke(); circle(c, 0, -r * .88, r * .2, '#ff3b4f');
  },
  football(c, r) {
    c.save(); c.rotate(-.6); c.beginPath(); c.moveTo(-r * 1.15, 0);
    c.quadraticCurveTo(0, -r * 1.35, r * 1.15, 0); c.quadraticCurveTo(0, r * 1.35, -r * 1.15, 0);
    c.fillStyle = '#a95b30'; c.fill(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = r * .11;
    lines(c, () => { c.moveTo(-r * .4, 0); c.lineTo(r * .4, 0); for (const x of [-.25, 0, .25]) { c.moveTo(x * r, -r * .17); c.lineTo(x * r, r * .17); } });
    c.restore();
  },
  pizza(c, r) {
    poly(c, [[-r * .92, -r * .6], [r * .92, -r * .6], [0, r * 1.05]], '#ffd04a');
    c.beginPath(); c.moveTo(-r * .98, -r * .62); c.quadraticCurveTo(0, -r * 1.15, r * .98, -r * .62); c.lineTo(r * .84, -r * .4); c.quadraticCurveTo(0, -r * .8, -r * .84, -r * .4); c.closePath(); c.fillStyle = '#e59a4d'; c.fill(); c.stroke();
    for (const [x, y] of [[-.3, -.25], [.3, -.15], [0, .35]]) circle(c, x * r, y * r, r * .17, '#ff4d3d');
  },
  rainbow(c, r) {
    const cols = ['#ff4d6d', '#ff9f1c', '#ffe14a', '#4ade80', '#38bdf8', '#a78bfa'];
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); c.rotate(-.5);
    cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(-r * 1.2, -r + i * r / 3, r * 2.4, r / 3 + 1); });
    c.restore(); circle(c, 0, 0, r, null); shine(c, r);
  },
};

// Order = unlock order. Level 1 is the starter.
export const THEMES = [
  ['snowflake', 'Snowflake', '#3552d6', '#35d3f2'],
  ['basketball', 'Basketball', '#c2410c', '#ffb347'],
  ['bouncy', 'Bouncy Ball', '#7c2ae8', '#ff7ac6'],
  ['soccer', 'Soccer', '#0f7a3d', '#7be36a'],
  ['tennis', 'Tennis', '#0b6e8a', '#67e0c2'],
  ['apple', 'Apple', '#9f1239', '#ff8f7a'],
  ['baseball', 'Baseball', '#1d3b8b', '#6fa8ff'],
  ['orange', 'Orange', '#d9480f', '#ffd166'],
  ['donut', 'Donut', '#a21caf', '#ffa3d1'],
  ['star', 'Star', '#1e1b6b', '#6d5dfc'],
  ['cookie', 'Cookie', '#6b3f1d', '#d9a066'],
  ['melon', 'Watermelon', '#047857', '#8ee6a0'],
  ['bubble', 'Bubble', '#0369a1', '#7ee8fa'],
  ['gem', 'Gem', '#134e4a', '#2dd4bf'],
  ['balloon', 'Balloon', '#2563eb', '#c4b5fd'],
  ['leaf', 'Fall Leaf', '#7c2d12', '#f59e0b'],
  ['football', 'Football', '#14532d', '#65a30d'],
  ['heart', 'Heart', '#be123c', '#ff9ebb'],
  ['cupcake', 'Cupcake', '#db2777', '#fecdd3'],
  ['pumpkin', 'Pumpkin', '#2e1065', '#ea580c'],
  ['pizza', 'Pizza', '#b91c1c', '#fbbf24'],
  ['moon', 'Moon', '#0f172a', '#475fb8'],
  ['planet', 'Planet', '#090a2a', '#5b21b6'],
  ['coin', 'Gold Coin', '#92400e', '#fcd34d'],
  ['rainbow', 'Rainbow', '#4f46e5', '#f472b6'],
].map(([id, name, top, bottom], i) => ({ id, name, top, bottom, level: i + 1 }));

export const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

export function drawItem(c, id, x, y, r, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); ink(c, r); D[id](c, r); c.restore();
}

// Draws the bucket with its rim centred on (x, y). `w` is the rim width.
export function drawBucket(c, x, y, w, themeId, prestige = 0, squash = 0) {
  const t = themeById(themeId), h = w * .82;
  c.save(); c.translate(x, y); c.scale(1 + squash * .12, 1 - squash * .14);
  ink(c, w * .34); c.lineWidth = 5;
  lines(c, () => c.arc(0, 0, w * .5, Math.PI * 1.08, Math.PI * 1.92));
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, prestige ? '#ffe58a' : '#ffffff'); g.addColorStop(1, prestige ? '#f5a800' : '#c3d0ee');
  c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w * .36, h - 10); c.quadraticCurveTo(-w * .34, h, -w * .24, h);
  c.lineTo(w * .24, h); c.quadraticCurveTo(w * .34, h, w * .36, h - 10); c.lineTo(w / 2, 0); c.closePath();
  c.fillStyle = g; c.fill(); c.stroke();
  c.beginPath(); c.ellipse(0, 0, w / 2, w * .13, 0, 0, TAU); c.fillStyle = t.top; c.fill(); c.stroke();
  drawItem(c, t.id, 0, h * .55, w * .17);
  if (prestige) { c.font = `${w * .16}px Lilita`; c.textAlign = 'center'; c.fillStyle = INK; c.fillText('★' + prestige, 0, h * .93); }
  c.restore();
}
