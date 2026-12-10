# PROOF OR RUG

A one-thumb mobile game for [poidh](https://poidh.xyz) — *pics or it didn't happen.*
Made for bounty [#1584, "Make the best poidh mobile game"](https://poidh.xyz/base/bounty/1584).

![Proof or Rug gameplay](screenshots/4-claim-fight.jpg)

## Play

Open the live link on your phone: **https://poidh-game.vercel.app**
(Desktop works too: WASD / arrow keys.)

## How it works

You are Kenny, a bounty hunter in a tiny poidh city. Bounty pins pop up with a ticking reward.
Drive into a pin's zone and Kenny snaps the proof while a claim ring fills. Fake-claim bots,
scammers and rug-pullers swarm the zone to steal it. Kenny auto-flashes and auto-bounces
basketballs at them, so you just hold the zone and survive. Finish a claim to cash out, chain
combos (up to ×6), and sprint to the next bounty. A run starts at 2 minutes (each claim adds time); lose all three
hearts and you got rugged.

- **One floating joystick.** Touch anywhere and drag. No buttons in play.
- **Everything else is automatic.** Claiming and attacking need no taps.
- The Ξ values are fictional **pts**. No wallet, no real money, nothing onchain.

## Run locally

No build and no dependencies. ES modules need http, not `file://`:

```bash
python3 -m http.server 8137
# open http://localhost:8137
```

Debug helpers: `/?debug` shows an FPS counter, `/?debug&auto` runs an autopilot.

## Stack

Vanilla JS + a single HTML5 canvas. Pixel-art sprites are drawn procedurally at load,
sound is a tiny WebAudio synth, and the best score lives in `localStorage`.

## Credits

- Kenny's avatar and likeness: Kenny ([@kennyistyping](https://x.com/kennyistyping)), founder of poidh.
  All rights to the avatar belong to him; it is used here as fan art for his bounty.
- Everything else, code and art, is MIT licensed. See [LICENSE](LICENSE).
