// The Ink Fox: a readable opponent. It plays its best affordable card,
// trades into guards, goes for the hero when the way is clear, and —
// most importantly for a fair duel — telegraphs its intent each turn.

import { cardById } from "./cards.js";
import {
  canPlay, playCard, attack, legalTargets, effectiveCost, kindle, log,
} from "./state.js";

function cardScore(state, card) {
  if (card.kind === "ally") {
    let score = card.atk * 1.6 + card.hp + card.keywords.length * 1.4;
    if (card.summon) score += 2.2;
    if (card.drawOnPlay) score += 2;
    return score - effectiveCost(state, card) * 0.7;
  }
  const foeBoard = state.player.board.length;
  switch (card.id) {
    case "paper-flare": return state.player.life <= 6 ? 9 : 4.6;
    case "festival-volley": return foeBoard >= 2 ? 8 : 1.5;
    case "falling-star": return foeBoard ? 6.5 : 0;
    case "undertow": return foeBoard ? 5.5 : 0;
    case "moonlit-tea": return state.enemy.life <= 16 ? 6 : 3.4;
    case "star-chart": return 4.2;
    case "harvest-moon": return state.enemy.board.length >= 2 ? 7 : 2.6;
    case "growth-charm": return state.enemy.board.length ? 4.8 : 0;
    case "tidal-mirror": return state.enemy.life <= 14 ? 5 : 2.8;
    default: return 3;
  }
}

function spellTarget(state, card) {
  const player = state.player;
  const biggest = [...player.board].sort((a, b) => b.atk + b.hp - (a.atk + a.hp))[0];
  switch (card.target) {
    case "any":
      if (player.life <= 3) return { kind: "hero", side: "player" };
      if (biggest && biggest.hp <= 3 && biggest.atk >= 3) return { kind: "ally", side: "player", uid: biggest.uid };
      return { kind: "hero", side: "player" };
    case "enemy-ally":
      return biggest ? { kind: "ally", side: "player", uid: biggest.uid } : null;
    case "own-ally": {
      const mine = [...state.enemy.board].sort((a, b) => b.hp - a.hp)[0];
      return mine ? { kind: "ally", side: "enemy", uid: mine.uid } : null;
    }
    default:
      return null;
  }
}

// One AI decision at a time so the UI can animate each step.
// Returns a short description, or null when the Fox is done.
export function aiStep(state, sharpness = 1) {
  if (state.over || state.active !== "enemy") return null;
  const fox = state.enemy;

  // 1) Play the best-scoring affordable card.
  let best = -1, bestScore = 1.2;
  fox.hand.forEach((id, i) => {
    if (!canPlay(state, "enemy", i)) return;
    const score = cardScore(state, cardById(id)) + (sharpness > 1 ? 0 : state.rng() * 1.6);
    if (score > bestScore) { bestScore = score; best = i; }
  });
  if (best >= 0) {
    const card = cardById(fox.hand[best]);
    playCard(state, "enemy", best, spellTarget(state, card));
    return `plays ${card.name}`;
  }

  // 2) Attack: finish the hero if possible, trade up, else go face.
  const ready = fox.board.filter((a) => a.ready && a.atk > 0);
  if (ready.length) {
    const targets = legalTargets(state, "enemy");
    const heroOpen = targets.some((t) => t.kind === "hero");
    const totalAtk = ready.reduce((n, a) => n + a.atk, 0);
    const attacker = [...ready].sort((a, b) => b.atk - a.atk)[0];
    if (heroOpen && (totalAtk >= state.player.life + state.player.shield || sharpness === 0)) {
      attack(state, "enemy", attacker.uid, { kind: "hero" });
      return "strikes your hero";
    }
    const allyTargets = targets.filter((t) => t.kind === "ally")
      .map((t) => state.player.board.find((a) => a.uid === t.uid))
      .filter(Boolean)
      .sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp));
    // A clean trade: kill without dying, or remove a guard.
    const clean = allyTargets.find((t) => !t.ward && t.hp <= attacker.atk && attacker.hp > t.atk);
    const guard = allyTargets.find((t) => t.keywords.includes("guard"));
    if (clean) {
      attack(state, "enemy", attacker.uid, { kind: "ally", uid: clean.uid });
      return `trades into ${clean.name}`;
    }
    if (guard) {
      const small = [...ready].sort((a, b) => a.atk - b.atk)[0];
      attack(state, "enemy", small.uid, { kind: "ally", uid: guard.uid });
      return `chews on ${guard.name}`;
    }
    if (heroOpen) {
      attack(state, "enemy", attacker.uid, { kind: "hero" });
      return "strikes your hero";
    }
    if (allyTargets.length) {
      attack(state, "enemy", attacker.uid, { kind: "ally", uid: allyTargets[0].uid });
      return `attacks ${allyTargets[0].name}`;
    }
  }

  // 3) Kindle for a card if light is spare, then rest.
  if (fox.energy >= 4 && fox.hand.length <= 3 && kindle(state, "enemy")) {
    return "kindles a lantern";
  }
  log(state, "The Ink Fox settles its tail and waits.");
  return null;
}

// The telegraphed intent shown under the Fox's name during your turn.
export function foxIntent(state) {
  const fox = state.enemy;
  const readyAtk = fox.board.reduce((n, a) => n + a.atk, 0);
  const guards = state.player.board.filter((a) => a.keywords.includes("guard"));
  if (state.player.life + state.player.shield <= readyAtk && readyAtk > 0 && !guards.length) {
    return "Intent: lethal next turn — shield or heal!";
  }
  if (guards.length && fox.board.length) return `Intent: will chew through ${guards[0].name}.`;
  if (readyAtk >= 5) return `Intent: ${readyAtk} damage is coming at your hero.`;
  if (fox.hand.length >= 5) return "Intent: holding a full hand — expect a big play.";
  if (fox.life <= 10) return "Intent: cornered; it will trade desperately.";
  if (fox.board.length === 0) return "Intent: rebuilding its side of the table.";
  return "Intent: watching for an opening…";
}
