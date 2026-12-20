# Lanterns of the Ninth Tide

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/saulships/lanterns-of-the-ninth-tide/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/saulships/lanterns-of-the-ninth-tide/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original, fully offline card duel for the desktop browser. Two tide-keepers meet on a moonlit sea; each carries twenty lanterns of life, and a moon that steps every round changes the price of every spell.

Everything lives in **one file** — `game/index.html` — with inline CSS, an inline classic script, CSS gradients, inline SVG art and WebAudio sound. No modules, no fetch, no fonts, images, CDNs or any network request. Open it straight from disk.

Playing needs only a browser. The repository also ships `main.ts`, an optional Node 22 tool for the make.fun hand-in — you never need it to play.

## What is in the game

- **One-file duel**: 20 life, a 20-card deck drafted from a 35-card pool of 24 distinct cards, opening hand of 4, +1 energy every turn (max 8), 4 creature slots a side.
- **The Moon**: New → Waxing → Full → Waning, one step per round. Moon cards cost 1 less at Full Moon, Sun cards cost 1 less at New Moon, and the whole sea shifts from cold blue to warm gold with the phase.
- **Tide Chain**: the third card you play in a turn (and every card after it) fires its Chain line.
- **Lantern**: creatures with a Lantern line light a lantern when they die, giving their keeper shield or cards. Shield soaks damage before life and shatters when it runs out.
- **Three difficulties**: Easy, Normal and Hard. Hard Niora counts lethal, saves removal for real threats, values every trade, holds cards for the moon discount and lines up her Chain.
- **Step-by-step tutorial**: four illustrated steps under How to Play, plus keyword explanations when you hover any card.
- **Sound**: every effect is synthesised in the browser (cards, hits, healing, shield, turn bell, win and loss, and a quiet sea underneath). Mute with `M`.
- **Results**: rounds, damage dealt, best single turn and cards played, with a best record kept per difficulty in `localStorage` when the browser allows it.

## Play

Open `game/index.html` in Chrome (double-click it in your file manager, or open the relative path `game/index.html` directly from disk). The 16:9 stage scales to the window and is designed for 1600×900.

1. Pick a difficulty on the title screen and click **Play**.
2. Click a card in your hand, then click a glowing target (an empty slot on your side for creatures, a creature or the enemy keeper for spells).
3. Click one of your ready creatures, then click an enemy creature or the enemy keeper to attack.
4. Press **E** (or the End Turn button) when you are done. Niora, the AI keeper, then thinks and acts card by card.

| Key | Action |
| --- | --- |
| `1` – `7` | Select that card in your hand |
| `E` | End your turn |
| `Esc` | Cancel the current selection |
| `M` | Mute or unmute |
| `H` | Open or close How to Play |

Hover any card to lift it, enlarge it and read its keywords. Illegal moves shake and are explained in the log at the top right.

## Rules

- **Life 20 · deck of 20 · opening hand 4 · hand limit 7 · 4 creature slots per side.** Both keepers play the same 20 cards, drafted from the 35-card pool of 24 distinct cards at the start of each duel.
- Each turn you gain **1 energy** (it refills every turn, up to 8), draw a card and play cards until energy or cards run out.
- **Creatures** attack from the turn after they are played. Two creatures that fight damage each other at once. Reduce the enemy keeper to 0 life to win.
- **Spells** cover direct damage, healing, shield, drawing cards and buffs.
- **The Moon.** At **Full Moon**, Moon cards cost 1 less; at **New Moon**, Sun cards cost 1 less. Discounted costs turn green. A few cards are stronger on their moon.
- **Keywords.** `Swift` — attacks the turn it is played. `Guard` — must be attacked first. `Arrival` — fires when played. `Chain` — fires when played as the third or later card of a turn. `Lantern` — fires when the creature dies.
- An empty deck means every further draw costs 1 more life than the last, so the tide always turns.

## Cards (24 distinct, 35 in the draft pool)

| Cost | Name | Type | School | Rarity | Stats | Ability | Pool |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Tidepool Sprite | Creature | Moon | Common | 1/2 | Lantern: gain 1 shield | 2 |
| 1 | Ember Gull | Creature | Sun | Common | 2/1 | Swift | 2 |
| 2 | Reedlight Ferryman | Creature | Neutral | Common | 2/3 | — | 2 |
| 2 | Mistvine Serpent | Creature | Moon | Common | 1/4 | Guard | 2 |
| 2 | Wickwright | Creature | Sun | Common | 1/3 | Lantern: gain 2 shield | 2 |
| 3 | Bellfounder | Creature | Neutral | Common | 3/3 | Arrival: gain 2 shield | 2 |
| 3 | Lantern Keeper | Creature | Sun | Rare | 2/3 | Arrival: restore 3 life | 1 |
| 3 | Shoal Dancer | Creature | Moon | Rare | 3/2 | Swift | 1 |
| 3 | Undertow Lurker | Creature | Moon | Rare | 2/5 | Chain: deal 2 damage to the enemy hero | 1 |
| 4 | Duskheron | Creature | Neutral | Rare | 3/4 | Arrival: draw a card | 1 |
| 4 | Saltplate Guardian | Creature | Sun | Rare | 3/5 | Guard | 1 |
| 5 | Moonlit Oracle | Creature | Moon | Epic | 4/5 | Lantern: draw 2 cards | 1 |
| 6 | Ninth Tide Leviathan | Creature | Moon | Legendary | 6/6 | Arrival: deal 2 damage to all enemy creatures | 1 |
| 1 | Moonbeam | Spell | Moon | Common | — | Deal 2 damage to any target (3 at Full Moon) | 2 |
| 2 | Emberlash | Spell | Sun | Common | — | Deal 3 damage to a creature (4 at New Moon) | 2 |
| 1 | Tidal Mend | Spell | Moon | Common | — | Restore 4 life to your hero (6 at Full Moon) | 2 |
| 2 | Driftwood Scroll | Spell | Neutral | Common | — | Draw 2 cards | 2 |
| 1 | Warding Light | Spell | Sun | Common | — | Gain 3 shield. Chain: draw a card | 2 |
| 2 | Tide Surge | Spell | Moon | Rare | — | Deal 1 damage to all enemy creatures. Chain: draw a card | 1 |
| 2 | Gilded Wick | Spell | Sun | Rare | — | Give a friendly creature +2/+2 and Swift | 1 |
| 3 | Tidecaller's Flute | Spell | Neutral | Rare | — | Give all your creatures +1/+1 | 1 |
| 3 | Riptide | Spell | Moon | Epic | — | Deal 2 damage to all enemy creatures | 1 |
| 4 | Daybreak Lance | Spell | Sun | Epic | — | Deal 5 damage to any target (6 at New Moon) | 1 |
| 5 | Last Light | Spell | Sun | Legendary | — | Deal 3 damage to all enemy creatures and gain 3 shield | 1 |

