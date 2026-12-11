<div align="center">

# PROOF OR RUG

**Roll into bounty zones, snap the proof, and don't get rugged.** A mobile arcade game for [poidh](https://poidh.xyz): *pics or it didn't happen.*

### [▶ Play now: poidh-game.vercel.app](https://poidh-game.vercel.app)

Made for poidh bounty [#1584, "Make the best poidh mobile game"](https://poidh.xyz/base/bounty/1584)

<img src="screenshots/readme-1-title.jpg" width="23%" alt="Title screen"> <img src="screenshots/readme-2-claim-zone.jpg" width="23%" alt="Kenny performing a bounty inside a claim zone"> <img src="screenshots/readme-4-upgrade-cards.jpg" width="23%" alt="Pick one of three upgrades"> <img src="screenshots/readme-5-end-screen.jpg" width="23%" alt="End screen with grade, stamp and upgrades">

</div>

## How to play

- **Drag the joystick at the bottom of the screen to move.** That is the whole control scheme (desktop: WASD / arrow keys).
- **Everything else is automatic.** Park Kenny in a bounty zone and he snaps the proof while the claim ring fills; he also flashes and throws basketballs at the scammers by himself.
- Finish a claim to cash out, chain combos (up to ×6) and sprint to the next bounty. Hearts run out and you got **rugged**; the clock runs out and you ran out of time.
- The Ξ values are fictional **pts**. No wallet, no real money, nothing onchain.

## Features

- **Friendly first-run tutorial.** A short guided run teaches the stick, the zone, the claim ring and the dangers, then the same run carries on. Skippable, shown once, and replayable from HOW TO PLAY on the title screen.
- **24 bounty types.** Kenny performs each one himself with its own pose, outfit and prop (a DJ set, a santa hat on a dino, a donut costume, keepy-uppy, a video call, a poster, and more). Themes are inspired by real poidh bounties.
- **A new random city every run.** 7×7 blocks with a river and bridges, a roundabout, tunnels, alleys, tall towers and helipads, all checked for reachability.
- **Scammers, fake-claim bots and rugs** swarm the zone. Hold it and survive.
- **Combo heat** that cools if you stall, plus random events: PUMP ×2, RUG STAMPEDE, VIRAL POST and HAPPY HOUR (time drops rain and the clock runs at half speed).
- **More ways to earn time:** combo milestones (x3 +1s, x4 +1s, x5 +2s, x6 +2s), FLAWLESS claims with no hits (+2s), +4s TIME drops as common as coins, and busted enemies drop them too. The clock still caps at 90s.
- **Drops:** coins, turbo, magnet, +time and shields.
- **Pick 1 of 3 upgrades** after claims: speed, rapid flash, more hoops, bigger flash, freeze flash, shield, +5 seconds.
- **Sound:** procedural chiptune music that speeds up with your combo and low time, plus a full set of effects and a mute button. No audio files.
- **Global leaderboard** (optional) and a share card for your score.

<p align="center"><img src="screenshots/readme-3-random-event.jpg" width="25%" alt="A VIRAL POST random event"></p>

## How a run works

You are Kenny, a bounty hunter in a tiny poidh city. Bounty pins pop up with a ticking reward. Drive into a pin's zone and Kenny performs the bounty for the camera while a claim ring fills; fake-claim bots, scammers and rug-pullers try to steal it. A run starts at about a minute, each claim adds time, and losing all three hearts means you got rugged.

## Run locally

No build and no dependencies. ES modules need http, not `file://`:

```bash
python3 -m http.server 8137
# open http://localhost:8137
```

Debug helpers: `/?debug` shows an FPS counter, `/?debug&auto` runs an autopilot, `/?seed=N` pins the city layout.

## Leaderboard (optional, not cheat-proof)

After a run you can post your score under a 3-12 character nickname. Scores are **computed in your browser and
self-reported**, so the board is for fun and can be gamed. The server only clamps and sanity-checks values,
filters names (no links, simple profanity filter) and rate-limits per IP using short-lived hashed counters
in memory. The only data stored is nickname, score, claims and best combo. If the backend isn't configured the
game shows "leaderboard offline" and plays normally.

Backend: `api/scores.js` (Vercel serverless function) keeping one JSON file in a public Vercel Blob store
(`BLOB_READ_WRITE_TOKEN`). Share on X only opens a compose window; nothing is ever posted for you.

## Playtest mode (opt-in)

Open the game with `?pt=<name>` (for example `/?pt=sam`) and a visible "PLAYTEST MODE - this run is logged" tag appears.
Only then is a small run log sent at game over (score, events, time-left samples, fps, JS errors, device/browser, viewport). No IPs or other
personal data are stored, and normal players are never logged. If the network fails the end screen has a COPY LOG button.
The private viewer is at `/playtest` and needs the `PLAYTEST_KEY` environment variable (`api/playtest.js`, same Blob store as the leaderboard).

## Stack

Vanilla JS + a single HTML5 canvas. Pixel-art sprites are drawn procedurally at load,
sound is a tiny WebAudio synth, and the best score lives in `localStorage`.

## Credits

- Kenny's avatar and likeness: Kenny ([@kennyistyping](https://x.com/kennyistyping)), founder of poidh.
  All rights to the avatar belong to him; it is used here as fan art for his bounty.
- Everything else, code and art, is MIT licensed. See [LICENSE](LICENSE).
