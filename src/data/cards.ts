import type { RealmId } from './realms';

export type CardSuit = 'hearts' | 'spades' | 'diamonds' | 'clubs';
export type CraftTier = 'Onyx' | 'Gilded' | 'Sovereign';

export interface CollectibleCardDef {
  id: string;
  title: string;
  rank: string;
  suit: CardSuit;
  tier: CraftTier;
  realm: RealmId;
  frontLore: string;
  reverseInscription: string;
  reverseGlyph: string;
  unlockHint: string;
  accentHex: string;
  isCrown?: boolean;
}

export const CARD_CATALOG: CollectibleCardDef[] = [
  {
    id: 'ace-spades',
    title: 'Ace of Spades',
    rank: 'A',
    suit: 'spades',
    tier: 'Sovereign',
    realm: 'ace',
    frontLore:
      'The spine of Evelyn Vane’s deck. Four suits bend inward around its gilded bevel, waiting for a hand steady enough to choose whether the house wakes or sleeps.',
    reverseInscription:
      'Turn back when all four crowns rest in your palm. What binds a house may also unbind it.',
    reverseGlyph: 'I',
    unlockHint: 'Carried from the threshold.',
    accentHex: '#a88a63',
  },
  {
    id: 'hearts-letter',
    title: 'The Wax Letter',
    rank: 'III',
    suit: 'hearts',
    tier: 'Onyx',
    realm: 'hearts',
    frontLore:
      'Crimson sealing wax stamped over Evelyn’s final plea before the glass house fractured.',
    reverseInscription:
      'First came the Thorn that held the door shut, then the Chalice poured in silence, then Ash.',
    reverseGlyph: 'T · C · A',
    unlockHint: 'Hidden among the arches of The Red Chamber.',
    accentHex: '#b87980',
  },
  {
    id: 'hearts-thorn',
    title: 'Velvet Thorn',
    rank: 'VII',
    suit: 'hearts',
    tier: 'Gilded',
    realm: 'hearts',
    frontLore:
      'A blackened stem kept warm inside the rose balustrade long after the conservatory went cold.',
    reverseInscription:
      'Spades answers no voice save the axis pointing Moon, Spire, then Thorn.',
    reverseGlyph: 'M · S · T',
    unlockHint: 'Nestled beneath the crimson roses in Hearts.',
    accentHex: '#871d27',
  },
  {
    id: 'hearts-queen',
    title: 'Queen of Hearts',
    rank: 'Q',
    suit: 'hearts',
    tier: 'Sovereign',
    realm: 'hearts',
    frontLore:
      'She keeps the warmth of the broken court. Her sleeve holds half the oath written before the fall.',
    reverseInscription:
      'Remember this when the iron garden opens: three blades turn toward the same pale moon.',
    reverseGlyph: 'II',
    unlockHint: 'Unseal the Symbol Lock in The Red Chamber.',
    accentHex: '#871d27',
    isCrown: true,
  },
  {
    id: 'spades-lantern',
    title: 'Silver Lantern',
    rank: 'IV',
    suit: 'spades',
    tier: 'Onyx',
    realm: 'spades',
    frontLore:
      'A shuttered watch-lamp forged for the courtyard where no candle survived the draft.',
    reverseInscription:
      'Turn the outer ring to the Crescent notch before drawing the center conduit north.',
    reverseGlyph: 'N · 0°',
    unlockHint: 'Resting beside the west spires of The Obsidian Garden.',
    accentHex: '#aaa5a5',
  },
  {
    id: 'spades-shard',
    title: 'Obsidian Shard',
    rank: 'IX',
    suit: 'spades',
    tier: 'Gilded',
    realm: 'spades',
    frontLore:
      'A razor-thin fragment split from the courtyard mirror the night Evelyn separated the suits.',
    reverseInscription:
      'In the Golden Archive, the ledger begins with reflection: Mirror, Key, Scale, Crown.',
    reverseGlyph: 'M · K · S · C',
    unlockHint: 'Suspended among the fractured glass of Spades.',
    accentHex: '#aaa5a5',
  },
  {
    id: 'spades-jack',
    title: 'Jack of Spades',
    rank: 'J',
    suit: 'spades',
    tier: 'Sovereign',
    realm: 'spades',
    frontLore:
      'The quiet sentinel of the iron terrace. He parted the suits so sorrow could not shatter memory.',
    reverseInscription:
      'Strength kept apart becomes silence. Ask whether the blade should mend or stay buried.',
    reverseGlyph: 'III',
    unlockHint: 'Align the Conduit Dial in The Obsidian Garden.',
    accentHex: '#aaa5a5',
    isCrown: true,
  },
  {
    id: 'diamonds-mirror',
    title: 'Glass Mirror',
    rank: 'II',
    suit: 'diamonds',
    tier: 'Onyx',
    realm: 'diamonds',
    frontLore:
      'A tarnished brass hand-glass whose silver backing reflects only gold lettering.',
    reverseInscription:
      'Before any lock could turn, Evelyn saw the fracture clearly in the glass.',
    reverseGlyph: 'I · M',
    unlockHint: 'Placed along the ivory vitrines of The Golden Archive.',
    accentHex: '#e8ddd0',
  },
  {
    id: 'diamonds-codex',
    title: 'Gilded Codex',
    rank: 'VIII',
    suit: 'diamonds',
    tier: 'Gilded',
    realm: 'diamonds',
    frontLore:
      'An indexed brass folio recording the true order in which the archive rooms were sealed.',
    reverseInscription:
      'Beneath the forest canopy, walk East to the Pale Rose, South to the Root, North to the Crown.',
    reverseGlyph: 'E · S · N',
    unlockHint: 'Hidden near the faceted orrery in Diamonds.',
    accentHex: '#a88a63',
  },
  {
    id: 'diamonds-king',
    title: 'King of Diamonds',
    rank: 'K',
    suit: 'diamonds',
    tier: 'Sovereign',
    realm: 'diamonds',
    frontLore:
      'Keeper of Evelyn’s ledger. Every name struck out of the archive remains etched under gold leaf.',
    reverseInscription:
      'Truth outlives ornament. Only the roots beneath the courtyard remember the final step.',
    reverseGlyph: 'IV',
    unlockHint: 'Arrange the Archive Plates in The Golden Archive.',
    accentHex: '#a88a63',
    isCrown: true,
  },
  {
    id: 'clubs-signet',
    title: 'Rooted Signet',
    rank: 'V',
    suit: 'clubs',
    tier: 'Onyx',
    realm: 'clubs',
    frontLore:
      'An iron wax-ring tangled inside dark root fiber, untouched by rot for a generation.',
    reverseInscription:
      'The trees grow away from silence and toward the lantern pointing East first.',
    reverseGlyph: 'E · S · N',
    unlockHint: 'Rooted along the weathered monoliths of Clubs.',
    accentHex: '#b87980',
  },
  {
    id: 'clubs-sovereign',
    title: 'Sovereign of Clubs',
    rank: 'Q',
    suit: 'clubs',
    tier: 'Sovereign',
    realm: 'clubs',
    frontLore:
      'Woven from dark bark and pale blossom, guarding the hidden altar where the four suits return.',
    reverseInscription:
      'Lay Queen, Jack, King, and Sovereign beside the Ace. Decide what survives the night.',
    reverseGlyph: 'V',
    unlockHint: 'Walk the Forgotten Pathway in The Forgotten Forest.',
    accentHex: '#b87980',
    isCrown: true,
  },
];

export const CARD_BY_ID: Record<string, CollectibleCardDef> = Object.fromEntries(
  CARD_CATALOG.map((c) => [c.id, c]),
);

export const CROWN_CARD_IDS = ['hearts-queen', 'spades-jack', 'diamonds-king', 'clubs-sovereign'] as const;
