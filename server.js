// Kulaydoscope (Color Clash Arena). Run: npm i && npm start   (env: PORT, ROUND, MIN_PLAYERS)
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const E = process.env, N = 64, H = 32, ROUND = +E.ROUND || 150, MAXP = 10, MAXR = 20, RESPAWN = 5, ENDT = +E.ENDT || 12, ROTATE = E.ROTATE !== "0";
const MINP = E.MIN_PLAYERS !== undefined ? +E.MIN_PLAYERS : 6, PUB = path.join(__dirname, 'public');
const THREE = path.join(__dirname, 'node_modules/three/build/three.module.js');
const CL = {
  1: { n: 'Striker', hp: 100, sp: 10, dmg: 12, cd: 0.2, rng: 17, pel: 1, spr: 0.04, rad: 2.2, ink: 6 },
  2: { n: 'Brawler', hp: 150, sp: 8.5, dmg: 9, cd: 0.75, rng: 10, pel: 5, spr: 0.3, rad: 1.8, ink: 22 },
  3: { n: 'Sniper', hp: 70, sp: 10.5, dmg: 60, cd: 1.5, rng: 32, pel: 1, spr: 0, rad: 1.5, trail: 1, ink: 30 },
  4: { n: 'Bomber', hp: 90, sp: 9.5, dmg: 55, cd: 2.2, rng: 14, bomb: 1, rad: 5, blast: 4.2, ink: 35 },
  5: { n: 'Blazer', hp: 90, sp: 11, dmg: 6, cd: 0.09, rng: 13, pel: 1, spr: 0.14, rad: 1.7, ink: 3 },
  6: { n: 'Roller', hp: 180, sp: 8, dmg: 16, cd: 0.55, rng: 5, pel: 3, spr: 0.5, rad: 2.6, ink: 14 }
};
const PIL = [[0, 0, 3], [0, -18, 2.2], [0, 18, 2.2], [-12, -10, 2.5], [12, -10, 2.5], [-12, 10, 2.5], [12, 10, 2.5], [-21, 0, 2], [21, 0, 2]];
const PADS = [[-7, -6], [7, -6], [-7, 6], [7, 6]]; // power-up pads: 1 heal, 2 haste, 3 overdrive, 4 ink bomb
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.mp3': 'audio/mpeg', '.json': 'application/json', '.md': 'text/plain' };
const ADDONS = path.join(__dirname, 'node_modules/three/examples/jsm');
const rooms = {}, ips = {};
const ring = (n, rad, off, r) => Array.from({ length: n }, (_, k) => { const a = (off + 360 * k / n) * Math.PI / 180; return [+(Math.cos(a) * rad).toFixed(2), +(Math.sin(a) * rad).toFixed(2), r]; });
const mir = a => a.flatMap(([x, z, ...r]) => x === 0 ? [[x, z, ...r]] : [[x, z, ...r], [-x, z, ...r]]); // define the left half, mirror it (fairness)
// Level design: every map is left/right mirror-symmetric; zones: heal (fast regen), boost (1.6x speed), mud (0.6x), water (0.5x).
const MAPS = [
  { n: 'Plaza Mayor', theme: { bg: '#1b0f2e', a: [0.17, 0.1, 0.27], b: [0.23, 0.13, 0.32] },
    pil: mir([[0, 0, 3], [0, -18, 2.2], [0, 18, 2.2], [-12, -10, 2.5], [-12, 10, 2.5], [-21, 0, 2]]),
    pads: mir([[-7, -6], [-7, 6]]), zones: [[0, -9, 3, 'heal'], [0, 9, 3, 'heal'], ...mir([[-8, -23, 3, 'boost'], [-8, 23, 3, 'boost']])] },
  { n: 'Palengke Maze', theme: { bg: '#241008', a: [0.17, 0.1, 0.07], b: [0.23, 0.14, 0.09] },
    pil: [...mir([[-8, -12, 2], [-12, -12, 2], [-8, 12, 2], [-12, 12, 2], [-20, -2, 2], [-20, 2, 2], [-26, -19, 1.8], [-26, 19, 1.8]]), [0, -4, 1.6], [0, 4, 1.6]],
    pads: [[0, -24], [0, 24], [-16, 9], [16, 9]], zones: [...mir([[-13, 0, 3.5, 'mud']]), [0, -17, 3, 'heal'], [0, 17, 3, 'heal'], [0, 0, 3.5, 'boost']] },
  { n: 'Ilog Crossing', theme: { bg: '#08162b', a: [0.05, 0.11, 0.2], b: [0.07, 0.15, 0.26] },
    pil: mir([[-6, -6, 1.6], [-6, 6, 1.6], [-6, -14, 1.6], [-6, 14, 1.6], [-15, 0, 2.5], [-20, -12, 2], [-20, 12, 2], [-24, 0, 1.8]]),
    pads: mir([[-10, -22], [-10, 22]]), zones: [...[-31, -26, -21, -16.5, -3.5, 3.5, 16.5, 21, 26, 31].map(z => [0, z, 3.8, 'water']), [0, -10, 2.6, 'boost'], [0, 10, 2.6, 'boost'], ...mir([[-10, 0, 3.5, 'heal']])] },
  { n: 'Sinulog Arena', theme: { bg: '#2a0d12', a: [0.2, 0.08, 0.1], b: [0.27, 0.11, 0.14] },
    pil: mir([[-5, -5, 1.4], [-5, 5, 1.4], [-22, -22, 2.5], [-22, 22, 2.5]]),
    pads: [[-12, 0], [12, 0], [0, -12], [0, 12]], zones: [[0, 0, 4.5, 'heal'], ...ring(8, 19, 0, 2.5).map(([x, z, r]) => [x, z, r, 'boost'])] },
  { n: 'Kaleido Court', theme: { bg: '#0f1330', a: [0.09, 0.1, 0.24], b: [0.14, 0.12, 0.31] },
    pil: [...ring(6, 9, 30, 1.6), ...ring(8, 22, 22.5, 2)],
    pads: [[-10, -10], [10, -10], [-10, 10], [10, 10]], zones: [[0, 0, 3.5, 'heal'], [-15, 0, 2.5, 'boost'], [15, 0, 2.5, 'boost'], [0, -15, 2.5, 'boost'], [0, 15, 2.5, 'boost']] }
];
const ZMUL = { heal: 1, boost: 1.6, mud: 0.6, water: 0.5 };
const zoneAt = (R, x, z) => { for (const [zx, zz, zr, zt] of MAPS[R.map].zones) if (Math.hypot(x - zx, z - zz) < zr) return zt; return null; };
// shop: [name, description, base price]; level L costs base*(L+1), max level 5
const UP = { vit: ['Vitality', '+10% max HP', 60], agi: ['Agility', '+4% move speed', 60], fp: ['Firepower', '+6% damage', 80], ink: ['Ink Tank', '-8% ink cost, +10% refill', 50], pu: ['Power-up Boost', '+20% pickup strength', 70], dash: ['Dash Drive', '-0.4s dash cooldown', 50] };
const CC = { 5: 250, 6: 300 }, MAXL = 5;
// bot difficulty tiers: aim error (rad), fire-interval multiplier, speed multiplier, utility level (0 = simple, 2+ = grabs pads)
const DIFF = [{ n: 'Chill', err: 0.5, cd: 2.2, sp: 0.8, util: 0 }, { n: 'Normal', err: 0.28, cd: 1.6, sp: 0.9, util: 1 }, { n: 'Sweaty', err: 0.14, cd: 1.2, sp: 1, util: 2 }, { n: 'Kaos', err: 0.05, cd: 0.9, sp: 1.1, util: 3 }];
const HZ = { id: 'hz', name: 'Ink Storm', team: 0, cls: 1, hp: 1, k: 0, s: 0, cp: 0, rc: 0, pk: 0, ks: 0 }; // pseudo-attacker for the hazard
const PF = path.join(E.DATA_DIR || path.join(__dirname, 'data'), 'profiles.json'); let profs = {}, dirty = 0;
try { profs = JSON.parse(fs.readFileSync(PF, 'utf8')); } catch { }
const okTok = t => /^[\w-]{8,40}$/.test(String(t)), newProf = () => ({ coins: 0, up: {}, own: [1, 2, 3, 4] });
const getProf = t => okTok(t) ? (profs[t] || (Object.keys(profs).length < 5000 ? (profs[t] = newProf()) : newProf())) : newProf();
const pub = p => ({ coins: p.coins, up: p.up, own: p.own }), ownsC = (p, c) => !!CL[c] && p.own.includes(+c);
const save = () => { if (!dirty) return; dirty = 0; try { fs.mkdirSync(path.dirname(PF), { recursive: true }); fs.writeFileSync(PF, JSON.stringify(profs)); } catch { } };
setInterval(save, 20000); for (const sg of ['SIGINT', 'SIGTERM']) process.on(sg, () => { save(); process.exit(0); });
const humans = R => Object.values(R.P).filter(p => !p.bot).length;

