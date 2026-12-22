// Time-to-kill table (from the fps-shooter skill: "tune the table, not individual numbers").
// Run: node tools/ttk.js    Best case: every pellet/shot lands, no upgrades, no falloff.
const { CL } = require('../server.js');
const BAND = [0.8, 2.2]; // arena-shooter band in seconds (slow-mid; tracking and movement matter)
const HPS = [70, 100, 150, 180];
console.log('class'.padEnd(10), HPS.map(h => ('vs ' + h).padStart(12)).join(''));
let bad = 0;
for (const [id, c] of Object.entries(CL)) {
  const perShot = c.dmg * (c.pel || 1), rate = 1 / c.cd, row = [];
  for (const hp of HPS) {
    const shots = Math.ceil(hp / perShot), t = (shots - 1) / rate; row.push((shots + ' / ' + t.toFixed(2) + 's').padStart(12));
    if (hp === 100 && (t < BAND[0] * 0.5 || t > BAND[1])) bad++;
  }
  console.log((id + ' ' + c.n).padEnd(10), row.join(''));
}
console.log(bad ? `\n${bad} class(es) outside the ${BAND.join('-')}s band vs 100 HP (soft check)` : `\nAll classes inside the target band vs 100 HP`);
process.exit(0);
