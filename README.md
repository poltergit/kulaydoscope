# 🌀 Kulaydoscope: Color Clash Arena
*Spin the colors. Own the chaos.* **Kulay** (Filipino for color) + **kaleidoscope**. A WebGL (Three.js) multiplayer arena: Team Mango vs Team Ube, six animal fighters, power-ups, maps, a shop and a live kaleidoscope title screen drawn by a fragment shader (it follows your mouse, and clicking sends out a color ring).

Title screen extras: click the logo letters to play a note, click a character to hear their voice and catchphrase, hover for stat bars.

Cast: Pusa (cat/Striker), Bantay (bulldog/Brawler), Kuwago (owl/Sniper), Alimango (crab/Bomber), Tandang (rooster/Blazer), Kalabaw (carabao/Roller). Drawn procedurally as 2D standees on board-game style token bases (no external art files).
Run: `npm install && npm start` then open http://localhost:3000 (rooms via `?room=CODE`, max 10 players each).

Env vars: `PORT`, `ROUND` (seconds, default 150), `MIN_PLAYERS` (bots fill up to this many, default 6; use 0 for humans only).

## Deploy (public)
Any Node host works (Render, Railway, Fly.io). Build: `npm install`. Start: `npm start`. It uses `PORT` and serves WebSockets on the same port, `/healthz` for health checks. Three.js is served from the server itself, so no CDN is needed.
Quick alternative for class: `ngrok http 3000` and share the https link.

## Live demo checklist
1. Deploy early and test from a phone on mobile data (touch controls) and a laptop.
2. Everyone joins ONE room with their own real name; a stand-in joins under the absent member's name.
3. Use `ROUND=90` for a shorter demo; keep `MIN_PLAYERS=6` so the arena is never empty.
4. Record: lobby/room list, class pick, power-ups, a kill + 5s respawn, then the final scoreboard. Show the floor shader in `public/index.html`.
5. Have a backup: local run plus ngrok if the host is slow.

## Controls
Desktop: WASD, mouse aim, click/Space fire, Shift dash, 1-4 swap class. Touch: left stick move, right stick aim (fires when pushed), DASH button, 1-4 buttons.

## Maps, coins and the shop (v4)
- 4 maps: Cross Court, Pillar Grid, The Divide, Open Field. The map is picked when a room is created (join-screen dropdown) and then rotates each round. `ROTATE=0` keeps one map (good for a demo).
- Coins: +1 per 10 painted tiles, +30 per kill, +5 per power-up, round bonus (win 100 / draw 50 / loss 25).
- Shop (B key or the Shop button): 6 upgrades x 5 levels (Vitality, Agility, Firepower, Ink Tank, Power-up Boost, Dash Drive) plus two weapons to unlock (5 Blazer SMG, 6 Roller).
- Progress is tied to a token in the browser (localStorage) and saved server-side to `data/profiles.json`. On hosts with ephemeral disks set `DATA_DIR` to a mounted volume, otherwise coins reset on redeploy. Clearing browser data loses the token.
- Demo tip: start with a fresh browser, or pre-seed `data/profiles.json` with coins so you can show buying during the recording.



## v9: real 3D art, real voice
- **3D characters:** the six fighters are now 3D board-game style tokens (glossy pieces on a team-colored base) that face where you aim, walk-bob, recoil when firing, flash red when hit and topple when knocked out. The lobby cards are live 3D renders of them.
- **Weapons:** real 3D models. The Striker's blaster and the Blazer's repeater are Kenney assets; the shotgun, sniper rifle, bomb launcher and paint roller are modeled in the same flat low-poly style. Shots and muzzle flashes now come from the barrel.
- **Maps:** Kenney buildings, trees and a fountain replace the old posts, with a town ring and fence around the arena, a sun with real cast shadows, and per-map sky and ground colors. Collision still uses simple circles, so gameplay is unchanged.
- **Announcer:** recorded neural-voice clips (not browser speech), each performed differently: slower with pauses for "What... the?!" and "Oh... my... God!", faster and brighter for the early ladder, stadium echo on big moments. They are layered with a crowd gasp, a cheering crowd that grows with the streak, ad-libs ("Yeah!", "Whoa!"), and an airhorn at the top tier. Also voiced: the 3-2-1-Fight countdown, Kaos Time, Ink Storm, Sudden Death, round winners and shutdowns. If the clips fail to load it falls back to the browser voice.
- Credits and licenses: see CREDITS.md. Everything loads from your own server (no CDN).

