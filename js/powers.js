// Every superpower. price 0 = you start with it.
export const POWERS = {
  tramp:  { name: 'Trampoline', color: '#39e06b', secs: 8, price: 0, info: 'A trampoline covers the bottom. Nothing can get past it.' },
  slow:   { name: 'Slow-mo', color: '#3db8ff', secs: 6, price: 0, info: 'Everything falls in slow motion.' },
  magnet: { name: 'Magnet', color: '#b56bff', secs: 6, price: 0, info: 'Everything flies into your bucket by itself.' },
  heart:  { name: '+1 Life', color: '#ff5c8a', secs: 0, price: 0, info: 'Get a lost heart back. Works when you have fewer than 3.' },
  big:    { name: 'Big Bucket', color: '#ff9f2e', secs: 9, price: 400, info: 'Your bucket grows, so it is much harder to miss.' },
  double: { name: 'Double Points', color: '#ffd429', secs: 10, price: 700, info: 'Every catch counts twice.' },
  blast:  { name: 'Catch All', color: '#ff4d4d', secs: 0, price: 1000, info: 'Instantly catches everything on the screen.' },
};
export const START_CAP = 3, TOP_CAP = 6;
export const UPGRADE_PRICES = [120, 250, 450];   // 3 to 4, 4 to 5, 5 to 6

export function icon(c, id, r) {
  c.save(); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = r * .17; c.lineCap = c.lineJoin = 'round';
  const path = (pts) => pts.forEach(([x, y, move], i) => (i && !move ? c.lineTo(x * r, y * r) : c.moveTo(x * r, y * r)));
  c.beginPath();
  if (id === 'tramp') { path([[-.55, .3], [.55, .3], [-.4, .3, 1], [-.5, .55], [.4, .3, 1], [.5, .55], [0, .05, 1], [0, -.55], [-.25, -.3, 1], [0, -.55], [.25, -.3]]); c.stroke(); }
  else if (id === 'slow') { c.arc(0, 0, r * .55, 0, 6.29); path([[0, -.32, 1], [0, 0], [.25, .12]]); c.stroke(); }
  else if (id === 'magnet') {
    c.lineWidth = r * .28; c.lineCap = 'butt'; c.moveTo(-r * .35, -r * .5); c.lineTo(-r * .35, 0); c.arc(0, 0, r * .35, Math.PI, 0, true); c.lineTo(r * .35, -r * .5); c.stroke();
    c.strokeStyle = '#15132b'; c.lineWidth = r * .1; c.beginPath(); path([[-.5, -.26], [-.2, -.26], [.2, -.26, 1], [.5, -.26]]); c.stroke();
  }
  else if (id === 'heart') { c.moveTo(0, r * .5); c.bezierCurveTo(-r * .8, -r * .02, -r * .4, -r * .65, 0, -r * .23); c.bezierCurveTo(r * .4, -r * .65, r * .8, -r * .02, 0, r * .5); c.fill(); }
  else if (id === 'big') { path([[-.55, -.3], [.55, -.3], [.35, .5], [-.35, .5]]); c.closePath(); c.fill(); c.beginPath(); c.arc(0, -r * .3, r * .38, Math.PI, 0); c.stroke(); }
  else if (id === 'double') { c.font = `${r}px Lilita`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = r * .2; c.strokeStyle = '#15132b'; c.strokeText('x2', 0, r * .06); c.fillText('x2', 0, r * .06); }
  else { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.moveTo(Math.cos(a) * r * .25, Math.sin(a) * r * .25); c.lineTo(Math.cos(a) * r * .62, Math.sin(a) * r * .62); } c.stroke(); }
  c.restore();
}
