import type { ChoiceKey, EndingId } from '../state/saveAdapter';
import type { RealmId } from './realms';

export interface HiddenObjectDef {
  id: string;
  realm: RealmId;
  label: string;
  memoryText: string;
  clueId: string;
  clueTitle: string;
  clueText: string;
  grantCardId?: string;
  position: [number, number, number];
}

export const HIDDEN_OBJECTS: HiddenObjectDef[] = [
  // Hearts: The Red Chamber (center Z = -44)
  {
    id: 'obj-hearts-letter',
    realm: 'hearts',
    label: 'Wax Letter',
    memoryText:
      'Beneath unbroken crimson wax, Evelyn wrote: "First the Thorn held the door shut."',
    clueId: 'clue-hearts-1',
    clueTitle: 'First Seal',
    clueText: 'The Red Chamber seal begins with the Thorn.',
    grantCardId: 'hearts-letter',
    position: [-5.1, -2.2, -41.4],
  },
  {
    id: 'obj-hearts-chalice',
    realm: 'hearts',
    label: 'Shattered Goblet',
    memoryText:
      'Traces of dark rose wine cling to the silver rim: "Then the Chalice poured in silence."',
    clueId: 'clue-hearts-2',
    clueTitle: 'Second Seal',
    clueText: 'After the Thorn follows the Chalice.',
    position: [2.4, -2.35, -40.8],
  },
  {
    id: 'obj-hearts-thorn',
    realm: 'hearts',
    label: 'Velvet Thorn',
    memoryText:
      'Scorched ash rests inside the petals: "At last, Ash sealed the promise. Only Moon, Spire, and Thorn open iron."',
    clueId: 'clue-hearts-3',
    clueTitle: 'Third Seal & Iron Axis',
    clueText: 'Ash closes Hearts. In Spades, align Moon, Spire, then Thorn.',
    grantCardId: 'hearts-thorn',
    position: [-6.1, -0.7, -39.6],
  },

  // Spades: The Obsidian Garden (center Z = -88)
  {
    id: 'obj-spades-lantern',
    realm: 'spades',
    label: 'Silver Lantern',
    memoryText:
      'Its cold mirror points straight north toward the highest notch: the Outer Ring answers North.',
    clueId: 'clue-spades-1',
    clueTitle: 'Outer Conduit',
    clueText: 'Align the outer iron ring notch to North (top).',
    grantCardId: 'spades-lantern',
    position: [-4.4, -2.2, -83.8],
  },
  {
    id: 'obj-spades-crown',
    realm: 'spades',
    label: 'Broken Crest',
    memoryText:
      'The courtyard spire casts a shadow straight to the upper notch: both Middle and Inner rings lock upright.',
    clueId: 'clue-spades-2',
    clueTitle: 'Inner Alignment',
    clueText: 'Every concentric ring opens when its silver notch faces the North Spire.',
    position: [5.0, -2.0, -85.8],
  },
  {
    id: 'obj-spades-shard',
    realm: 'spades',
    label: 'Obsidian Shard',
    memoryText:
      'Etched along the fractured face: "Mirror first, Key second, Scale third, Crown last."',
    clueId: 'clue-spades-3',
    clueTitle: 'Archive Order',
    clueText: 'In The Golden Archive, order the plates: Mirror, Key, Scale, Crown.',
    grantCardId: 'spades-shard',
    position: [-3.9, 1.4, -89.6],
  },

  // Diamonds: The Golden Archive (center Z = -132)
  {
    id: 'obj-diamonds-mirror',
    realm: 'diamonds',
    label: 'Glass Mirror',
    memoryText:
      'Evelyn’s earliest entry: "Before any lock was forged, the Mirror showed the fracture."',
    clueId: 'clue-diamonds-1',
    clueTitle: 'First Plate',
    clueText: 'The Mirror precedes the Key in the ledger.',
    grantCardId: 'diamonds-mirror',
    position: [-5.3, -0.5, -125.6],
  },
  {
    id: 'obj-diamonds-scale',
    realm: 'diamonds',
    label: 'Brass Scale',
    memoryText:
      'A balanced weight inscribed: "The Scale measured every vow before the final Crown took silence."',
    clueId: 'clue-diamonds-2',
    clueTitle: 'Third & Fourth Plates',
    clueText: 'The Scale rests third; the Crown rests last.',
    position: [5.6, 0.2, -126.4],
  },
  {
    id: 'obj-diamonds-codex',
    realm: 'diamonds',
    label: 'Gilded Codex',
    memoryText:
      'Pressed between gilded leaves: "Through the dark canopy, follow East, then South, then North."',
    clueId: 'clue-diamonds-3',
    clueTitle: 'Forest Trail',
    clueText: 'In The Forgotten Forest, follow the Pale Rose East, Sunken Root South, and Trefoil North.',
    grantCardId: 'diamonds-codex',
    position: [5.2, 2.0, -134.8],
  },

  // Clubs: The Forgotten Forest (center Z = -176)
  {
    id: 'obj-clubs-rose',
    realm: 'clubs',
    label: 'Pale Blossom',
    memoryText:
      'The pale petals lean stubbornly toward the eastern clearing beneath the twisted bough.',
    clueId: 'clue-clubs-1',
    clueTitle: 'First Clearing',
    clueText: 'Turn East at the first fork toward the Pale Rose.',
    position: [-3.8, -2.5, -172.8],
  },
  {
    id: 'obj-clubs-signet',
    realm: 'clubs',
    label: 'Rooted Signet',
    memoryText:
      'A ring pressed into wet moss bears a southern mark pointing straight down to the Sunken Root.',
    clueId: 'clue-clubs-2',
    clueTitle: 'Second Clearing',
    clueText: 'Turn South at the second fork toward the Sunken Root.',
    grantCardId: 'clubs-signet',
    position: [3.6, -2.6, -173.4],
  },
  {
    id: 'obj-clubs-trefoil',
    realm: 'clubs',
    label: 'Stone Trefoil',
    memoryText:
      'The carved final stone faces straight North where the converged altar waits past the trees.',
    clueId: 'clue-clubs-3',
    clueTitle: 'Third Clearing',
    clueText: 'Turn North at the final fork toward the Trefoil Arch.',
    position: [-2.6, -0.5, -180.6],
  },
];