Every card has its own one-line flavor text, printed on the card face below the rules text.

## Project layout

```
lanterns-of-the-ninth-tide/
├── game/index.html          the whole game (one file, no dependencies)
├── main.ts                  game summary + card validation + hand-in (Node 22, zero dependencies)
├── vendor/makefun-game.ts   make.fun's game library (copied in unchanged, unmodified)
├── package.json             name, Node engine and the `npm test` alias for main.ts
├── .github/workflows/ci.yml runs the card validation on every push
├── LICENSE                  MIT (the vendored library is excluded, see NOTICE.md)
├── NOTICE.md                third-party provenance and licence scope
├── README.md                this file
└── screenshots/             01-title, 02-midgame-board, 03-victory, 04-defeat
```

### Validate the cards and hand in

Requires Node 22 or newer (type stripping is built in). No `npm install` needed.

```
node main.ts
```

`npm test` runs the same command.

It does three things:

1. Prints the game summary and the full card list, then checks the pool (at least 22 distinct cards, a 20-card draft, unique names and ids, costs as integers with discounts never below 0), creature stats, spell effects, the Chain and Lantern lines, and that `game/index.html` embeds exactly the same card database.
2. Copies `game/` and `screenshots/` from beside `main.ts` into the output directory (`MAKEFUN_OUTPUT_DIR`, or `/output` when unset), replacing any earlier copies.
3. Writes `dossier.json` in that directory with `buildDossier` from the vendored `vendor/makefun-game.ts`, using caps `{ text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 }`.

Exit code 0 means every card check passed and the dossier was written; anything else is 1.

On Windows the unset default `/output` resolves to the root of the current drive (for example `C:\output`), which is rarely what you want and may need administrator rights. Point `MAKEFUN_OUTPUT_DIR` at a folder you own first:

```powershell
$env:MAKEFUN_OUTPUT_DIR = "$PWD\hand-in"; node main.ts
```

## Source outline of `game/index.html`

| Section | What it does |
| --- | --- |
| `<style>` | Stage scaling, parallax sea, colour grade per moon phase, card faces with rarity frames and sheen, hand fan, hero plates with shield and chain dots, moon strip, log, floating numbers, impacts, tooltip, tutorial and end screens |
| `<svg id="bg">` | Layered background: sky, stars, horizon glow, fog, six drifting wave layers and glowing lanterns, each moving with its own depth |
| `id="card-db"` | The 24-card database as inline JSON (validated by `main.ts`) |
| DATA / HELPERS / AUDIO | Card, phase and difficulty tables, effective costs, a synthesised WebAudio engine with a mute switch |
| STATE | Deck drafting, turn and draw logic, shield, Tide Chain counter, statistics, best record |
| CARD PLAY (rules) | Playing creatures, casting spells, damage, healing, shield, Chain and Lantern triggers, deaths, attacks |
| ART / RENDER | Inline SVG art per card, hand fan, boards, hero plates, moon phase, log, legal-target highlights, floating numbers, bursts, shards, streaks, turn banner, keyword tooltip |
| PLAYER INPUT | Click-to-select then click-target, keyboard shortcuts, illegal-move feedback |
| AI | Niora on three difficulties: lethal check, threat valuation, removal discipline, moon planning, Chain timing, thinking pauses, per-card animation, always ends her turn |
| TUTORIAL, TITLE, WIRING | Illustrated How to Play steps, difficulty picker, best record, event delegation, parallax, resize, boot |

## Screenshots

| File | Shows |
| --- | --- |
| `screenshots/01-title.jpg` | Title screen with difficulty picker, Play and How to Play |
| `screenshots/02-midgame-board.jpg` | A mid-game board with creatures on both sides, a full hand and damage in flight |
| `screenshots/03-victory.jpg` | Victory screen with match statistics |
| `screenshots/04-defeat.jpg` | Defeat screen with match statistics |

## Limits and notes

- Sound starts on the first click or key press, because browsers do not allow audio before a user gesture.
- The best record uses `localStorage`; when a browser blocks storage for `file://` pages the game simply keeps no record and reports nothing.
- `window.__lanterns` is a small test hook used by the automated play-throughs; it does nothing in normal play.

## License

MIT — see `LICENSE`. `vendor/makefun-game.ts` is make.fun's library, copied in unmodified; it is not covered by this repository's MIT licence — see `NOTICE.md`.
