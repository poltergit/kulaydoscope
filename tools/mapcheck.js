// Map checker (skill: level-design): measure, then verify. Run: node tools/mapcheck.js
// Checks per map: left/right mirror symmetry (fairness), pinch points (gaps a player can snag in), and that every spawn, power-up pad
// and zone is reachable by flood fill with the player's real collision radius.
const { MAPS } = require('../server.js');
const PR = 1.0, ARENA = 31, CELL = 0.5; // player push-out radius, clamp limit, grid cell size
let fail = 0; const say = (ok, msg) => { console.log((ok ? '  ok    ' : '  FAIL  ') + msg); if (!ok) fail++; };
for (const m of MAPS) {
  console.log('\n' + m.n);
  const key = a => a.map(v => typeof v === 'number' ? Math.round(v * 10) : v).join(',');
  for (const [nm, arr] of [['pillars', m.pil], ['zones', m.zones], ['pads', m.pads]]) {
    const A = new Set(arr.map(key)), B = new Set(arr.map(([x, ...r]) => key([-x, ...r])));
    say(A.size === B.size && [...A].every(k => B.has(k)), nm + ' are mirror-symmetric');
  }
  const pinch = [];
  for (let i = 0; i < m.pil.length; i++) {
    const [x, z, r] = m.pil[i];
    for (let j = i + 1; j < m.pil.length; j++) { const [x2, z2, r2] = m.pil[j], gap = Math.hypot(x - x2, z - z2) - r - r2; if (gap > 0.3 && gap < 2.4) pinch.push(`pillars ${i}-${j} gap ${gap.toFixed(1)}`); }
    for (const w of [ARENA - Math.abs(x) - r, ARENA - Math.abs(z) - r]) if (w > 0.3 && w < 2.4) pinch.push(`pillar ${i} near wall gap ${w.toFixed(1)}`);
  }
  say(!pinch.length, 'no pinch points (gaps between 0.3 and 2.4 units snag a 2.2-wide player)' + (pinch.length ? ': ' + pinch.join('; ') : ''));
  const W = Math.round(2 * ARENA / CELL) + 1, idx = (x, z) => Math.round((z + ARENA) / CELL) * W + Math.round((x + ARENA) / CELL);
  const blocked = new Uint8Array(W * W); let free = 0;
  for (let zi = 0; zi < W; zi++) for (let xi = 0; xi < W; xi++) { const x = xi * CELL - ARENA, z = zi * CELL - ARENA; if (m.pil.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + PR)) blocked[zi * W + xi] = 1; else free++; }
  const reach = new Uint8Array(W * W), q = [];
  for (const sx of [-29, 29]) { const i = idx(sx, 0); if (blocked[i]) say(false, 'spawn blocked at x=' + sx); else { reach[i] = 1; q.push(i); } }
  while (q.length) { const c = q.pop(), cx = c % W, cz = (c / W) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= W) continue; const n = nz * W + nx; if (!blocked[n] && !reach[n]) { reach[n] = 1; q.push(n); } } }
  const got = reach.reduce((a, b) => a + b, 0);
  say(got >= free * 0.99, `open floor connected (${(100 * got / free).toFixed(1)}% reachable from spawns)`);
  for (const [x, z] of m.pads) say(!blocked[idx(x, z)] && reach[idx(x, z)] === 1, `power-up pad (${x},${z}) reachable`);
  for (const [x, z, r, t] of m.zones) say(Math.abs(x) <= ARENA && Math.abs(z) <= ARENA && reach[idx(x, z)] === 1, `${t} zone (${x},${z}) center inside arena and reachable`);
  const open = 100 * got / (W * W); console.log(`  info    open floor ${open.toFixed(0)}% of arena, ${m.pil.length} pillars, ${m.zones.length} zones`);
}
console.log(fail ? `\n${fail} check(s) failed` : '\nAll map checks passed'); process.exit(fail ? 1 : 0);
