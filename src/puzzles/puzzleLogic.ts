import type { ChoiceKey, ChoiceValue, EndingId } from '../state/saveAdapter';

export const HEARTS_SYMBOLS = ['Thorn', 'Chalice', 'Ash', 'Rose', 'Wax', 'Key'] as const;
export type HeartsSymbol = (typeof HEARTS_SYMBOLS)[number];
export const HEARTS_SOLUTION: [HeartsSymbol, HeartsSymbol, HeartsSymbol] = ['Thorn', 'Chalice', 'Ash'];

export function checkHeartsSeal(selection: [HeartsSymbol, HeartsSymbol, HeartsSymbol]): {
  solved: boolean;
  matches: number;
  message: string;
} {
  let matches = 0;
  for (let i = 0; i < 3; i++) {
    if (selection[i] === HEARTS_SOLUTION[i]) matches += 1;
  }
  if (matches === 3) {
    return { solved: true, matches, message: 'The crimson seal gives way.' };
  }
  if (matches === 0) {
    return { solved: false, matches, message: 'None of the seals echo Evelyn’s letter. Listen to the objects in the room.' };
  }
  return {
    solved: false,
    matches,
    message: `${matches} of 3 seals resonate in the right order.`,
  };
}

// Each ring rotates in 60-degree increments (0..5). Solution aligns every notch straight North (0).
export function checkSpadesDial(steps: [number, number, number]): {
  solved: boolean;
  aligned: number;
  message: string;
} {
  const normalized = steps.map((n) => ((n % 6) + 6) % 6);
  const aligned = normalized.filter((v) => v === 0).length;
  if (aligned === 3) {
    return { solved: true, aligned, message: 'The silver conduit locks straight toward the North Spire.' };
  }
  return {
    solved: false,
    aligned,
    message: `${aligned} of 3 rings face the North Spire.`,
  };
}

export const DIAMONDS_PLATES = ['Mirror', 'Key', 'Scale', 'Crown'] as const;
export type DiamondsPlate = (typeof DIAMONDS_PLATES)[number];
export const DIAMONDS_SOLUTION: [DiamondsPlate, DiamondsPlate, DiamondsPlate, DiamondsPlate] = [
  'Mirror',
  'Key',
  'Scale',
  'Crown',
];

export function checkDiamondsOrder(order: (DiamondsPlate | null)[]): {
  solved: boolean;
  matches: number;
  message: string;
} {
  if (order.length !== 4 || order.some((item) => item === null)) {
    return { solved: false, matches: 0, message: 'Place all four archive plates before sealing the ledger.' };
  }
  let matches = 0;
  for (let i = 0; i < 4; i++) {
    if (order[i] === DIAMONDS_SOLUTION[i]) matches += 1;
  }
  if (matches === 4) {
    return { solved: true, matches, message: 'The archive ledger aligns in true chronology.' };
  }
  return {
    solved: false,
    matches,
    message: `${matches} of 4 plates rest in their true century.`,
  };
}

export type CompassDirection = 'North' | 'East' | 'South' | 'West';
export const CLUBS_PATH_SOLUTION: [CompassDirection, CompassDirection, CompassDirection] = ['East', 'South', 'North'];

export function checkClubsStep(stepIndex: number, direction: CompassDirection): {
  correct: boolean;
  completed: boolean;
  message: string;
} {
  const expected = CLUBS_PATH_SOLUTION[stepIndex];
  if (!expected) {
    return { correct: false, completed: false, message: 'The clearing already lies open.' };
  }
  if (direction === expected) {
    if (stepIndex === CLUBS_PATH_SOLUTION.length - 1) {
      return { correct: true, completed: true, message: 'The canopy parts above the final altar.' };
    }
    return {
      correct: true,
      completed: false,
      message: 'The lantern brightens beneath the boughs. Continue onward.',
    };
  }
  return {
    correct: false,
    completed: false,
    message: 'Cold mist closes over the trail. Return to the mossy cairn and follow the clue rhyme.',
  };
}

export const FINAL_SOCKETS = ['hearts', 'spades', 'diamonds', 'clubs'] as const;
export type SocketSuit = (typeof FINAL_SOCKETS)[number];

export const EXPECTED_CROWN_FOR_SOCKET: Record<SocketSuit, string> = {
  hearts: 'hearts-queen',
  spades: 'spades-jack',
  diamonds: 'diamonds-king',
  clubs: 'clubs-sovereign',
};

export function checkFinalHand(placements: Record<SocketSuit, string | null>): {
  solved: boolean;
  matches: number;
  message: string;
} {
  let matches = 0;
  for (const socket of FINAL_SOCKETS) {
    if (placements[socket] === EXPECTED_CROWN_FOR_SOCKET[socket]) {
      matches += 1;
    }
  }
  if (matches === 4) {
    return { solved: true, matches, message: 'All four crowns rest beside the Ace. Choose the covenant.' };
  }
  return {
    solved: false,
    matches,
    message: `${matches} of 4 crowns sit in their native chamber.`,
  };
}

export function determineEnding(
  covenant: EndingId | 'auto',
  decisions: Partial<Record<ChoiceKey, ChoiceValue>>,
): EndingId {
  if (covenant === 'reunion' || covenant === 'severance' || covenant === 'vault') {
    return covenant;
  }
  let preserve = 0;
  let release = 0;
  (['hearts', 'spades', 'diamonds', 'clubs'] as ChoiceKey[]).forEach((k) => {
    if (decisions[k] === 'preserve') preserve += 1;
    if (decisions[k] === 'release') release += 1;
  });
  if (preserve > release) return 'reunion';
  if (release > preserve) return 'severance';
  return 'vault';
}
