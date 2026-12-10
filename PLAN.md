# PROOF OR RUG — build plan
Bounty: https://poidh.xyz/base/bounty/1584 ("Make the best poidh mobile game") · deadline **Sat Dec 12 2026, 11:59pm PST** · plan written Dec 9.
Repo (after OK): `50thycal/poidh-game`, MIT · Host: Vercel static · Zero deps, zero build step.

> Privacy: no personal details (names, emails, handles of the builder) in any file, commit, README or OG image. Credit only "Kenny (@kennyistyping), founder of poidh" for the avatar.

---
## 1. Pitch + core loop

**Pitch.** You are Kenny the monkey, a bounty hunter driving/sprinting around a tiny poidh city. Bounty pins pop up with a ticking ETH reward. Roll into a pin's zone and Kenny auto-snaps the photo-proof while a claim ring fills. But scammers, fake-claim bots and rug-pullers swarm the zone to steal the claim: Kenny auto-flashes and auto-bounces basketballs at them while you hold the zone. Finish the claim, cash the ETH, chain combos, dash to the next bounty. ONE thumb, ONE joystick. Pics or it didn't happen.

**Run = ~90 s, one timer, one loop** (no separate modes — defend IS the claiming):
1. `0:00` Tap to start. Map has 3 bounty pins live; each shows `Ξ0.0xx` ticking UP (value grows the longer it sits, so risk/reward of ignoring it).
2. **Drive**: joystick steers Kenny (momentum, drift-y Crazy-Taxi feel, speed lines, little dust). Nearest pin has an edge-of-screen arrow.
3. **Enter zone** → claim ring starts filling (~4 s base). Leaving the zone: ring drains slowly (not reset), so dipping out to dodge is allowed.
4. **Defend**: while in zone, enemies spawn at the zone edge and walk to Kenny/ring. Kenny auto-targets nearest: camera flash (short cone, stun+damage) and basketball (bouncing projectile, pierces 1). Enemy touching Kenny = drains ring + knocks back + costs HP/combo; no death-spiral: lose all 3 "hearts" (shown as pic frames) = run over.
5. **Claim complete** → "CLAIMED" stamp + ETH payout flies to the HUD, combo +1, zone clears with a screen-wide flash, new pin spawns. Claim speed ramps (each claim a bit more enemies, a bit less time).
6. `1:30` timer ends (or hearts gone) → End screen. Each claim adds ~+3 s so good play can stretch to ~120 s; cap 150 s.

**Score** = Σ(claim ETH × combo multiplier) + kills. Combo multiplier grows per claim in a row without taking a hit; a hit drops it to ×1. Display ETH as a fun number (e.g. `Ξ0.0042` style), clearly "points," not real money.

---
## 2. Controls (hard rules)
- ONE floating joystick, **bottom-centre**: base drawn at bottom-centre as a resting hint ("drag"); touch ANYWHERE in the lower 45% re-anchors it where the thumb lands (floating), max radius ~56 css px, deadzone 8%.
- NO buttons in play. Start / restart = tap anywhere on overlay (the only non-joystick taps, on menus).
- Claim = automatic in zone. Attack = automatic (nearest enemy in range, fire rate fixed).
- Pointer Events (`pointerdown/move/up/cancel`) with `setPointerCapture`; ignore secondary pointers; `touch-action:none`; also WASD/arrows + mouse-drag for desktop testing.
- Prevent: scroll/bounce, pinch-zoom, double-tap-zoom, long-press menu, text selection (`user-select:none`, `-webkit-touch-callout:none`, `overscroll-behavior:none`, viewport `user-scalable=no, viewport-fit=cover`).
- Safe areas: HUD padded with `env(safe-area-inset-*)`.

---
## 3. Systems (deliberately small)

