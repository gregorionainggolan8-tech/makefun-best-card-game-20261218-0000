# Lantern Duel — a duel of four elements

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/gregorionainggolan8-tech/makefun-best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/gregorionainggolan8-tech/makefun-best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Bounty: https://make.fun/bounty/best-card-game-20261218-0000

An original card duel against Kairo, the Lantern Keeper, across three
moonlit shrines. Four suits — **Ember**, **Grove**, **Stone**, **Tide** —
beat each other in a ring (winning suit +3 power). Play up to two cards a
turn: strike an empty shrine to wound Kairo directly, or clash into a held
shrine where the higher power survives wounded. Chain **Harmony** (same
suit twice, +2 power) and **Flow** (values in sequence, draw a card), and
watch the forecast banner — it reveals Kairo's favoured play so you can
counter it. First to snuff the other's 28 life wins; after 12 rounds the
brighter lantern takes it.

## Play

Static files, no build step, no network. Serve the folder and open it:

```sh
node serve.ts        # then open http://localhost:8080
```

Mouse: click a card, then a shrine. Keys: `1`–`7` select, `Q`/`W`/`E`
play to a shrine, `Enter` end turn, `H` help, `R` restart.

## Layout

- `game/` — the playable game (`index.html` + ES modules in `game/src/`,
  one job per file: config, rng, deck, rules, engine, ai, layout, render,
  effects, input, audio, shots, main)
- `screenshots/` — real renders of the game (`?shot=cover|title|victory|defeat`)
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed. All art is drawn in code; all sound is synthesized.