const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0]; r.setHeader('X-Content-Type-Options', 'nosniff');
  if (u === '/healthz') return r.end('ok');
  if (u === '/rooms') { r.setHeader('Content-Type', 'application/json'); return r.end(JSON.stringify(Object.values(rooms).map(x => ({ id: x.id, n: humans(x) })))); }
  if (u === '/profile') { const t = new URL(q.url, 'http://x').searchParams.get('t'); r.setHeader('Content-Type', 'application/json'); return r.end(JSON.stringify({ ...pub(okTok(t) && profs[t] || newProf()), maps: MAPS.map(m => m.n), md: MAPS.map(m => ({ pil: m.pil, pads: m.pads, zones: m.zones, theme: m.theme })), diffs: DIFF.map(d => d.n) })); }
  const addon = u.startsWith('/vendor/addons/') ? path.join(ADDONS, u.slice(15)) : null;
  const f = addon || (u === '/vendor/three.js' ? THREE : path.join(PUB, u === '/' ? 'index.html' : u));
  if (addon ? !f.startsWith(ADDONS) : (f !== THREE && !f.startsWith(PUB))) return r.end();
  if (addon || u.startsWith('/assets/')) r.setHeader('Cache-Control', 'public, max-age=3600');
  fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end('Not found'); } r.setHeader('Content-Type', MIME[path.extname(f)] || 'text/plain'); r.end(d); });
});
const wss = new WebSocketServer({ server: srv, maxPayload: 1024 });
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, m) => Math.max(-m, Math.min(m, v));
const spawn = team => ({ x: team === 1 ? -29 : 29, z: rnd(-10, 10) });
const send = (ws, m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
const gridStr = R => Array.from(R.g).join('');
const room = (id, mi, di) => rooms[id] || (rooms[id] = { id, map: mi, diff: di, warm: 3, hz: null, hzt: 22, pil: MAPS[mi].pil, g: new Uint8Array(N * N), P: {}, t: ROUND, end: 0, ch: [], ev: [], pw: MAPS[mi].pads.map(([x, z]) => ({ x, z, ty: 1 + Math.floor(Math.random() * 4), cd: 0 })) });
function push(R, o) { for (const [x, z, r] of R.pil) { const d = Math.hypot(o.x - x, o.z - z); if (d < r + 1) { o.x = x + (o.x - x) / (d || 1) * (r + 1); o.z = z + (o.z - z) / (d || 1) * (r + 1); } } }
function rc(ox, oz, dx, dz, cx, cz, r) {
  const fx = ox - cx, fz = oz - cz, b = fx * dx + fz * dz, c = fx * fx + fz * fz - r * r, disc = b * b - c;
  if (disc < 0) return Infinity; const t = -b - Math.sqrt(disc); return t >= 0 ? t : Infinity;
}
const lv = (p, k) => (p.prof && p.prof.up[k]) || 0, mhp = p => Math.round(CL[p.cls].hp * (1 + 0.1 * lv(p, 'vit')));
function earn(p, n) { if (p.prof) { p.prof.coins += n; dirty = 1; } p.rc += n; }
function hazardTick(R) { // Ink Storm: telegraphed 3s, then erases paint and hurts anyone inside
  if (R.hz) {
    R.hz.t -= 0.1;
    if (R.hz.t <= 0) {
      const { x, z } = R.hz; R.hz = null; paint(R, x, z, 6, 0, null); R.ev.push({ t: 'boom', x, z });
      for (const q of Object.values(R.P)) if (!(q.dead > 0) && Math.hypot(q.x - x, q.z - z) < 6) damage(R, q, HZ, 35);
    }
  } else if ((R.hzt -= 0.1) <= 0 && R.t > 8) { R.hzt = 22 + Math.random() * 10; R.hz = { x: rnd(-22, 22), z: rnd(-22, 22), t: 3 }; R.ev.push({ t: 'warn', x: R.hz.x, z: R.hz.z }); }
}
// Utility AI (skill: ai-behavior-trees-utility-ai): score actions 0..1, pick the best, inertia bonus stops flip-flopping, decide ~3x/s
function botThink(R, p, now) {
  const D = DIFF[R.diff], c = CL[p.cls], foes = Object.values(R.P).filter(q => q.team !== p.team && !(q.dead > 0));
  if (p.tx === undefined) { p.tx = rnd(-30, 30); p.tz = rnd(-30, 30); p.act = 'paint'; }
  if (!p.nt || now > p.nt) {
    p.nt = now + 300 + Math.random() * 150; p.sd = Math.random() < 0.5 ? 1 : -1;
    let near = null, nd = 99; for (const q of foes) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < nd) { nd = d; near = q; } }
    const hp01 = p.hp / mhp(p), own = R.g[Math.floor(p.z + H) * N + Math.floor(p.x + H)] === p.team, A = { fight: 0, heal: 0, pad: 0, paint: 0.35 };
    if (near && nd < c.rng + 3) A.fight = (1 - nd / (c.rng + 3)) * (0.5 + 0.5 * hp01) * (D.util ? 1 : 0.7) + 0.2;
    if (hp01 < 0.45) A.heal = (1 - hp01) * 0.9 + (own ? -0.3 : 0.1);
    let bp = null, bd = 99; if (D.util >= 2) for (const w of R.pw) if (w.ty) { const d = Math.hypot(w.x - p.x, w.z - p.z); if (d < bd) { bd = d; bp = w; } }
    if (bp && bd < 28) A.pad = (1 - bd / 28) * 0.8 + (hp01 < 0.7 && bp.ty === 1 ? 0.3 : 0.1);
    if (A[p.act] !== undefined && A[p.act] > 0) A[p.act] += 0.08;
    p.act = Object.keys(A).sort((a, b) => A[b] - A[a])[0]; p.tg = near;
    if (p.act === 'heal') { p.tx = (p.team === 1 ? -22 : 22); p.tz = p.z * 0.5; }
    else if (p.act === 'pad') { p.tx = bp.x; p.tz = bp.z; }
    else if (p.act === 'paint') { p.tx = rnd(-30, 30); p.tz = rnd(-30, 30); }
  }
  const tg = p.tg && !(p.tg.dead > 0) ? p.tg : null, td = tg ? Math.hypot(tg.x - p.x, tg.z - p.z) : 99; let mv;
  if (tg) p.a = Math.atan2(tg.z - p.z, tg.x - p.x);
  if (p.act === 'fight' && tg) mv = td > c.rng * 0.55 ? p.a : p.a + Math.PI / 2 * p.sd;
  else { if (Math.hypot(p.tx - p.x, p.tz - p.z) < 2) p.nt = 0; mv = Math.atan2(p.tz - p.z, p.tx - p.x); if (!tg) p.a = mv; }
  const zm = ZMUL[zoneAt(R, p.x, p.z)] || 1; p.x = clamp(p.x + Math.cos(mv) * c.sp * 0.08 * D.sp * zm, H - 1); p.z = clamp(p.z + Math.sin(mv) * c.sp * 0.08 * D.sp * zm, H - 1); push(R, p); paint(R, p.x, p.z, 1.5, p.team, p);
  if (tg && td < c.rng) fire(R, p, p.a + (Math.random() - 0.5) * 2 * D.err, td); // bots shoot while retreating too
}
function roundEnd(R) {
  const sc = [0, 0]; for (let i = 0; i < R.g.length; i++) if (R.g[i]) sc[R.g[i] - 1]++;
  const w = sc[0] === sc[1] ? 0 : sc[0] > sc[1] ? 1 : 2; R.nm = ROTATE ? (R.map + 1) % MAPS.length : R.map;
  for (const p of Object.values(R.P)) if (!p.bot) { earn(p, w === 0 ? 50 : p.team === w ? 100 : 25); p.lc = p.prof.coins; send(p.ws, { t: 'w', c: p.lc, rc: p.rc }); }
}
function swapMap(R) {
  if (R.nm === undefined || R.nm === R.map) return;
  R.map = R.nm; R.pil = MAPS[R.map].pil; R.pw = MAPS[R.map].pads.map(([x, z]) => ({ x, z, ty: 1, cd: 0 }));
  for (const p of Object.values(R.P)) if (!p.bot) send(p.ws, { t: 'map', map: MAPS[R.map].n, pil: R.pil, pads: MAPS[R.map].pads, zones: MAPS[R.map].zones, theme: MAPS[R.map].theme });
}
function paint(R, x, z, rad, team, p) {
  const cx = Math.floor(x + H), cz = Math.floor(z + H), k = Math.ceil(rad);
  for (let dz = -k; dz <= k; dz++) for (let dx = -k; dx <= k; dx++) {
    const X = cx + dx, Z = cz + dz; if (X < 0 || Z < 0 || X >= N || Z >= N || dx * dx + dz * dz > rad * rad) continue;
    const i = Z * N + X; if (R.g[i] !== team) { R.g[i] = team; R.ch.push(i, team); if (p) { p.s++; if (++p.cp >= 10) { p.cp = 0; earn(p, 1); } } }
  }
}
function damage(R, q, p, n) {
  if (Date.now() < q.inv) return; // spawn protection
  q.hp -= n; q.lh = Date.now(); R.ev.push({ t: 'dmg', id: q.id, by: p.id, d: n });
  if (q.hp > 0) return;
  const bo = q.ks >= 3 ? 20 + 5 * q.ks : 0; q.ks = 0; p.ks = (p.ks || 0) + 1; q.hp = 0; q.dead = RESPAWN; q.d++; p.k++; p.s += 10; earn(p, 30 + bo); p.hp = Math.min(mhp(p), p.hp + 30);
  paint(R, q.x, q.z, 4, p.team, p);
  R.ev.push({ t: 'kill', id: q.id, by: p.id, bn: p.name, vn: q.name, c: p.cls, bt: p.team, vt: q.team, ks: p.ks, bo });
}
function fire(R, p, a, d) {
  const c = CL[p.cls], now = Date.now();
  if (p.dead > 0 || R.end > 0 || now < p.nx || R.warm > 0 || !isFinite(a)) return;
  if (!p.bot) { const ic = c.ink * (1 - 0.08 * lv(p, 'ink')); if (p.ink < ic) return; p.ink -= ic; }
  const cdms = c.cd * 1000 * (p.bot ? DIFF[R.diff].cd : 0.9); p.nx = (now - p.nx > cdms ? now : p.nx) + cdms; // scheduled clock, no drift
  const mult = (now < p.ou ? 1.5 : 1) * (1 + 0.06 * lv(p, 'fp')) * (R.surge ? 1.25 : 1), dmg = {}, pts = [], hurt = (q, n) => dmg[q.id] = (dmg[q.id] || 0) + Math.round(n * mult);
  const foes = Object.values(R.P).filter(q => q.team !== p.team && !(q.dead > 0));
  if (c.bomb) {
    d = Math.max(4, Math.min(c.rng, +d || c.rng));
    const ix = clamp(p.x + Math.cos(a) * d, H - 1), iz = clamp(p.z + Math.sin(a) * d, H - 1);
    pts.push([ix, iz]); paint(R, ix, iz, c.rad, p.team, p);
    for (const q of foes) { const k = Math.hypot(q.x - ix, q.z - iz); if (k < c.blast) hurt(q, c.dmg * (1 - k / c.blast * 0.5)); }
  } else for (let i = 0; i < c.pel; i++) {
    const an = a + (Math.random() - 0.5) * 2 * c.spr, dx = Math.cos(an), dz = Math.sin(an);
    let t = c.rng, hit = null;
    for (const [px, pz, r] of R.pil) { const k = rc(p.x, p.z, dx, dz, px, pz, r); if (k < t) t = k; }
    for (const q of foes) { const k = rc(p.x, p.z, dx, dz, q.x, q.z, 1.1); if (k < t) { t = k; hit = q; } }
    if (hit) hurt(hit, c.dmg);
    const ix = p.x + dx * t, iz = p.z + dz * t; pts.push([+ix.toFixed(1), +iz.toFixed(1)]);
    if (c.trail) for (let k = 3; k < t; k += 2.5) paint(R, p.x + dx * k, p.z + dz * k, 1.3, p.team, p);
    paint(R, ix, iz, c.rad, p.team, p);
  }
  R.ev.push({ t: 'sh', id: p.id, x: p.x, z: p.z, team: p.team, c: p.cls, pts });
  for (const id in dmg) damage(R, R.P[id], p, dmg[id]);
}
function mk(id, team, name, cls, extra) {
  const o = { id, team, name, cls, nc: cls, hp: 0, ink: 100, s: 0, k: 0, d: 0, a: 0, dead: 0, nx: 0, lh: 0, lt: Date.now(), hu: 0, ou: 0, du: 0, dn: 0, inv: 0, cp: 0, rc: 0, pk: 0, ks: 0, ...spawn(team), ...extra };
  o.hp = mhp(o); return o;
}
function fillBots(R) {
  const all = Object.values(R.P), bots = all.filter(p => p.bot), want = Math.max(0, MINP - humans(R)), cnt = t => Object.values(R.P).filter(p => p.team === t).length;
  const names = ['Dodong', 'Inday', 'Nonoy', 'Tita Baby', 'Kuya Jun', 'Pitoy', 'Ate Gigi', 'Tisoy'];
  for (let n = bots.length; n < want; n++) {
    const team = cnt(1) <= cnt(2) ? 1 : 2, id = 'b' + Math.random().toString(36).slice(2, 6);
    R.P[id] = mk(id, team, names[Math.floor(Math.random() * names.length)] + ' •bot', 1 + Math.floor(Math.random() * 4), { bot: 1 });
  }
  for (let n = bots.length; n > want; n--) { const b = Object.values(R.P).filter(p => p.bot).sort((x, y) => cnt(y.team) - cnt(x.team))[0]; if (b) delete R.P[b.id]; }
}
function respawn(R, p) { p.cls = p.nc; p.hp = mhp(p); p.ink = 100; p.dead = 0; p.inv = Date.now() + 2000; p.lt = Date.now(); Object.assign(p, spawn(p.team)); R.ev.push({ t: 'rs', id: p.id, x: p.x, z: p.z }); }
function reset(R) {
  swapMap(R);
  R.g.fill(0); R.hz = null; R.hzt = 22; R.surge = false; R.warm = 3; R.ot = false; R.t = ROUND; R.end = 0; R.full = 1; R.pw.forEach(w => { w.ty = 1 + Math.floor(Math.random() * 4); w.cd = 0; });
  for (const p of Object.values(R.P)) { p.s = p.k = p.d = p.rc = p.cp = p.ks = 0; p.hu = p.ou = 0; respawn(R, p); }
}
function pickup(R, p, ty) {
  const now = Date.now(), b = 1 + 0.2 * lv(p, 'pu');
  if (ty === 1) p.hp = Math.min(mhp(p), p.hp + 60 * b); else if (ty === 2) p.hu = now + 6000 * b; else if (ty === 3) p.ou = now + 8000 * b;
  else { p.ink = 100; paint(R, p.x, p.z, 6.5, p.team, p); }
  R.ev.push({ t: 'pu', id: p.id, ty, x: p.x, z: p.z }); earn(p, 5);
}

