<p align="center">
  <img src="docs/logo.png" alt="Kulaydoscope logo" width="640">
</p>

# Kulaydoscope: Color Clash Arena

Kulaydoscope is a multiplayer paint battle game that runs in the browser. Two teams, Mango and Ube, try to cover more of the arena floor with their color before the round ends, and they can knock out players on the other team. I made it for Lab 4 (In-Browser Graphics & Multiplayer Loop). The name is "kulay" (Filipino for color) plus "kaleidoscope", because the title screen is a live kaleidoscope.

![Title screen](docs/previews/01-title.png)

## Built solo, with bots as the stand-ins

I made this project alone, so I have no group members. The activity says that if a member can't join the demo, someone should stand in. In my case the bots are the stand-ins. The game fills every room with bots (up to 6 players in total, each marked "bot") so there are always two full teams, and I can record a proper multiplayer match by myself. Real players can still join the same room with a room code, and the bots leave as more real players come in. A room holds up to 10 players.

## How I made it

I started with a simple idea: two teams paint the floor and the team with more floor wins. I built that first, then added things one version at a time and playtested each one: characters with HP and weapons, knockouts with a 5 second respawn, bots, power-ups, a coin shop, five maps, music and sound, an announcer, and finally 3D characters and props.

I did not use a game engine or a template. The server, the game rules and the client are all custom code, and the only libraries are Three.js and ws. I built it step by step with an AI assistant (Claude) helping me write and test the code, while I decided what to build, playtested every version and gave feedback. The 3D models and the voice are from other sources, listed in `CREDITS.md`.

## Tech stack

- **Node.js** server with plain `http` and the **ws** library for WebSockets. It runs the rooms, the game rules, hit checks, the bots and the coin saving.
- **Three.js (r160) on WebGL2** for all rendering. The paint floor and the title screen kaleidoscope are GLSL shaders.
- **Plain HTML and JavaScript** for the client, in one file (`public/index.html`), with no build step.
- **Web Audio API** for the music and sound effects. The music is generated in code.
- **3D models** from Kenney's free kits (weapons, buildings, trees). The six animal characters and four of the weapons are modeled in code.
- **Announcer voice** clips made with the Kokoro text-to-speech model and processed with ffmpeg.

## How to run it

You need Node.js 18 or newer.

```
npm install
npm start
```

Then open http://localhost:3000 in a browser.

To play with others, they open the same page and type the same room code. On the same Wi-Fi they use `http://YOUR-IP:3000`. Over the internet, host it (Render, Railway or Fly.io) or run `ngrok http 3000`.

Optional settings: `PORT`, `ROUND` (round length in seconds, default 150) and `MIN_PLAYERS` (how many players the bots fill up to, default 6; use 0 for no bots). Coins and upgrades are saved to `data/profiles.json`.

## How to play

1. Pick a character, type your name and a room code. If you are creating the room, also pick a map and the bot difficulty (Chill, Normal, Sweaty or Kaos).
2. Cover more floor with your team's color than the other team before time runs out. Standing on your own color makes you faster, heals you and refills your ink. Enemy color slows you down.
3. Shooting uses ink. Knock out enemies to bench them for 5 seconds.

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Move | W A S D | left stick |
| Aim and fire | mouse, click | right stick |
| Dash | Shift | Dash button |
| Change character (next life) | 1 to 6 | number buttons |
| Shop | B | Shop button |
| Emotes | Z X C V | |
| Mute | M | |

## Features

**Game**
- Rounds of 2:30 with a 3-2-1 countdown, a team percentage bar and a final scoreboard that names the MVP.
- Kaos Time in the last 30 seconds: more damage and faster power-up respawns. If the score is nearly tied, there is a 15 second sudden death.
- Ink Storm: a red circle warns for 3 seconds, then wipes the paint inside it and hurts anyone standing there.
- Power-ups: heal, haste, overdrive and an ink bomb.

**Characters and weapons**
- Six characters, each with its own weapon: Pusa the cat (blaster), Bantay the bulldog (shotgun), Kuwago the owl (sniper), Alimango the crab (paint bomb launcher), Tandang the rooster (rapid gun) and Kalabaw the carabao (paint roller). The last two are unlocked in the shop.
- Dash, HP, and a healing effect on your own paint.

**Maps** (all are mirror-symmetric so neither team has an advantage)
- Plaza Mayor, Palengke Maze, Ilog Crossing, Sinulog Arena and Kaleido Court. The map changes every round.
- Floor zones: healing springs, speed lanes, mud and river.

**Coins and shop**
- You earn coins from painting, knockouts, power-ups and winning.
- The shop has 6 upgrades with 5 levels each (health, speed, damage, ink, power-up strength, dash) and the 2 extra weapons.

**Bots**
- They decide between fighting, healing, grabbing power-ups and painting. The four difficulty levels change their aim, speed and fire rate.

**Sound**
- Adaptive music with four layers that build up as the match gets tense, different sounds for each weapon, and an announcer for kill streaks: First Kill, Double Kill, Triple Kill, Quadra Kill, Bravo, Great, Excellent, What the?!, Oh my God!, and Nothing can stop me now! for every kill from 10 up. Higher streaks add a crowd and an airhorn. The announcer also calls the countdown, Kaos Time, Ink Storm and the winner.

**Interface**
- Minimap, emotes, volume sliders for music, effects and announcer, a Calm button that turns off screen shake and flashes, and a title screen where you can click the letters and the characters.

**Multiplayer and server**
- Rooms with codes, up to 10 players each. The server checks movement speed, ink and weapon cooldowns, and limits how fast a client can send messages.

## Screenshots

![Choosing a character](docs/previews/02-lobby-character.png)
![Plaza Mayor](docs/previews/07-plaza-mayor.png)
![Ilog Crossing](docs/previews/09-ilog-crossing.png)
![Kill announcer](docs/previews/12-announcer.png)
![Shop](docs/previews/04-shop.png)
![Scoreboard](docs/previews/06-scoreboard.png)

## Files

- `server.js`: the game server.
- `public/index.html`: the whole client. `public/assets/` has the models and voice clips.
- `tools/`: scripts I used to check the maps (`mapcheck.js`) and the weapon balance (`ttk.js`).
- `CREDITS.md`: licenses for the models and the voice.
