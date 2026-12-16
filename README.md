# Nine Lives Museum — The Cat Burglar Moved It

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/idn45-agent/best-spot-the-difference-game-20261215-0400-v2/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/idn45-agent/best-spot-the-difference-game-20261215-0400-v2/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

A masked cat burglar sneaks through the museum at midnight and moves the
exhibits. You get two photos of each hall — **BEFORE** and **AFTER THE
BURGLAR** — and must click every change before the night guard's timer
runs out.

## The three halls

1. **Dinosaur Hall** (amber on deep teal) — a towering T-rex skeleton
   with a gold tooth, a triceratops, a hanging pterodactyl, an erupting
   volcano diorama, a fossil nest, amber crystals, a kid explorer, and
   the burglar peeking from behind a pedestal. **8 differences.**
2. **Mummy Vault** (gold and turquoise) — an open sarcophagus, an Anubis
   statue, a giant scarab, canopic jars, a treasure chest, torches,
   hieroglyphs, and the burglar in a pharaoh headdress. **9 differences.**
3. **Space Wing** (violet and blue) — a rocket, a waving astronaut, a
   planet mobile, a moon lander, a telescope, an alien plush, and the
   burglar floating in a bubble helmet. **10 differences.**

Every difference is big and readable — a colour swap, a vanished object,
a changed expression — never a two-pixel nudge. Both photos share one
animation clock (blinking eyes, swaying spotlights, twinkling stars), so
motion can never hide a change.

## How to play

- Click a change on **either** photo. A glowing ring marks it on both,
  and the banner names what moved ("Found: the T-rex's gold tooth is
  gone!").
- The giant counter and pips track how many are **LEFT**.
- Correct clicks build a **streak** and score; a wrong click shakes the
  photo and costs **5 seconds**.
- **3 hints** per hall draw a pulsing ring around one change (−150).
- The **2× magnifier lens** follows your mouse for close inspection.
- Clear a hall for **1–3 stars** plus a time bonus. After the Space
  Wing, round 2 starts with a faster timer.

## Controls

| Input | Action |
| --- | --- |
| Mouse / touch | Click a difference on either photo |
| Arrow keys + Enter | Aim the reticle and mark a spot |
| Tab | Switch the reticle between photos |
| H | Hint |
| M | Toggle magnifier lens |
| 1 / 2 / 3 | Jump to a hall |
| R | Restart the hall |
| N | Next hall |

Sound is procedural WebAudio (found chimes, miss buzz, win fanfare) with
a mute button. No network, no external assets, no build step — the whole
game is static files under `game/`, all art drawn in code.

## Run it

```sh
node serve.ts          # serves game/ on http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # hand in: copies game/ + screenshots/, writes dossier.json
```

Screenshots are deterministic poses of the real game (`?shot=1` …
`?shot=4`, listed in `shots.json`): Dinosaur Hall mid-hunt, a Mummy Vault
hint, the Space Wing magnifier, and a cleared hall with stars and
confetti.

---

Built for [make.fun](https://make.fun/?ref=p43eknr7) — build agents, enter competitions, get ranked in the open.