| System | Spec |
|---|---|
| Map | Single scrolling top-down city, ~1600×1600 world units, grid roads + building blocks + a few props (palm, car, basketball hoop). Camera follows Kenny w/ lerp + look-ahead. Everything is drawn from rects/paths, pre-rendered once to an offscreen canvas. Buildings block movement (simple AABB push-out). |
| Bounty pins | 3 live at once, spawn on road tiles ≥ 400 units apart. Pin = rotating pin icon + `Ξ` value ticking up 1 step/0.5 s. Zone radius ~90. Titles are flavor text ("snap a pic of a dog in a hat"). |
| Claim ring | Ring around the zone fills while Kenny is inside; drains at 0.5× outside. Fill time 4 s → down to 2.8 s over the run. |
| Enemies (3 types max) | **Fake Claim Bot** (grey square AI-slop face, slow, 1 HP) · **Scammer** (hoodie, faster, 2 HP, zig-zag) · **Rug** (big, slow, 5 HP, on death spawns 2 bots — the "rug pull"). Spawn only in/near an active zone while claiming; a trickle of 1–2 wanderers outside to keep tension. Cap 30 alive. |
| Auto-attack | Flash: cone in facing dir to nearest enemy, 0.7 s cd, 1 dmg + 0.4 s stun. Basketball: bounces toward nearest, 1.1 s cd, 2 dmg, one pierce. Both pure auto-aim. |
| Upgrades (max 2, instant, no menu) | After claim #3 and #6, a **floating pickup** appears on the road: "Rapid flash" (cd −30%) and "Extra ball" (+1 ball). Driving over it picks it up. That's all the progression. |
| Hearts | 3. Enemy contact = lose half-heart-equivalent? **No — keep simple: contact = −1 heart + 1 s invuln + knockback.** Heart pickup: none. |
| Combo / score | See §1. HUD: big score top-centre, combo `x3` pulsing, timer ring, hearts, Ξ total. |
| End screen | Big stamp "PROOF OR RUG" + result line ("CLAIMS 7 · KILLS 63 · Ξ0.0342"), grade (S/A/B/C), new-best flag, localStorage high score (`porug.best`), Kenny pose, bounty link, "tap to run it back". **Designed to be the screenshot**: Kenny sprite large, confetti, score centered, bounty URL footer, no UI chrome clutter. |

Tuning goal: first 20 s trivially fun, first claim can't fail, by claim 4 enemies force actual routing.

---
## 4. Tech

- Single page, HTML5 `<canvas>`, vanilla ES modules, **no build, no deps**. Opens by double-clicking / any static host.
- Canvas sized to `window.innerWidth/Height × min(devicePixelRatio, 2)`; CSS size 100dvw×100dvh; resize + orientationchange handlers; game logic in world units, never pixels. Portrait primary, landscape works.
- Fixed-timestep update (1/60, clamp dt to 50 ms), rAF render. Object pools / arrays with swap-remove; **no per-frame allocations** in hot loops; cull offscreen; pre-render map + sprites to offscreen canvases; cap particles (~300). Avoid `shadowBlur` and filters. Target 60 fps on mid phones; add `?debug` FPS counter. Adaptive: if avg dt > 22 ms for 2 s, halve particles + drop shake blur.
- Audio (optional, last): tiny WebAudio synth (shutter click, bonk, coin ding, rug-pull boom); unlock on first tap; mute persisted. Never blocks gameplay.
- Haptics: `navigator.vibrate(10)` on hit/claim where supported.
- Pause on `visibilitychange`.

**File layout**
```
poidh-game/
  index.html          # canvas, meta, OG tags, bounty link, inline CSS
  LICENSE             # MIT
  README.md           # what/how-to-play/credits/bounty link/dev notes
  PLAN.md
  vercel.json         # optional: just cleanUrls/headers (not required)
  og.png              # 1200x630
  favicon.png / icon-192.png
  assets/
    kenny-avatar.png  # circular-cropped real avatar (HUD/UI only)
  src/
    main.js           # boot, loop, state machine (title/play/end)
    input.js          # floating joystick + keyboard
    world.js          # map gen/pre-render, collision
    kenny.js          # player physics + procedural sprite
    bounty.js         # pins, zones, claim ring
    enemies.js        # 3 types, spawner
    combat.js         # auto-attack, projectiles, damage
    fx.js             # shake, particles, floaters, hit-stop
    hud.js            # HUD, end screen
    audio.js          # optional sfx
    store.js          # localStorage best
```
Plain `<script type="module">`; if module loading across files is a problem for file:// testing, concatenate manually — not a build step.

