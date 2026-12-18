// Paper Moon Duel controller: screens, clicks, keyboard, the Fox's turn,
// and deterministic screenshot presets (?shot=title|battle|victory|defeat).

import { cardById } from "./cards.js";
import {
  newGame, playCard, attack, endTurn, kindle, canPlay, legalTargets,
  makeAlly, log,
} from "./state.js";
import { aiStep } from "./ai.js";
import { renderTitleCards, renderBattle, renderResult, floatNumber, shake } from "./render.js";
import { sfx, setMuted, isMuted } from "./sound.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || (Date.now() % 100000));

let difficulty = "standard";
let state = null;
const ui = {
  busy: false, selectedHand: null, pickedAttacker: null,
  targetUids: { enemy: [], player: [] }, heroTarget: {}, playable: [],
  justDrew: false,
};

function show(screen) {
  for (const name of ["title", "battle", "result"]) {
    $(`screen-${name}`).classList.toggle("hidden", name !== screen);
  }
}

function refresh() {
  if (!state) return;
  ui.playable = state.player.hand
    .map((_, i) => i)
    .filter((i) => canPlay(state, "player", i));
  renderBattle(state, ui);
}

function prompt(text) {
  const el = $("prompt");
  el.textContent = text || "";
  el.classList.toggle("hidden", !text);
}

