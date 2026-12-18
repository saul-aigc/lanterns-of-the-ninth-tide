# Lanterns of the Ninth Tide

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/saul-aigc/lanterns-of-the-ninth-tide/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/saul-aigc/lanterns-of-the-ninth-tide/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original, fully offline collectible-style card game for the desktop browser. Two tide-keepers duel on a moonlit sea; each carries twenty lanterns of life. A moon that cycles every round changes the price of every spell.

Everything lives in **one file** — `game/index.html` — with inline CSS, an inline classic script, CSS gradients and inline SVG art. No modules, no fetch, no fonts, images, CDNs or any network request. Open it straight from disk.

## Play

Open `game/index.html` in Chrome (double-click it in your file manager, or open the relative path `game/index.html` directly from disk). The 16:9 stage scales to the window and is designed for 1600×900.

1. Click **Play**.
2. Click a card in your hand, then click a glowing target (an empty slot on your side for creatures, a creature or the enemy keeper for spells).
3. Click one of your ready creatures, then click an enemy creature or the enemy keeper to attack.
4. Press **E** (or the End Turn button) when you are done. Niora, the AI keeper, then acts step by step.

| Key | Action |
| --- | --- |
| `1` – `7` | Select that card in your hand |
| `E` | End your turn |
| `Esc` | Cancel the current selection |

Hover any card to lift and enlarge it. Illegal moves shake and are explained in the log at the top right.

## Rules

- **Life 20 · deck of 20 · opening hand 4 · hand limit 7 · 4 creature slots per side.**
- Each turn you gain **1 energy** (it refills every turn, up to 8), draw a card and play cards until energy or cards run out.
- **Creatures** attack from the turn after they are played. Attacks against another creature hurt both creatures at once. Reduce the enemy keeper to 0 life to win.
- **Spells** come in four kinds: direct damage, healing, drawing cards and buffs.
- **The Moon.** The phase cycles every round: New → Waxing → Full → Waning. At **Full Moon**, Moon cards cost 1 less. At **New Moon**, Sun cards cost 1 less. Discounted cards show a green cost.
- **Keywords.** `Swift` — can attack the turn it is played. `Guard` — enemies must attack this creature before anything else. `Arrival` — an effect that fires when the card is played.
- An empty deck means every further draw costs you 1 more life than the last, so the tide always turns.

## Cards (16 distinct, 20 per deck)

| Cost | Name | Type | School | Rarity | Stats | Ability | Copies |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Tidepool Sprite | Creature | Moon | Common | 1/2 | — | 2 |
| 1 | Ember Gull | Creature | Sun | Common | 2/1 | Swift | 2 |
| 2 | Reedlight Ferryman | Creature | Neutral | Common | 2/3 | — | 2 |
| 2 | Mistvine Serpent | Creature | Moon | Common | 1/4 | Guard | 1 |
| 3 | Lantern Keeper | Creature | Sun | Rare | 2/3 | Arrival: restore 3 life to your hero | 1 |
| 3 | Shoal Dancer | Creature | Moon | Rare | 3/2 | Swift | 1 |
| 4 | Duskheron | Creature | Neutral | Rare | 3/4 | Arrival: draw a card | 1 |
| 4 | Saltplate Guardian | Creature | Sun | Rare | 3/5 | Guard | 1 |
| 6 | Ninth Tide Leviathan | Creature | Moon | Legendary | 6/6 | Arrival: deal 2 damage to all enemy creatures | 1 |
| 1 | Moonbeam | Spell | Moon | Common | — | Deal 2 damage to any target (3 at Full Moon) | 2 |
| 2 | Emberlash | Spell | Sun | Common | — | Deal 3 damage to a creature (4 at New Moon) | 1 |
| 1 | Tidal Mend | Spell | Moon | Common | — | Restore 4 life to your hero (6 at Full Moon) | 1 |
| 2 | Driftwood Scroll | Spell | Neutral | Common | — | Draw 2 cards | 1 |
| 2 | Gilded Wick | Spell | Sun | Rare | — | Give a friendly creature +2/+2 and Swift | 1 |
| 3 | Riptide | Spell | Moon | Epic | — | Deal 2 damage to all enemy creatures | 1 |
| 4 | Daybreak Lance | Spell | Sun | Epic | — | Deal 5 damage to any target (6 at New Moon) | 1 |

Every card has its own one-line flavor text, printed on the card face below the rules text.

## Project layout

```
makefun-card-game-glm/
├── game/index.html          the whole game (one file, no dependencies)
├── main.ts                  game summary + card validation + hand-in (Node 22, zero dependencies)
├── vendor/makefun-game.ts   make.fun's game library (copied in unchanged, unmodified)
├── LICENSE                  MIT
├── README.md                this file
└── screenshots/             01-title, 02-midgame-board, 03-victory, 04-defeat
```

### Validate the cards and hand in

Requires Node 22 or newer (type stripping is built in). No `npm install` needed.

```
node main.ts
```

It does three things:

1. Prints the game summary and the full card list, then checks counts (20 cards per deck, at least 14 distinct cards), unique names and ids, costs (integers, discounts never below 0), creature stats, spell effects, and that `game/index.html` embeds exactly the same card database.
2. Copies `game/` and `screenshots/` from beside `main.ts` into the output directory (`MAKEFUN_OUTPUT_DIR`, or `/output` when unset), replacing any earlier copies.
3. Writes `dossier.json` in that directory with `buildDossier` from the vendored `vendor/makefun-game.ts`, using caps `{ text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 }`.

Exit code 0 means every card check passed and the dossier was written; anything else is 1.

## Source outline of `game/index.html`

| Section | What it does |
| --- | --- |
| `<style>` | Stage scaling, night-sea and table, card faces (rarity frame colors, school gems, separate rules and flavor boxes), hand fan, hero plates, moon strip, log, floating numbers, overlays |
| `<svg id="bg">` | Layered background: sky gradient, stars, horizon glow, drifting sea waves, glowing lanterns |
| `id="card-db"` | The card database as inline JSON (validated by `main.ts`) |
| DATA / HELPERS / STATE | Card and phase tables, effective costs, deck shuffling, turn and draw logic |
| CARD PLAY (rules) | Playing creatures, casting spells, damage, healing, deaths, attacks |
| ART / RENDER | Inline SVG art per card, hand fan, boards, hero plates, moon phase, log, legal-target highlights, floating numbers and sparks |
| PLAYER INPUT | Click-to-select then click-target, keyboard shortcuts, illegal-move feedback |
| AI | Niora: picks affordable cards, sensible targets and attacks, acts with visible step-by-step delays, always ends her turn |
| WIRING | Event delegation, resize, boot |

## Screenshots

| File | Shows |
| --- | --- |
| `screenshots/01-title.jpg` | Title screen with Play and How to Play |
| `screenshots/02-midgame-board.jpg` | A busy board in round 4+ with three or more creatures per side and damage in flight |
| `screenshots/03-victory.jpg` | Victory screen |
| `screenshots/04-defeat.jpg` | Defeat screen |

## License

MIT — see `LICENSE`.