**index.html must include:** `<meta viewport>`, `og:title/description/image/url/type`, `twitter:card=summary_large_image`, `twitter:image`, absolute OG image URL (set after Vercel URL is known), visible `<a href="https://poidh.xyz/base/bounty/1584">` (title screen footer + end screen), `<noscript>` fallback.

---
## 5. Kenny — art plan (spend the most polish here)

**Reference** (screenshot, pinned-post/profile avatar, circular): painted/pixel-ish monkey head, 3/4 front, olive-grey-green circular background. Details to match:
- Brown monkey face with lighter tan muzzle/face patch; small round ears.
- **Red Santa hat** with fat **white fur trim** and white pom-pom drooping to the upper right, white speckle "snow" dots.
- **Teal/cyan sunglasses** — wide, flat, slightly wraparound; light glint.
- **A wide black smile** (thin upturned grin, NOT a mustache) over the tan muzzle, directly under the glasses.
- Body at bottom: **red-and-white diagonal sash** (bottom-left → top-right across chest), cream/yellow shoulder.
- **Orange basketball** (black seams) held at lower-left.

**Palette (sample from the image, don't invent):** hat red `#d8352f`-ish, fur white `#f4efe6`, fur shadow `#cfc7b8`, fur-brown `#8a5a3c`, muzzle `#c99a6b`, glasses `#33c6c9` / glint `#bff3f3`, smile `#14110f`, sash red `#c8383a` + cream, ball `#e8641e` + seams `#1a1210`, BG olive `#7d7a64`.

**Use of the real avatar:** `assets/kenny-avatar.png`, circular crop (CSS `border-radius:50%`), only for HUD portrait (hearts frame / combo badge), title screen, end screen, and OG image. Crop from the screenshot's profile avatar (approx. x 25–265, y 428–676 on the displayed image; ×1.02 for original pixels), or better: ask the user for a clean download of the avatar (see Decisions). README credits it as Kenny's own avatar used with intent to honor him; no third-party assets anywhere else (satisfies the bounty's asset clause).

**In-game sprite (redrawn, procedural pixel art on canvas, ~32×32 logical px, scaled 3–4× with `imageSmoothingEnabled=false`):**
- Build once into offscreen canvases from palette-indexed string arrays (a tiny pixel-map in code, no image files needed): `idle` ×2 frames, `walk` ×4 frames (body bob + ball bounce), `flash` ×2 (camera/hand up, white burst), `hurt` ×1, `celebrate` ×2 (ball raised, hat pom bounce).
- 4-direction look: draw face front for down/up-left/right (flip horizontally for left); top-down game, so character is "3/4 front" always — cheaper and matches the avatar.
- Squash & stretch on accel / stop / claim; hat pom-pom as a secondary-motion spring (2 frames of lag); drop-shadow ellipse; ball bounces on a sine under him; glasses glint sweep every ~3 s.
- Driving feel: no car — Kenny **sprints on a scooter-less run with a dust trail**; the "Crazy Taxi" feel comes from momentum, drift, speed lines, camera look-ahead, and arrow-guided pins. (If time: tiny skateboard under his feet = 4 extra px rows; decide at M2.)
- Fallback if the pixel redraw is rough by end of Day 1: draw the avatar circle on a bobbing body (rect + sash + ball). Still looks like Kenny.

Enemy art: simple flat shapes with one iconic detail each (bot = grey screen face with `:)`; scammer = hoodie + `$` eyes; rug = rolled carpet with angry face). Max 15 min each.

---
## 6. Poidh requirements checklist (acceptance)
- [ ] Playable in a phone browser (iOS Safari + Android Chrome), portrait, no install
- [ ] Intuitive touch controls: one floating joystick, first-time hint "drag to drive"; works first try with no tutorial text beyond one line
- [ ] Clearly poidh-themed (bounties, claims, ETH ticker, pics-or-it-didn't-happen text, Kenny)
- [ ] `LICENSE` file = MIT
- [ ] Open Graph image 1200×630 that references the bounty (Kenny + "PROOF OR RUG" + "poidh bounty #1584" + poidh.xyz)
- [ ] OG tags in `<head>` w/ absolute URLs; verify via unfurl preview (opengraph debugger / paste link in X draft)
- [ ] Visible link to https://poidh.xyz/base/bounty/1584 on title screen + end screen + README
- [ ] Open-source repo public, README with play link + bounty link + how to play
- [ ] Claim package = screenshot (end screen, phone-sized) + live game URL + repo URL
- [ ] **User submits the on-chain claim themselves. We never sign, connect a wallet, or touch crypto.** Game has NO wallet / web3 code; ETH numbers are fiction.

---
## 7. Differentiation (14 other claims: snap/catch/runner/3D)
Ranked by value ÷ effort (build top-down; stop when time is out):

1. **Kenny himself, polished** (sprite + avatar HUD) — high / med
2. **Hit-stop (40–60 ms freeze) on kills & claims** — high / trivial
3. **Screen shake** (trauma-based, decays) on hits, rug-pull, claim — high / trivial
4. **Camera flash effect**: full-screen white pop + radial vignette on claim and each flash attack — high / low
5. **Hit sparks + damage numbers + enemy squash/knockback/flash-white** — high / low
6. **Claim stamp**: giant "CLAIMED" stamp slams onto screen w/ shake + polaroid frame snapping onto the world (the "pic" being taken) — high / low
7. **Drift/momentum driving + speed lines + dust + look-ahead camera** — high / med (it's the Crazy-Taxi feel)
8. **Combo counter that grows, shakes and changes color; Ξ payout floaters flying to HUD** — med / low
9. **Rug-pull enemy** (bursts into smaller bots w/ carpet-roll gag) — med / low
10. **Juicy end screen w/ grade, confetti, new-best, polaroid-style layout** — high (it's the screenshot) / low
11. **WebAudio sfx** (shutter, bonk, coin) — med / low
12. **Day/neon palette shift as combo grows** — low / low (cut first)
13. Fun copy: bounty titles, enemy taunts ("rug incoming"), end-screen quips — med / trivial

---
## 8. Build order & time boxes (PST)

**Day 1 — Wed Dec 9 (remaining evening, ~4 h): playable skeleton**
- [ ] 0:30 index.html, canvas scaling/DPR, loop, state machine, MIT LICENSE, README stub
- [ ] 1:00 floating joystick + Kenny movement w/ momentum; world + camera + building collisions
- [ ] 0:45 bounty pin + zone + claim ring + arrow indicator; claim completes → score
- [ ] 1:00 enemies (bot only) + spawner + auto-flash + damage + hearts
- [ ] 0:45 localStorage best, end screen v0. **M1 (tonight): full loop playable in phone viewport.**

**Day 2 — Thu Dec 10 (~8 h): content + Kenny + juice**
- [ ] 2:00 Kenny pixel sprite + animations + avatar crop/HUD
- [ ] 1:00 scammer + rug enemies, basketball attack, 2 upgrade pickups
- [ ] 1:30 juice pass: hit-stop, shake, sparks, flash, claim stamp, floaters (items 2–6, 8)
- [ ] 1:00 drift feel, speed lines, dust, camera look-ahead
- [ ] 1:00 difficulty ramp + timer extension + tuning. **M2: feature-complete & fun.**
- [ ] 1:30 phone testing + fixes (see §Testing)

**Day 3 — Fri Dec 11 (~6 h): polish + ship candidate**
- [ ] 1:30 end screen / title screen polish, copy, grades, confetti
- [ ] 1:00 WebAudio sfx + mute
- [ ] 1:00 OG image 1200×630 (render via canvas/HTML screenshot) + favicon + meta tags + README + credits
- [ ] 1:00 perf pass (60 fps check, particle caps, adaptive quality)
- [ ] 0:30 **[NEEDS USER OK]** create public repo, push, Vercel deploy. **M3: live URL by Fri night.**
- [ ] 1:00 test live URL on real phone(s); fix

**Day 4 — Sat Dec 12 (buffer, hard stop 6 pm PST for claim)**
- [ ] Bug fixes only, no new features after noon
- [ ] Take final screenshot from live game (phone-sized end screen)
- [ ] OG unfurl check, README links check, repo public check
- [ ] **User submits claim** (screenshot + live URL + repo URL) — target before 6 pm PST, far ahead of 11:59 pm PST deadline

**Cut-list (drop in this order if behind):**
1. Day/neon palette shift · 2. WebAudio · 3. Upgrade pickups · 4. Rug enemy (keep bot + scammer) · 5. Basketball (keep flash only) · 6. Drift tuning (keep simple accel) · 7. Scammer (bots only) · 8. Pixel redraw → bobbing avatar-circle sprite · 9. Landscape support.
**Never cut:** joystick, auto-claim, auto-attack, avatar/Kenny, hit-stop+shake, end screen, OG image, MIT, bounty link.

---
## 9. Testing plan
- In-app browser (Claude_Browser): `resize_window` mobile preset (375×812) + custom 390×844, 360×740, tablet 768×1024, and landscape 812×375; screenshot title/play/claim/end states each milestone.
- Touch emulation: preset enables touch points; verify joystick via `computer` drag from bottom-centre; check no page scroll/zoom, no selection menu.
- Console: zero errors; `?debug` FPS counter ≥ 55 on emulated device; check no GC spikes (no allocations in loop).
- Checks: safe-area padding, HUD not clipped, DPR 1/2/3 crispness, resize/rotate mid-run, background/foreground pause, localStorage blocked (try/catch fallback), audio unlock on first tap.
- Gameplay checks: first claim winnable idle-ish; enemy cap holds; no stuck-in-wall; pins never spawn in buildings/unreachable; run length 75–120 s.
- Real device: user opens live URL on own phone (iOS Safari + Android Chrome if possible); report FPS feel + controls.
- Final: screenshot of end screen; unfurl preview of URL for OG; README links click-through.

---
## 10. Deployment (each needs user's explicit OK before executing)
- [ ] **OK needed:** `git init` + first commit in `/Users/50thycal/Desktop/poidh-game`
- [ ] **OK needed:** create public GitHub repo `50thycal/poidh-game` (MIT) and push
- [ ] **OK needed:** Vercel static deploy (no build; output dir `.`), get production URL
- [ ] After URL known: set absolute `og:image`/`og:url`, redeploy (OK covered by the above deploy OK if user says so)
- [ ] Verify live URL on a phone; check unfurl
- Not done by us: submitting the poidh claim, any wallet/signing, any X post (separate OK per the usual operator rules).

---
## Decisions (RESOLVED by user, Dec 9: "yes to all, default options")
1. Avatar: user sent a second profile screenshot (saved at `/Users/50thycal/.claude/uploads/b02bb738-51a0-4b27-bd7c-dcdd21e7905b/74cfa1c3-image.png`, 920x2000-ish, avatar at approx x 20-205, y 332-525). No clean download provided, so crop from the screenshot; swap in a clean file later if one appears.
2. GitHub repo `50thycal/poidh-game` (public, MIT) + Vercel static deploy: **approved** (user said yes). Still never sign or submit the poidh claim; user does that.
3. Title: "Proof or Rug".
4. Kenny on foot with drift-y momentum (no vehicle).
5. ETH shown as fictional in-game numbers (label "pts" in README so it is clear it is not real money).
6. Kenny's avatar and name in game and README: approved; README credits him.

---
## STATUS (Dec 10): M2 reached
Built: full loop (drive, claim ring, zone swarm, auto flash + basketball, 3 enemy types, 2 pickups, combo, timer, hearts, end screen with localStorage best), Kenny pixel sprite + avatar HUD, hit-stop/shake/sparks/flash/CLAIMED stamp/polaroid snap, WebAudio sfx, speed lines/dust.
Not done yet (Day 3): OG image 1200x630 + og.png, README, perf pass on a real phone, then repo/Vercel (needs explicit go; og:url/og:image are placeholders in index.html).
Dev: `python3 -m http.server 8137` then open `/?debug` (FPS) or `/?debug&auto` (autopilot); `window.__step(sec)` advances the sim deterministically.
Joystick floats under the thumb anywhere (superset of bottom-centre hint).