## v8: Pista Night theme, five maps, kill announcer
- **Theme "Pista Night":** a tiled plaza floor with a slow roaming light pool, bunting (banderitas) strung around the arena, and lantern-post pillars with floating parol stars. Each map recolors the floor and sky.
- **Maps** (all left/right mirror-symmetric, so neither team has an edge): Plaza Mayor, Palengke Maze (market stalls, mud aisles), Ilog Crossing (river with two bridges), Sinulog Arena (open ring of speed lanes around a healing center), Kaleido Court (rings of pillars). The map is chosen when a room is created, then rotates each round (`ROTATE=0` to keep one).
- **Zones** (visible rings on the floor and minimap): green **healing spring** (fast regen), yellow **speed lane** (1.6x), brown **mud** (0.6x), blue **river** (0.5x). Bots use them too.
- **Sudden death:** if the round ends within 20 tiles of a tie, it goes to a 15-second overtime once.
- **Kill announcer:** a streak ladder that resets when you die: First Kill, Double Kill, Triple Kill, Quadra Kill, Bravo, Great, Excellent, What the?, Oh my God, then "Nothing can stop me now!" on every kill from 10 up. You get a banner, a stinger sound, a spoken voice and screen shake. Other players' streaks of 5 or more show as a banner only. Settings (speaker button) has an announcer volume slider and on/off.
  - The voice is the browser's built-in text-to-speech (no audio files), so it sounds different per device: Edge and Chrome on desktop usually have good male voices. The browser only allows speech after you have clicked on the page once, which joining the game does. If a browser has no voices you still get the banner and stinger.
- **Checks you can re-run:** `node tools/mapcheck.js` (symmetry, pinch points, reachability of spawns, pads and zones) and `node tools/ttk.js` (weapon balance). Design check of the UI: `npx impeccable detect public/index.html` (currently clean).

## v6: intensity update
Previews: `docs/previews/` (lobby, countdown, gameplay, shop, Kaos Time, scoreboard).
- **Round flow:** 3-2-1 warm-up (no shooting), then play. **Kaos Time** in the last 30s: +25% damage, power-up pads respawn 3x faster, red arena rim, music speeds up.
- **Ink Storm** hazard: a red circle appears for 3 seconds, then erases the paint inside and deals 35 damage. Dodge it, or lure enemies into it.
- **Kill streaks and bounties:** 3 / 5 / 7 / 10 kills in a life get announced; ending a streak of 3+ pays a coin bounty.
- **Bot difficulty** (Chill / Normal / Sweaty / Kaos, chosen when a room is created). Bots use utility AI: they score fight, heal, grab-a-power-up and paint, pick the best, and keep a small bonus for the current action so they do not flip-flop. Higher tiers aim better, shoot faster and go for power-ups.
- **Emotes:** Z X C V. **Minimap** (top right). **Map preview** and difficulty picker in the lobby.
- **Audio** (`audio-design` skill): buses Master (limiter) <- Music <- MusicDuck, and SFX. Volume sliders are squared (0 = silent). Music is the "Kulaydoscope" theme (A minor, Am-F-C-G) scheduled on the audio clock with 4 layers that switch on bar lines (up fast, down after 2 bars). It ducks on KOs and explosions and is muffled while you are down. Weapon sounds differ per class and are positional (volume by distance, stereo pan). M mutes, the speaker button opens volume sliders.
- **Effects:** paint-burst particles, muzzle flashes, dash afterimages and FOV kick, hit flashes, floating damage numbers.

## Balance and juice notes (v5)
- `node tools/ttk.js` prints a time-to-kill table for every class vs 70/100/150/180 HP and flags classes outside the target band. Re-run it after changing the `CL` table in `server.js` (needs `npm install` first).
- Fire rate uses a scheduled clock (no drift at low FPS). Screen shake is smooth, decaying "trauma"; the Calm button (top-left) turns shake and flashes off.
- Known limit: no lag compensation yet. Hits are checked on the server's current positions: fine for a LAN or classroom, noticeable on high-latency links.

## Troubleshooting
- Scene frozen or empty after joining: hard refresh (Ctrl+Shift+R), then press F12 and open Console. Any red error is also printed in a red bar at the bottom of the game; send a screenshot of it.
- The bottom-left hint ends with `[WebGL2]` when the browser is using WebGL2 (handy for the demo video).