wss.on('connection', (ws, req) => {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if ((ips[ip] = (ips[ip] || 0) + 1) > 25) { ips[ip]--; return ws.close(); }
  let R, me, tk = 100, lt = Date.now(); ws.isAlive = true; ws.on('pong', () => ws.isAlive = true);
  ws.on('message', raw => {
    const n = Date.now(); tk = Math.min(100, tk + (n - lt) / 10); lt = n; if (--tk < 0) return; // rate limit ~100 msg/s
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'j' && !me) {
      const id0 = String(m.room || 'main').slice(0, 20).replace(/[^\w-]/g, '') || 'main';
      if (!rooms[id0] && Object.keys(rooms).length >= MAXR) return send(ws, { t: 'full' });
      R = room(id0, Math.max(0, Math.min(MAPS.length - 1, m.map | 0)), Math.max(0, Math.min(3, m.diff == null ? 1 : m.diff | 0)));
      if (humans(R) >= MAXP) return send(ws, { t: 'full' });
      const all = Object.values(R.P), c = t => all.filter(p => p.team === t).length, id = Math.random().toString(36).slice(2, 8); const prof = getProf(m.tok);
      me = R.P[id] = mk(id, c(1) <= c(2) ? 1 : 2, String(m.name || 'Player').replace(/[<>&]/g, '').slice(0, 14) || 'Player', ownsC(prof, m.c) ? +m.c : 1, { ws, prof, inv: Date.now() + 2000 });
      fillBots(R);
      send(ws, { t: 'init', id, team: me.team, x: me.x, z: me.z, g: gridStr(R), cl: CL, pil: R.pil, pads: MAPS[R.map].pads, zones: MAPS[R.map].zones, theme: MAPS[R.map].theme, map: MAPS[R.map].n, df: DIFF[R.diff].n, prof: pub(prof), up: UP, cc: CC });
    } else if (!me) return;
    else if (m.t === 'in' && !(me.dead > 0)) { // server validates movement speed
      const dt = Math.min(0.3, (n - me.lt) / 1000); me.lt = n;
      const nx = clamp(+m.x || 0, H - 1), nz = clamp(+m.z || 0, H - 1), dx = nx - me.x, dz = nz - me.z, d = Math.hypot(dx, dz);
      const mx = (n < me.du ? 36 : CL[me.cls].sp * 1.3 * (n < me.hu ? 1.5 : 1) * 1.15 * (1 + 0.04 * lv(me, 'agi')) * Math.max(1, ZMUL[zoneAt(R, me.x, me.z)] || 1)) * dt + 0.6;
      if (d > mx) { me.x += dx / d * mx; me.z += dz / d * mx; if (d > mx * 3) send(ws, { t: 'fix', x: me.x, z: me.z }); } else { me.x = nx; me.z = nz; }
      push(R, me); me.a = +m.a || 0; paint(R, me.x, me.z, 1.5, me.team, me);
    }
    else if (m.t === 'em' && n > (me.emt || 0) && m.i >= 0 && m.i < 4) { me.emt = n + 1200; R.ev.push({ t: 'em', id: me.id, i: m.i | 0 }); }
    else if (m.t === 'f') fire(R, me, +m.a, m.d);
    else if (m.t === 'dash' && n >= me.dn) { me.dn = n + 3800 - 400 * lv(me, 'dash'); me.du = n + 260; }
    else if (m.t === 'c' && ownsC(me.prof, m.c)) me.nc = +m.c;
    else if (m.t === 'buy') {
      const pr = me.prof, k = String(m.k);
      if (UP[k]) { const l = pr.up[k] || 0, cost = UP[k][2] * (l + 1); if (l < MAXL && pr.coins >= cost) { pr.coins -= cost; pr.up[k] = l + 1; dirty = 1; } }
      else if (k[0] === 'c' && CC[k.slice(1)] && !pr.own.includes(+k.slice(1))) { const c = +k.slice(1); if (pr.coins >= CC[c]) { pr.coins -= CC[c]; pr.own.push(c); dirty = 1; } }
      me.lc = pr.coins; send(ws, { t: 'prof', ...pub(pr) });
    }
  });
  ws.on('close', () => { ips[ip]--; if (me) { delete R.P[me.id]; fillBots(R); if (!humans(R)) delete rooms[R.id]; } });
});
setInterval(() => { wss.clients.forEach(w => { if (!w.isAlive) return w.terminate(); w.isAlive = false; w.ping(); }); }, 15000);

