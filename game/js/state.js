// Duel state and rules for Paper Moon Duel. Pure logic, no DOM:
// the renderer reads this state, the AI plans against it, and the
// headless self-test plays whole games through these same functions.

import { cardById, buildDeckList, PHASE_ORDER } from "./cards.js";

export const BOARD_MAX = 4;
export const HAND_MAX = 7;
export const ENERGY_MAX = 7;

// Small seeded RNG so screenshot presets and tests are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let uidSeq = 1;
export function makeAlly(cardId) {
  const c = cardById(cardId);
  return {
    uid: uidSeq++, cardId, name: c.name, suit: c.suit, art: c.art,
    atk: c.atk, hp: c.hp, maxHp: c.hp, keywords: [...(c.keywords || [])],
    ward: (c.keywords || []).includes("ward"),
    ready: (c.keywords || []).includes("swift"),
    rules: c.rules, cost: c.cost,
  };
}

function makeSide(name, life, rng) {
  return {
    name, life, maxLife: life, shield: 0,
    deck: shuffled(buildDeckList(), rng), hand: [], board: [],
    energy: 0, energyCap: 0, fatigue: 0, kindled: false,
  };
}

export function newGame({ seed = 1, enemyLife = 30 } = {}) {
  uidSeq = 1;
  const rng = makeRng(seed);
  const state = {
    rng, turn: 1, phase: PHASE_ORDER[0], active: "player",
    player: makeSide("Moonkeeper", 30, rng),
    enemy: makeSide("The Ink Fox", enemyLife, rng),
    log: [], over: null,
    stats: { cardsPlayed: 0, damageDealt: 0, alliesSummoned: 0 },
  };
  state.player.shield = 3; // the Moonkeeper starts behind lantern-glass
  drawCards(state, "player", 4);
  drawCards(state, "enemy", 3); // the Fox draws on its first turn, back to 4
  startTurn(state, "player");
  log(state, "The paper moon rises. Your move, Moonkeeper.");
  return state;
}

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 30) state.log.shift();
}

export const other = (side) => (side === "player" ? "enemy" : "player");
export const phaseSuit = (state) => PHASE_ORDER[(state.turn - 1) % 4];

// Cards of the glowing moon-phase suit cost 1 less (never below 0).
export function effectiveCost(state, card) {
  return Math.max(0, card.cost - (card.suit === phaseSuit(state) ? 1 : 0));
}

export function drawCards(state, side, n) {
  const s = state[side];
  for (let i = 0; i < n; i++) {
    if (s.deck.length === 0) {
      s.fatigue += 1;
      hurtHero(state, side, s.fatigue, "fatigue");
      log(state, `${s.name} is out of cards — fatigue bites for ${s.fatigue}.`);
    } else if (s.hand.length < HAND_MAX) {
      s.hand.push(s.deck.pop());
    } else {
      s.deck.pop();
      log(state, `${s.name}'s hand is full; a card burns away.`);
    }
  }
}

export function startTurn(state, side) {
  const s = state[side];
  state.active = side;
  s.energyCap = Math.min(ENERGY_MAX, s.energyCap + 1);
  s.energy = s.energyCap;
  s.kindled = false;
  for (const ally of s.board) ally.ready = true;
  if (!(side === "player" && state.turn === 1)) drawCards(state, side, 1);
}

export function endTurn(state) {
  if (state.over) return;
  const next = other(state.active);
  if (next === "player") state.turn += 1;
  startTurn(state, next);
}

export function hurtHero(state, side, amount, source = "") {
  const s = state[side];
  const soaked = Math.min(s.shield, amount);
  s.shield -= soaked;
  s.life -= amount - soaked;
  if (side === "enemy" && source !== "fatigue") state.stats.damageDealt += amount - soaked;
  checkOver(state);
  return amount - soaked;
}

export function healHero(state, side, amount) {
  const s = state[side];
  s.life = Math.min(s.maxLife, s.life + amount);
}

function checkOver(state) {
  if (state.over) return;
  if (state.enemy.life <= 0 && state.player.life <= 0) state.over = "draw";
  else if (state.enemy.life <= 0) state.over = "player";
  else if (state.player.life <= 0) state.over = "enemy";
}

// Damage an ally; ward swallows the whole first hit. Returns true if it died.
export function hurtAlly(state, side, uid, amount) {
  const s = state[side];
  const ally = s.board.find((a) => a.uid === uid);
  if (!ally) return false;
  if (ally.ward && amount > 0) {
    ally.ward = false;
    log(state, `${ally.name}'s ward shatters, swallowing the hit.`);
    return false;
  }
  ally.hp -= amount;
  if (ally.hp <= 0) {
    s.board = s.board.filter((a) => a.uid !== uid);
    log(state, `${ally.name} folds back into paper.`);
    return true;
  }
  return false;
}

