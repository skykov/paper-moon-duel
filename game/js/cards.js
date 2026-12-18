// Card catalogue for Paper Moon Duel: four suits, allies and spells.
// Every card is original to this game; art is a single glyph on a suit wash.

export const SUITS = {
  ember: { name: "Ember", mark: "▲", color: "#e4572e" },
  tide:  { name: "Tide",  mark: "●", color: "#2e86ab" },
  leaf:  { name: "Leaf",  mark: "◆", color: "#4c956c" },
  star:  { name: "Star",  mark: "✦", color: "#d9a441" },
};
export const PHASE_ORDER = ["ember", "tide", "leaf", "star"];

// kind: "ally" (stays on the table) or "spell" (one bright moment).
// keywords: swift = attacks at once, guard = must be attacked first,
// ward = swallows the first hit, drain = heals your hero as it strikes,
// spark = zaps the enemy hero when it arrives.
export const CARDS = [
  // Ember — aggression
  { id: "ember-imp",     name: "Ember Imp",     suit: "ember", kind: "ally",  cost: 1, atk: 2, hp: 1, art: "👺", keywords: ["swift"], rules: "<b>Swift.</b> Attacks at once." },
  { id: "lantern-guard", name: "Lantern Guard", suit: "ember", kind: "ally",  cost: 2, atk: 2, hp: 4, art: "🏮", keywords: ["guard"], rules: "<b>Guard.</b> Must be attacked first." },
  { id: "firework-fox",  name: "Firework Fox",  suit: "ember", kind: "ally",  cost: 3, atk: 4, hp: 3, art: "🎆", keywords: ["spark"], rules: "<b>Spark.</b> Zaps enemy hero for 2." },
  { id: "cinder-dragon", name: "Cinder Dragon", suit: "ember", kind: "ally",  cost: 6, atk: 7, hp: 6, art: "🐲", keywords: ["spark"], rules: "<b>Spark.</b> Zaps enemy hero for 2." },
  { id: "paper-flare",   name: "Paper Flare",   suit: "ember", kind: "spell", cost: 2, art: "🔥", target: "any", rules: "Deal <b>3 damage</b> to any hero or ally." },
  { id: "festival-volley", name: "Festival Volley", suit: "ember", kind: "spell", cost: 4, art: "🎇", target: "none", rules: "Deal <b>2</b> to every enemy ally." },

  // Tide — control and recovery
  { id: "pond-sprite",   name: "Pond Sprite",   suit: "tide", kind: "ally",  cost: 1, atk: 1, hp: 3, art: "💧", keywords: ["drain"], rules: "<b>Drain.</b> Heals hero as it strikes." },
  { id: "mist-heron",    name: "Mist Heron",    suit: "tide", kind: "ally",  cost: 3, atk: 3, hp: 4, art: "🪶", keywords: ["ward"], rules: "<b>Ward.</b> Swallows the first hit." },
  { id: "river-turtle",  name: "River Turtle",  suit: "tide", kind: "ally",  cost: 4, atk: 3, hp: 7, art: "🐢", keywords: ["guard"], rules: "<b>Guard.</b> A slow, kind wall." },
  { id: "moonlit-tea",   name: "Moonlit Tea",   suit: "tide", kind: "spell", cost: 2, art: "🍵", target: "none", rules: "Heal hero <b>4</b>. Draw a card." },
  { id: "undertow",      name: "Undertow",      suit: "tide", kind: "spell", cost: 3, art: "🌊", target: "enemy-ally", rules: "Wash an enemy ally back to hand." },
  { id: "tidal-mirror",  name: "Tidal Mirror",  suit: "tide", kind: "spell", cost: 1, art: "🪞", target: "none", rules: "Gain <b>4 shield</b>. Soaks damage first." },

  // Leaf — growth and numbers
  { id: "sprout-twins",  name: "Sprout Twins",  suit: "leaf", kind: "ally",  cost: 2, atk: 2, hp: 2, art: "🌱", keywords: [], rules: "Arrives with a <b>Sprout</b> (1/1) friend.", summon: "sprout" },
  { id: "sprout",        name: "Sprout",        suit: "leaf", kind: "ally",  cost: 0, atk: 1, hp: 1, art: "🌿", keywords: [], rules: "Small, brave, photosynthetic.", token: true },
  { id: "bamboo-knight", name: "Bamboo Knight", suit: "leaf", kind: "ally",  cost: 3, atk: 3, hp: 5, art: "🎋", keywords: ["guard"], rules: "<b>Guard.</b> Bends, never breaks." },
  { id: "orchard-bear",  name: "Orchard Bear",  suit: "leaf", kind: "ally",  cost: 5, atk: 5, hp: 6, art: "🐻", keywords: ["drain"], rules: "<b>Drain.</b> Heals hero as it strikes." },
  { id: "growth-charm",  name: "Growth Charm",  suit: "leaf", kind: "spell", cost: 2, art: "🍀", target: "own-ally", rules: "Give a friendly ally <b>+2/+2</b>." },
  { id: "harvest-moon",  name: "Harvest Moon",  suit: "leaf", kind: "spell", cost: 4, art: "🌾", target: "none", rules: "Allies gain <b>+1/+1</b>. Draw a card." },

  // Star — tricks and card draw
  { id: "comet-cat",     name: "Comet Cat",     suit: "star", kind: "ally",  cost: 2, atk: 3, hp: 2, art: "🐈", keywords: ["swift"], rules: "<b>Swift.</b> Nine lives, all hurrying." },
  { id: "astrolabe-owl", name: "Astrolabe Owl", suit: "star", kind: "ally",  cost: 3, atk: 2, hp: 4, art: "🦉", keywords: [], rules: "Draw a card on arrival.", drawOnPlay: 1 },
  { id: "wish-kite",     name: "Wish Kite",     suit: "star", kind: "ally",  cost: 4, atk: 4, hp: 4, art: "🪁", keywords: ["ward"], rules: "<b>Ward.</b> Swallows the first hit." },
  { id: "paper-moon",    name: "The Paper Moon", suit: "star", kind: "ally", cost: 7, atk: 8, hp: 8, art: "🌕", keywords: ["guard", "ward"], rules: "<b>Guard, Ward.</b> The prize itself." },
  { id: "star-chart",    name: "Star Chart",    suit: "star", kind: "spell", cost: 2, art: "🔭", target: "none", rules: "Draw <b>2 cards</b>." },
  { id: "falling-star",  name: "Falling Star",  suit: "star", kind: "spell", cost: 5, art: "☄️", target: "enemy-ally", rules: "Deal <b>6</b> to an enemy ally." },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

// Two copies of every non-token card, trimmed to a 24-card duel deck:
// the curve leans cheap so the first turns always have a play.
export function buildDeckList() {
  const list = [];
  const add = (id, n) => { for (let i = 0; i < n; i++) list.push(id); };
  add("ember-imp", 2); add("lantern-guard", 2); add("firework-fox", 1);
  add("cinder-dragon", 1); add("paper-flare", 2); add("festival-volley", 1);
  add("pond-sprite", 2); add("mist-heron", 1); add("river-turtle", 1);
  add("moonlit-tea", 1); add("undertow", 1); add("tidal-mirror", 1);
  add("sprout-twins", 2); add("bamboo-knight", 1); add("orchard-bear", 1);
  add("growth-charm", 1); add("harvest-moon", 1);
  add("comet-cat", 2); add("astrolabe-owl", 1); add("wish-kite", 1);
  add("paper-moon", 1); add("star-chart", 1); add("falling-star", 1);
  return list; // 29 entries; state.js shuffles and deals from the full list
}