function clearPicks() {
  ui.selectedHand = null;
  ui.pickedAttacker = null;
  ui.targetUids = { enemy: [], player: [] };
  ui.heroTarget = {};
  prompt("");
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function heroEl(side) { return $(side === "enemy" ? "enemy-hero" : "player-hero"); }
function allyEl(uid) { return document.querySelector(`.card.on-board[data-uid="${uid}"]`); }

// Diff hero life around an action so damage numbers float where they land.
function withFx(before, action) {
  const result = action();
  refresh();
  for (const side of ["player", "enemy"]) {
    const delta = state[side].life - before[side];
    if (delta < 0) { floatNumber(heroEl(side), `${delta}`, "dmg"); shake(heroEl(side)); sfx.hurt(); }
    if (delta > 0) { floatNumber(heroEl(side), `+${delta}`, "heal"); sfx.heal(); }
  }
  return result;
}
const lifeSnapshot = () => ({ player: state.player.life, enemy: state.enemy.life });

async function maybeGameOver() {
  if (!state.over) return false;
  clearPicks();
  refresh();
  await wait(900);
  renderResult(state);
  show("result");
  if (state.over === "player") sfx.win(); else sfx.lose();
  return true;
}

function startDuel() {
  const enemyLife = { story: 20, standard: 26, master: 34 }[difficulty];
  state = newGame({ seed: seed + Math.floor(Math.random() * 997), enemyLife });
  clearPicks();
  ui.busy = false;
  ui.justDrew = true;
  show("battle");
  refresh();
  sfx.draw();
  setTimeout(() => { ui.justDrew = false; }, 600);
}

// ----- player actions -------------------------------------------------

function spellTargets(card) {
  // Returns {uids per side, hero sides} the player may click for this spell.
  const out = { enemy: [], player: [], heroEnemy: false, heroPlayer: false };
  if (card.target === "any") {
    out.enemy = state.enemy.board.map((a) => a.uid);
    out.player = state.player.board.map((a) => a.uid);
    out.heroEnemy = true; out.heroPlayer = true;
  } else if (card.target === "enemy-ally") {
    out.enemy = state.enemy.board.map((a) => a.uid);
  } else if (card.target === "own-ally") {
    out.player = state.player.board.map((a) => a.uid);
  }
  return out;
}

function pickHandCard(index) {
  if (ui.busy || !state || state.active !== "player" || state.over) return;
  if (!canPlay(state, "player", index)) {
    const card = cardById(state.player.hand[index]);
    prompt(card.kind === "ally" && state.player.board.length >= 4
      ? "Your side of the table is full (4 allies)."
      : "Not enough lantern light for that card yet.");
    setTimeout(() => prompt(""), 1600);
    return;
  }
  const card = cardById(state.player.hand[index]);
  clearPicks();
  if (card.kind === "spell" && card.target !== "none") {
    ui.selectedHand = index;
    const t = spellTargets(card);
    ui.targetUids = { enemy: t.enemy, player: t.player };
    ui.heroTarget = { enemy: t.heroEnemy, player: t.heroPlayer };
    prompt(`Choose a target for ${card.name} (Esc to cancel)`);
    refresh();
    return;
  }
  const before = lifeSnapshot();
  withFx(before, () => playCard(state, "player", index));
  sfx.play();
  refresh();
  maybeGameOver();
}

function pickAlly(side, uid) {
  if (ui.busy || !state || state.active !== "player" || state.over) return;
  // Casting a targeted spell?
  if (ui.selectedHand !== null) {
    if (!ui.targetUids[side].includes(uid)) return;
    const index = ui.selectedHand;
    clearPicks();
    const before = lifeSnapshot();
    withFx(before, () => playCard(state, "player", index, { kind: "ally", side, uid }));
    sfx.play();
    refresh();
    maybeGameOver();
    return;
  }
  // Attacking with a picked ally?
  if (ui.pickedAttacker !== null && side === "enemy") {
    if (!ui.targetUids.enemy.includes(uid)) {
      prompt("A Guard ally blocks the way — attack it first.");
      setTimeout(() => prompt(""), 1600);
      return;
    }
    const attacker = ui.pickedAttacker;
    clearPicks();
    const before = lifeSnapshot();
    sfx.attack();
    withFx(before, () => attack(state, "player", attacker, { kind: "ally", uid }));
    refresh();
    maybeGameOver();
    return;
  }
  // Pick one of your ready allies to attack with.
  if (side === "player") {
    const ally = state.player.board.find((a) => a.uid === uid);
    if (!ally) return;
    if (!ally.ready) {
      prompt(`${ally.name} is resting — it can attack next turn.`);
      setTimeout(() => prompt(""), 1600);
      return;
    }
    clearPicks();
    ui.pickedAttacker = uid;
    const targets = legalTargets(state, "player");
    ui.targetUids.enemy = targets.filter((t) => t.kind === "ally").map((t) => t.uid);
    ui.heroTarget = { enemy: targets.some((t) => t.kind === "hero") };
    prompt(`${ally.name} attacks… choose a target (Esc to cancel)`);
    refresh();
  }
}

function pickHero(side) {
  if (ui.busy || !state || state.active !== "player" || state.over) return;
  if (ui.selectedHand !== null && ui.heroTarget[side]) {
    const index = ui.selectedHand;
    clearPicks();
    const before = lifeSnapshot();
    withFx(before, () => playCard(state, "player", index, { kind: "hero", side }));
    sfx.play();
    refresh();
    maybeGameOver();
    return;
  }
  if (ui.pickedAttacker !== null && side === "enemy") {
    if (!ui.heroTarget.enemy) {
      prompt("A Guard ally blocks the way — attack it first.");
      setTimeout(() => prompt(""), 1600);
      return;
    }
    const attacker = ui.pickedAttacker;
    clearPicks();
    const before = lifeSnapshot();
    sfx.attack();
    withFx(before, () => attack(state, "player", attacker, { kind: "hero" }));
    refresh();
    maybeGameOver();
  }
}

async function runFoxTurn() {
  ui.busy = true;
  clearPicks();
  refresh();
  await wait(650);
  const sharpness = difficulty === "master" ? 2 : difficulty === "story" ? 0 : 1;
  let guard = 0;
  while (!state.over && guard++ < 24) {
    const before = lifeSnapshot();
    const acted = withFx(before, () => aiStep(state, sharpness));
    if (!acted) break;
    sfx.play();
    refresh();
    await wait(720);
  }
  if (await maybeGameOver()) { ui.busy = false; return; }
  endTurn(state); // back to the player; phase turns with the round
  log(state, `Turn ${state.turn}. The moon turns — check the glowing suit.`);
  ui.busy = false;
  ui.justDrew = true;
  refresh();
  sfx.turn();
  setTimeout(() => { ui.justDrew = false; }, 600);
}

function endPlayerTurn() {
  if (ui.busy || !state || state.active !== "player" || state.over) return;
  clearPicks();
  endTurn(state);
  refresh();
  runFoxTurn();
}

// ----- wiring ---------------------------------------------------------

function wire() {
  document.querySelectorAll(".difficulty button").forEach((btn) => {
    btn.addEventListener("click", () => {
      difficulty = btn.dataset.diff;
      document.querySelectorAll(".difficulty button")
        .forEach((b) => b.classList.toggle("picked", b === btn));
    });
  });
  $("btn-start").addEventListener("click", startDuel);
  $("btn-again").addEventListener("click", startDuel);
  $("btn-home").addEventListener("click", () => show("title"));
  $("btn-quit").addEventListener("click", () => { clearPicks(); show("title"); });
  $("btn-how").addEventListener("click", () => $("help").classList.remove("hidden"));
  $("btn-help").addEventListener("click", () => $("help").classList.remove("hidden"));
  $("btn-close-help").addEventListener("click", () => $("help").classList.add("hidden"));
  $("help").addEventListener("click", (e) => {
    if (e.target.id === "help") $("help").classList.add("hidden");
  });
  $("btn-sound").addEventListener("click", (e) => {
    setMuted(!isMuted());
    e.currentTarget.classList.toggle("off", isMuted());
  });
  $("btn-end").addEventListener("click", endPlayerTurn);
  $("btn-kindle").addEventListener("click", () => {
    if (ui.busy) return;
    if (kindle(state, "player")) { sfx.draw(); ui.justDrew = true; refresh(); }
  });
  $("player-hand").addEventListener("click", (e) => {
    const card = e.target.closest(".card.in-hand");
    if (card) pickHandCard(Number(card.dataset.handIndex));
  });
  $("player-board").addEventListener("click", (e) => {
    const card = e.target.closest(".card.on-board");
    if (card) pickAlly("player", Number(card.dataset.uid));
  });
  $("enemy-board").addEventListener("click", (e) => {
    const card = e.target.closest(".card.on-board");
    if (card) pickAlly("enemy", Number(card.dataset.uid));
  });
  $("enemy-hero").addEventListener("click", () => pickHero("enemy"));
  $("player-hero").addEventListener("click", () => pickHero("player"));

  document.addEventListener("keydown", (e) => {
    if (e.key === "h" || e.key === "H") $("help").classList.toggle("hidden");
    if (e.key === "Escape") { clearPicks(); $("help").classList.add("hidden"); refresh(); }
    if (!$("screen-battle").classList.contains("hidden")) {
      if (e.key === " ") { e.preventDefault(); endPlayerTurn(); }
      const n = Number(e.key);
      if (n >= 1 && n <= 7 && state?.player.hand[n - 1]) pickHandCard(n - 1);
    } else if (e.key === "Enter") {
      if (!$("screen-title").classList.contains("hidden")) startDuel();
      else if (!$("screen-result").classList.contains("hidden")) startDuel();
    }
  });
}

// ----- screenshot presets (real states, dealt by the same rules) -----

function presetBattle() {
  state = newGame({ seed: 7, enemyLife: 30 });
  state.turn = 6; // moon phase: Tide — Moonlit Tea in hand is discounted
  state.player.life = 24; state.player.shield = 4;
  state.enemy.life = 19;
  state.player.energyCap = 6; state.player.energy = 5;
  state.enemy.energyCap = 6; state.enemy.energy = 0;
  state.player.board = ["lantern-guard", "comet-cat", "pond-sprite"].map((id) => {
    const a = makeAlly(id); a.ready = true; return a;
  });
  state.player.board[0].hp = 3;
  state.enemy.board = ["bamboo-knight", "firework-fox", "mist-heron"].map((id) => {
    const a = makeAlly(id); a.ready = false; return a;
  });
  state.enemy.board[1].hp = 2;
  state.player.hand = ["paper-flare", "sprout-twins", "moonlit-tea", "wish-kite", "growth-charm"];
  state.enemy.hand = ["ember-imp", "star-chart", "river-turtle", "paper-flare"];
  state.player.deck = state.player.deck.slice(0, 17);
  state.enemy.deck = state.enemy.deck.slice(0, 15);
  state.log = ["Comet Cat clashes with Firework Fox. The moon phase glows Tide."];
  show("battle");
  refresh();
}

function presetResult(won) {
  state = newGame({ seed: 11, enemyLife: 30 });
  state.turn = 9;
  state.over = won ? "player" : "enemy";
  state.enemy.life = won ? 0 : 7;
  state.player.life = won ? 13 : 0;
  state.stats = { cardsPlayed: 14, alliesSummoned: 9, damageDealt: 30 };
  renderResult(state);
  show("result");
}

renderTitleCards();
wire();
const shot = params.get("shot");
if (shot === "battle") presetBattle();
else if (shot === "victory") presetResult(true);
else if (shot === "defeat") presetResult(false);
else show("title");
