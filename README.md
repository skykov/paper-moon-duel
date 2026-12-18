![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/skykov/paper-moon-duel/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/skykov/paper-moon-duel/reward.svg)
Entered in [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000) on make.fun.

# Paper Moon Duel — a lantern-lit card duel

You are the **Moonkeeper**. The Ink Fox has stolen the last paper moon from
the night market — win it back, one glowing card at a time.

A complete, original, offline card game for desktop browsers. No build step,
no network requests, no libraries: open `game/index.html` (or serve `game/`
with any static server) and play with mouse or keyboard.

## How it plays

- **Goal:** bring the Ink Fox to 0 life (26 on Standard) before it does the same to you.
  Three difficulties (Story / Standard / Master) set the Fox's life and cunning.
- **Lantern light** pays for cards; it grows by 1 each of your turns (up to 7)
  and refills. **Kindle** spends 2 light to draw, once a turn.
- **The moon phase turns every round** — Ember ▲, Tide ●, Leaf ◆, Star ✦ —
  and cards of the glowing suit cost 1 less. Planning your hand around the
  moon is the heart of the game.
- **24 original cards** across four suits told apart by colour *and* shape:
  allies with attack/health and keywords (**Swift, Guard, Ward, Drain,
  Spark**), plus spells that burn, bounce, buff, heal and draw.
- **A readable opponent:** the Fox's hand is always on the table as card
  backs, and its **intent** for next turn is written under its name —
  read it, shield up, or race it.
- Title screen, a table showing both hands, life/shield/deck totals, floating
  damage numbers, synthesized paper-and-lantern sounds (mutable), a help
  overlay (H), full keyboard play (1–7, Space, Esc), and win / loss / draw
  screens with duel statistics.

## Layout

- `game/index.html` — screens and table markup
- `game/css/style.css` — night-market table, paper cards, animations
- `game/js/cards.js` — the card catalogue and deck list
- `game/js/state.js` — pure duel rules (no DOM; headless-testable)
- `game/js/ai.js` — the Ink Fox: plays, trades, telegraphs intent
- `game/js/render.js` — card faces, boards, hands, result screen
- `game/js/sound.js` — WebAudio chimes, no audio files
- `game/js/main.js` — controller: input, turn flow, screenshot presets
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real renders: battle (cover), title, victory, defeat

## Self-test

The rules engine is DOM-free, so whole duels can be simulated headlessly:
both sides play through `state.js`/`ai.js` until someone falls, checking the
game always terminates with a winner. Screenshot presets
(`game/index.html?shot=battle|title|victory|defeat`) deal real mid-duel
states through the same rules for honest captures.

MIT licensed. All names, art (CSS + glyphs), sounds and rules are original
to this entry.