setInterval(() => {
  const now = Date.now();
  for (const R of Object.values(rooms)) {
    if (R.end > 0) { R.end -= 0.1; if (R.end <= 0) reset(R); }
    else if (R.warm > 0) { R.warm = Math.max(0, R.warm - 0.1); }
    else {
      R.t -= 0.1; if (R.t <= 0) { const sc = [0, 0]; for (let i = 0; i < R.g.length; i++) if (R.g[i]) sc[R.g[i] - 1]++; if (Math.abs(sc[0] - sc[1]) <= 20 && !R.ot) { R.ot = true; R.t = 15; R.ev.push({ t: 'ot' }); } else { R.t = 0; R.end = ENDT; R.surge = false; roundEnd(R); } }
      R.surge = R.t > 0 && R.t <= 30; hazardTick(R); // Kaos Time: last 30s
      for (const w of R.pw) { // power-up pads
        if (w.ty === 0) { w.cd -= R.surge ? 0.3 : 0.1; if (w.cd <= 0) w.ty = 1 + Math.floor(Math.random() * 4); continue; }
        const p = Object.values(R.P).find(q => !(q.dead > 0) && Math.hypot(q.x - w.x, q.z - w.z) < 1.9);
        if (p) { pickup(R, p, w.ty); w.ty = 0; w.cd = 12; }
      }
      for (const p of Object.values(R.P)) {
        if (p.dead > 0) { p.dead -= 0.1; if (p.dead <= 0.01) respawn(R, p); continue; }
        const own = R.g[Math.floor(p.z + H) * N + Math.floor(p.x + H)] === p.team;
        p.ink = Math.min(100, p.ink + (own ? 3 : 0.5) * (1 + 0.1 * lv(p, 'ink')));
        if (own && now - p.lh > 2000) p.hp = Math.min(mhp(p), p.hp + 1.2);
        if (zoneAt(R, p.x, p.z) === 'heal' && now - p.lh > 1000) p.hp = Math.min(mhp(p), p.hp + 1.8); // healing spring
        if (!p.bot) continue;
        botThink(R, p, now);
      }
    }
    const sc = [0, 0]; for (let i = 0; i < R.g.length; i++) if (R.g[i]) sc[R.g[i] - 1]++;
    const msg = {
      t: 's', T: Math.ceil(R.t), E: Math.ceil(R.end), wm: Math.ceil(R.warm), ot: R.ot ? 1 : 0, sg: R.surge ? 1 : 0, hz: R.hz ? [R.hz.x, R.hz.z, R.hz.t] : null, nm: R.end > 0 ? MAPS[R.nm].n : undefined, e: R.end > 0 ? 1 : 0, sc, ev: R.ev, pw: R.pw.map(w => w.ty), c: R.full ? null : R.ch, g: R.full ? gridStr(R) : undefined,
      p: Object.values(R.P).map(p => [p.id, +p.x.toFixed(1), +p.z.toFixed(1), +p.a.toFixed(2), p.team, p.name, p.s, Math.round(p.hp), p.cls, Math.ceil(p.dead), p.k, p.d, (now < p.hu ? 1 : 0) | (now < p.ou ? 2 : 0) | (now < p.inv ? 4 : 0), mhp(p), p.ks || 0])
    };
    R.ch = []; R.ev = []; R.full = 0;
    for (const p of Object.values(R.P)) if (!p.bot) { send(p.ws, msg); if (p.prof.coins !== p.lc) { p.lc = p.prof.coins; send(p.ws, { t: 'w', c: p.lc }); } }
  }
}, 100);
if (require.main === module) srv.listen(E.PORT || 3000, () => console.log('Kulaydoscope on http://localhost:' + (E.PORT || 3000)));
module.exports = { CL, MAPS };
