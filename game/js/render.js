// Rendering for Paper Moon Duel: builds card faces, heroes, boards and
// hands from state. The controller (main.js) owns clicks and flow.

import { SUITS, cardById } from "./cards.js";
import { effectiveCost, phaseSuit } from "./state.js";
import { foxIntent } from "./ai.js";

const $ = (id) => document.getElementById(id);

export function cardFace(card, { cost = null, ally = null } = {}) {
  const el = document.createElement("div");
  el.className = `card suit-${card.suit}${card.kind === "spell" ? " spell" : ""}`;
  const shownCost = cost === null ? card.cost : cost;
  const discounted = shownCost < card.cost;
  const atk = ally ? ally.atk : card.atk;
  const hp = ally ? ally.hp : card.hp;
  const hurt = ally && ally.hp < ally.maxHp;
  el.innerHTML = `
    <span class="cost${discounted ? " discounted" : ""}">${shownCost}</span>
    <span class="suit-mark">${SUITS[card.suit].mark}</span>
    <h3>${card.name}</h3>
    <div class="art">${card.art}</div>
    <p class="rules">${card.rules}</p>
    ${card.kind === "ally" ? `<div class="stats"><span class="atk">${atk}</span><span class="hp${hurt ? " hurt" : ""}">${hp}</span></div>` : ""}`;
  if (ally?.ward) el.insertAdjacentHTML("beforeend", `<span class="ward-badge">⛨ Ward</span>`);
  if (ally && !ally.ready) el.classList.add("resting");
  return el;
}

export function renderTitleCards() {
  const picks = ["paper-moon", "comet-cat", "lantern-guard", "mist-heron", "cinder-dragon"];
  const tilts = [-7, -3, 0, 3, 7];
  const lifts = [16, 4, 0, 4, 16];
  const wrap = $("title-cards");
  wrap.innerHTML = "";
  picks.forEach((id, i) => {
    const el = cardFace(cardById(id));
    el.style.setProperty("--tilt", `${tilts[i]}deg`);
    el.style.setProperty("--lift", `${lifts[i]}px`);
    wrap.appendChild(el);
  });
}

function renderHero(prefix, side) {
  $(`${prefix}-life`).textContent = Math.max(0, side.life);
  const shield = $(`${prefix}-shield`);
  shield.textContent = side.shield;
  shield.classList.toggle("hidden", side.shield <= 0);
  $(`${prefix}-deck`).textContent = side.deck.length;
}

function renderBoard(el, allies, { readySide = false, pickedUid = null, targetUids = [] } = {}) {
  el.innerHTML = "";
  if (!allies.length) {
    el.innerHTML = `<span class="board-empty">— an empty stretch of table —</span>`;
    return;
  }
  for (const ally of allies) {
    const face = cardFace(cardById(ally.cardId), { ally });
    face.classList.add("on-board");
    face.dataset.uid = ally.uid;
    if (readySide && ally.ready && ally.atk > 0) face.classList.add("ready");
    if (ally.uid === pickedUid) face.classList.add("attacker-picked");
    if (targetUids.includes(ally.uid)) face.classList.add("targetable");
    el.appendChild(face);
  }
}

export function renderBattle(state, ui) {
  const phase = phaseSuit(state);
  renderHero("enemy", state.enemy);
  renderHero("player", state.player);
  $("enemy-intent").textContent = foxIntent(state);
  $("player-sub").textContent = state.over
    ? "The duel is done"
    : state.active === "player" ? "Your move, Moonkeeper" : "The Fox is thinking…";
  $("turn-banner").textContent = `TURN ${state.turn}`;

  const suit = SUITS[phase];
  $("phase-banner").innerHTML =
    `<span class="phase-suit" style="color:${suit.color}">${suit.mark}</span>` +
    `<span>Moon phase: <b>${suit.name}</b> cards cost 1 less</span>`;

  const lastLog = state.log[state.log.length - 1] || "";
  $("log").textContent = lastLog;

  // Opponent hand: honest card backs, count always visible.
  const enemyHand = $("enemy-hand");
  enemyHand.innerHTML = "";
  state.enemy.hand.forEach(() => {
    const back = document.createElement("div");
    back.className = "card-back";
    enemyHand.appendChild(back);
  });

  renderBoard($("enemy-board"), state.enemy.board, {
    targetUids: ui.targetUids?.enemy || [],
  });
  renderBoard($("player-board"), state.player.board, {
    readySide: state.active === "player" && !ui.busy,
    pickedUid: ui.pickedAttacker,
    targetUids: ui.targetUids?.player || [],
  });
  $("enemy-hero").classList.toggle("targetable", !!ui.heroTarget?.enemy);
  $("player-hero").classList.toggle("targetable", !!ui.heroTarget?.player);

  // Lantern-light pips.
  const pips = Array.from({ length: state.player.energyCap }, (_, i) =>
    `<span class="pip${i < state.player.energy ? "" : " spent"}"></span>`).join("");
  $("energy").innerHTML =
    `<div class="pips">${pips}</div>` +
    `<span class="energy-label">☀ ${state.player.energy}/${state.player.energyCap} light</span>`;

  // Player hand, fanned; playable cards glow.
  const hand = $("player-hand");
  hand.innerHTML = "";
  state.player.hand.forEach((id, i) => {
    const card = cardById(id);
    const cost = effectiveCost(state, card);
    const face = cardFace(card, { cost });
    face.classList.add("in-hand");
    face.dataset.handIndex = i;
    const playable = ui.playable?.includes(i);
    if (playable) face.classList.add("playable");
    else face.classList.add("unaffordable");
    if (ui.selectedHand === i) face.classList.add("selected");
    if (ui.justDrew) face.classList.add("dealt");
    hand.appendChild(face);
  });

  $("btn-end").disabled = ui.busy || state.active !== "player" || !!state.over;
  $("btn-kindle").disabled =
    ui.busy || state.active !== "player" || state.player.kindled ||
    state.player.energy < 2 || !!state.over;
}

export function floatNumber(anchorEl, text, kind = "dmg") {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const el = document.createElement("span");
  el.className = `float-num ${kind}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2 - 14}px`;
  el.style.top = `${rect.top + 6}px`;
  el.style.position = "fixed";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function shake(el) {
  if (!el) return;
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

export function renderResult(state) {
  const won = state.over === "player";
  const drew = state.over === "draw";
  $("result-kicker").textContent = drew ? "BOTH LANTERNS GUTTER" : "THE DUEL IS DONE";
  const title = $("result-title");
  title.textContent = drew ? "A Draw" : won ? "Victory!" : "Defeat";
  title.className = `result-title ${won ? "win" : "lose"}`;
  $("result-moon").textContent = won ? "🌕" : drew ? "🌗" : "🌑";
  $("result-text").textContent = won
    ? "The Ink Fox bows, tail low, and the paper moon rises over the night market once more."
    : drew
      ? "Moon and fox fall together. The market holds its breath… then deals again."
      : "The Ink Fox slips into the ink-dark with the paper moon under one paw. Shuffle up and try again.";
  const stats = [
    [state.turn, "turns"], [state.stats.cardsPlayed, "cards played"],
    [state.stats.alliesSummoned, "allies summoned"], [state.stats.damageDealt, "damage to the Fox"],
  ];
  $("result-stats").innerHTML = stats
    .map(([n, label]) => `<div class="rstat"><b>${n}</b><span>${label}</span></div>`).join("");
}