export interface BranchChoiceDef {
  realm: ChoiceKey;
  prompt: string;
  preserveLabel: string;
  preserveLine: string;
  releaseLabel: string;
  releaseLine: string;
}

export const BRANCH_CHOICES: Record<ChoiceKey, BranchChoiceDef> = {
  hearts: {
    realm: 'hearts',
    prompt: 'The crimson seal warms in your palm.',
    preserveLabel: 'Keep the wax intact',
    preserveLine: 'You leave Evelyn’s grief undisturbed inside the chamber.',
    releaseLabel: 'Break the seal open',
    releaseLine: 'Warm rose ash drifts free into the corridors beyond.',
  },
  spades: {
    realm: 'spades',
    prompt: 'The iron blade lies unsealed across black slate.',
    preserveLabel: 'Mend the fractured hilt',
    preserveLine: 'Silver light binds the halves into a single quiet weapon.',
    releaseLabel: 'Bury the iron blade',
    releaseLine: 'You return the metal beneath the silent mirror stone.',
  },
  diamonds: {
    realm: 'diamonds',
    prompt: 'Evelyn’s true name gleams beneath antique gold.',
    preserveLabel: 'Preserve the ledger',
    preserveLine: 'The archive keeps every unedited line of the house.',
    releaseLabel: 'Strike out the name',
    releaseLine: 'The gold dust falls flat, releasing the heir from her debt.',
  },
  clubs: {
    realm: 'clubs',
    prompt: 'Dark roots press across the final threshold.',
    preserveLabel: 'Spare the living roots',
    preserveLine: 'You step around the moss so the canopy keeps breathing.',
    releaseLabel: 'Clear the hidden path',
    releaseLine: 'You part the boughs and lay bare the forgotten stones.',
  },
};

export interface EndingDef {
  id: EndingId;
  title: string;
  subtitle: string;
  body: string;
  paletteBg: string;
  accent: string;
}

export const ENDINGS: Record<EndingId, EndingDef> = {
  reunion: {
    id: 'reunion',
    title: 'The Restored House',
    subtitle: 'Four crowns gathered beneath antique gold.',
    body: 'Every seal, ledger, and root you chose to keep turns warm at once. The Ace opens flat like a window, and Evelyn Vane’s scattered house holds together again in quiet golden light.',
    paletteBg: '#271a12',
    accent: '#a88a63',
  },
  severance: {
    id: 'severance',
    title: 'Velvet Ash',
    subtitle: 'The binding loosens into dark crimson air.',
    body: 'Because you chose release across the chambers, the Ace parts cleanly down its spine. Crimson petals drift upward out of reach, leaving no debt, no lock, and no closed door behind you.',
    paletteBg: '#24080e',
    accent: '#b87980',
  },
  vault: {
    id: 'vault',
    title: 'The Sealed Vault',
    subtitle: 'Silver silence folded around the complete deck.',
    body: 'Neither fully kept nor wholly freed, the four suits draw tight around the Ace and close back into a single heavy block of gilded iron. The mystery remains intact for whoever walks in next.',
    paletteBg: '#141214',
    accent: '#aaa5a5',
  },
};

export const REALM_LOCK_REQUIREMENT: Partial<Record<RealmId, { requires: RealmId; label: string }>> = {
  spades: { requires: 'hearts', label: 'Unseal Hearts to enter The Obsidian Garden.' },
  diamonds: { requires: 'spades', label: 'Align Spades to enter The Golden Archive.' },
  clubs: { requires: 'diamonds', label: 'Arrange Diamonds to enter The Forgotten Forest.' },
};