// Legal attack targets for a side: guard allies first, else anything.
export function legalTargets(state, attackerSide) {
  const foe = state[other(attackerSide)];
  const guards = foe.board.filter((a) => a.keywords.includes("guard"));
  const allies = (guards.length ? guards : foe.board).map((a) => ({ kind: "ally", uid: a.uid }));
  return guards.length ? allies : [...allies, { kind: "hero" }];
}

export function canPlay(state, side, handIndex) {
  const s = state[side];
  const card = cardById(s.hand[handIndex]);
  if (!card || state.over || state.active !== side) return false;
  if (effectiveCost(state, card) > s.energy) return false;
  if (card.kind === "ally" && s.board.length >= BOARD_MAX) return false;
  if (card.target === "enemy-ally" && state[other(side)].board.length === 0) return false;
  if (card.target === "own-ally" && s.board.length === 0) return false;
  return true;
}

// Play hand[handIndex]; target = {kind:"hero"|"ally", side, uid} for spells.
export function playCard(state, side, handIndex, target = null) {
  const s = state[side];
  const foeSide = other(side);
  const card = cardById(s.hand[handIndex]);
  if (!card || !canPlay(state, side, handIndex)) return false;
  s.hand.splice(handIndex, 1);
  s.energy -= effectiveCost(state, card);
  if (side === "player") state.stats.cardsPlayed += 1;
  log(state, `${s.name} plays ${card.name}.`);

  if (card.kind === "ally") {
    const ally = makeAlly(card.id);
    s.board.push(ally);
    if (side === "player") state.stats.alliesSummoned += 1;
    if (card.summon && s.board.length < BOARD_MAX) s.board.push(makeAlly(card.summon));
    if (ally.keywords.includes("spark")) hurtHero(state, foeSide, 2, "spark");
    if (card.drawOnPlay) drawCards(state, side, card.drawOnPlay);
    return true;
  }
  switch (card.id) {
    case "paper-flare":
      if (target?.kind === "hero") hurtHero(state, target.side, 3, "spell");
      else if (target) hurtAlly(state, target.side, target.uid, 3);
      break;
    case "festival-volley":
      for (const a of [...state[foeSide].board]) hurtAlly(state, foeSide, a.uid, 2);
      break;
    case "moonlit-tea": healHero(state, side, 4); drawCards(state, side, 1); break;
    case "undertow": {
      const foe = state[foeSide];
      const i = foe.board.findIndex((a) => a.uid === target?.uid);
      if (i >= 0) {
        const [bounced] = foe.board.splice(i, 1);
        if (foe.hand.length < HAND_MAX) foe.hand.push(bounced.cardId);
        log(state, `${bounced.name} washes back to hand.`);
      }
      break;
    }
    case "tidal-mirror": s.shield += 4; break;
    case "growth-charm": {
      const a = s.board.find((x) => x.uid === target?.uid);
      if (a) { a.atk += 2; a.hp += 2; a.maxHp += 2; }
      break;
    }
    case "harvest-moon":
      for (const a of s.board) { a.atk += 1; a.hp += 1; a.maxHp += 1; }
      drawCards(state, side, 1);
      break;
    case "star-chart": drawCards(state, side, 2); break;
    case "falling-star": if (target) hurtAlly(state, foeSide, target.uid, 6); break;
  }
  checkOver(state);
  return true;
}

// Attack with a ready ally. target = {kind:"hero"} or {kind:"ally", uid}.
export function attack(state, side, attackerUid, target) {
  const s = state[side];
  const foeSide = other(side);
  const attacker = s.board.find((a) => a.uid === attackerUid);
  if (!attacker || !attacker.ready || state.over || state.active !== side) return false;
  const legal = legalTargets(state, side);
  const ok = legal.some((t) => t.kind === target.kind && t.uid === target.uid);
  if (!ok) return false;
  attacker.ready = false;
  if (target.kind === "hero") {
    hurtHero(state, foeSide, attacker.atk, "attack");
    log(state, `${attacker.name} strikes ${state[foeSide].name} for ${attacker.atk}.`);
  } else {
    const defender = state[foeSide].board.find((a) => a.uid === target.uid);
    const defAtk = defender ? defender.atk : 0;
    log(state, `${attacker.name} clashes with ${defender?.name}.`);
    hurtAlly(state, foeSide, target.uid, attacker.atk);
    hurtAlly(state, side, attackerUid, defAtk);
  }
  if (attacker.keywords.includes("drain") && attacker.atk > 0) {
    healHero(state, side, attacker.atk);
    log(state, `${attacker.name} drains light back to ${s.name}.`);
  }
  checkOver(state);
  return true;
}

export function kindle(state, side) {
  const s = state[side];
  if (s.kindled || s.energy < 2 || state.over || state.active !== side) return false;
  s.kindled = true;
  s.energy -= 2;
  drawCards(state, side, 1);
  log(state, `${s.name} kindles a lantern and draws.`);
  return true;
}
