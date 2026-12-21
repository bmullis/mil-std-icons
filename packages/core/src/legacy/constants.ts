import {
  SIDC_AMPLIFIERS,
  SIDC_CONTEXTS,
  SIDC_HQ_TASK_FORCE_DUMMY,
  SIDC_STANDARD_IDENTITIES,
  SIDC_STATUSES,
  SIDC_SYMBOL_SETS,
} from '../sidc/constants.js';
import type {
  SidcContext,
  SidcHqTaskForceDummy,
  SidcKnownAmplifier,
  SidcStandardIdentity,
  SidcStatus,
  SidcSymbolSet,
} from '../sidc/types.js';
import type { Sidc15CodingScheme } from './types.js';

/** Exact character length of a legacy MIL-STD-2525C 15-character SIDC. */
export const SIDC15_LENGTH = 15 as const;

/** Zero-based `[start, end)` character spans for each field of a 15-character MIL-STD-2525C SIDC. */
export const SIDC15_FIELD_SPANS = {
  codingScheme: [0, 1],
  affiliation: [1, 2],
  battleDimension: [2, 3],
  status: [3, 4],
  functionId: [4, 10],
  symbolModifier: [10, 12],
  countryCode: [12, 14],
  orderOfBattle: [14, 15],
} as const;

/** Recognized MIL-STD-2525C Coding Scheme characters (index 0). */
export const SIDC15_CODING_SCHEMES = {
  WARFIGHTING: 'S',
  TACTICAL_GRAPHICS: 'G',
  WEATHER: 'W',
  INTELLIGENCE: 'I',
  STABILITY_OPERATIONS: 'O',
  EMERGENCY_MANAGEMENT: 'E',
} as const satisfies Readonly<Record<string, Sidc15CodingScheme>>;

export const SIDC15_CODING_SCHEME_SET: ReadonlySet<string> = new Set<string>(
  Object.values(SIDC15_CODING_SCHEMES),
);

/** Mapping from a MIL-STD-2525C Affiliation character (index 1) to 20-digit Context + Standard Identity. */
export interface Sidc15AffiliationMapping {
  readonly context: SidcContext;
  readonly standardIdentity: SidcStandardIdentity;
  readonly exact: boolean;
}

/**
 * MIL-STD-2525C Affiliation (index 1) → 20-digit Context + Standard Identity lookup.
 * Covers all 7 Reality affiliations (`P`, `U`, `A`, `F`, `N`, `S`, `H`),
 * all 7 Exercise affiliations (`G`, `W`, `M`, `D`, `L`, `J` Joker, `K` Faker),
 * and the non-standard `'O'` (None Specified) legacy code.
 */
export const SIDC15_AFFILIATION_MAP: Readonly<Record<string, Sidc15AffiliationMapping>> = {
  // Reality (Context '0')
  P: {
    context: SIDC_CONTEXTS.REALITY,
    standardIdentity: SIDC_STANDARD_IDENTITIES.PENDING,
    exact: true,
  },
  U: {
    context: SIDC_CONTEXTS.REALITY,
    standardIdentity: SIDC_STANDARD_IDENTITIES.UNKNOWN,
    exact: true,
  },
  A: {
    context: SIDC_CONTEXTS.REALITY,
    standardIdentity: SIDC_STANDARD_IDENTITIES.ASSUMED_FRIEND,
    exact: true,
  },
  F: {
    context: SIDC_CONTEXTS.REALITY,
    standardIdentity: SIDC_STANDARD_IDENTITIES.FRIEND,
    exact: true,
  },
  N: {
    context: SIDC_CONTEXTS.REALITY,
    standardIdentity: SIDC_STANDARD_IDENTITIES.NEUTRAL,
    exact: true,
  },
  S: {
    context: SIDC_CONTEXTS.REALITY,
    standardIdentity: SIDC_STANDARD_IDENTITIES.SUSPECT,
    exact: true,
  },
  H: {
    context: SIDC_CONTEXTS.REALITY,
    standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
    exact: true,
  },
  // Exercise (Context '1') — includes Joker ('J') and Faker ('K')
  G: {
    context: SIDC_CONTEXTS.EXERCISE,
    standardIdentity: SIDC_STANDARD_IDENTITIES.PENDING,
    exact: true,
  },
  W: {
    context: SIDC_CONTEXTS.EXERCISE,
    standardIdentity: SIDC_STANDARD_IDENTITIES.UNKNOWN,
    exact: true,
  },
  M: {
    context: SIDC_CONTEXTS.EXERCISE,
    standardIdentity: SIDC_STANDARD_IDENTITIES.ASSUMED_FRIEND,
    exact: true,
  },
  D: {
    context: SIDC_CONTEXTS.EXERCISE,
    standardIdentity: SIDC_STANDARD_IDENTITIES.FRIEND,
    exact: true,
  },
  L: {
    context: SIDC_CONTEXTS.EXERCISE,
    standardIdentity: SIDC_STANDARD_IDENTITIES.NEUTRAL,
    exact: true,
  },
  J: {
    context: SIDC_CONTEXTS.EXERCISE,
    standardIdentity: SIDC_STANDARD_IDENTITIES.SUSPECT,
    exact: true,
  },
  K: {
    context: SIDC_CONTEXTS.EXERCISE,
    standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
    exact: true,
  },
  // Legacy "None Specified" (no exact 2525D/E counterpart)
  O: {
    context: SIDC_CONTEXTS.REALITY,
    standardIdentity: SIDC_STANDARD_IDENTITIES.UNKNOWN,
    exact: false,
  },
};

/** Exact MIL-STD-2525C Status (index 3) → 20-digit Status digit mapping. */
export const SIDC15_STATUS_MAP: Readonly<Record<string, SidcStatus>> = {
  P: SIDC_STATUSES.PRESENT,
  A: SIDC_STATUSES.PLANNED_ANTICIPATED_SUSPECT,
  C: SIDC_STATUSES.PRESENT_FULLY_CAPABLE,
  D: SIDC_STATUSES.PRESENT_DAMAGED,
  X: SIDC_STATUSES.PRESENT_DESTROYED,
  F: SIDC_STATUSES.PRESENT_FULL_TO_CAPACITY,
};

/**
 * MIL-STD-2525C Position 11 (index 10) command/deception character → 20-digit HQ/TF/Dummy digit.
 * Covers `-`/`*` (None) and `A`–`G` per MIL-STD-2525C Section A.5.2.1.f.
 */
export const SIDC15_HQ_TF_DUMMY_MAP: Readonly<Record<string, SidcHqTaskForceDummy>> = {
  '-': SIDC_HQ_TASK_FORCE_DUMMY.NONE,
  '*': SIDC_HQ_TASK_FORCE_DUMMY.NONE,
  A: SIDC_HQ_TASK_FORCE_DUMMY.HEADQUARTERS,
  B: SIDC_HQ_TASK_FORCE_DUMMY.TASK_FORCE_HEADQUARTERS,
  C: SIDC_HQ_TASK_FORCE_DUMMY.FEINT_DUMMY_HEADQUARTERS,
  D: SIDC_HQ_TASK_FORCE_DUMMY.FEINT_DUMMY_TASK_FORCE_HEADQUARTERS,
  E: SIDC_HQ_TASK_FORCE_DUMMY.TASK_FORCE,
  F: SIDC_HQ_TASK_FORCE_DUMMY.FEINT_DUMMY,
  G: SIDC_HQ_TASK_FORCE_DUMMY.FEINT_DUMMY_TASK_FORCE,
};

/** MIL-STD-2525C Position 12 (index 11) Echelon character (`A`–`N`) → 20-digit Amplifier code. */
export const SIDC15_ECHELON_MAP: Readonly<Record<string, SidcKnownAmplifier>> = {
  '-': SIDC_AMPLIFIERS.NONE,
  '*': SIDC_AMPLIFIERS.NONE,
  A: SIDC_AMPLIFIERS.TEAM_CREW,
  B: SIDC_AMPLIFIERS.SQUAD,
  C: SIDC_AMPLIFIERS.SECTION,
  D: SIDC_AMPLIFIERS.PLATOON_DETACHMENT,
  E: SIDC_AMPLIFIERS.COMPANY_BATTERY_TROOP,
  F: SIDC_AMPLIFIERS.BATTALION_SQUADRON,
  G: SIDC_AMPLIFIERS.REGIMENT_GROUP,
  H: SIDC_AMPLIFIERS.BRIGADE,
  I: SIDC_AMPLIFIERS.DIVISION,
  J: SIDC_AMPLIFIERS.CORPS_MEF,
  K: SIDC_AMPLIFIERS.ARMY,
  L: SIDC_AMPLIFIERS.ARMY_GROUP_FRONT,
  M: SIDC_AMPLIFIERS.REGION_THEATER,
  N: SIDC_AMPLIFIERS.COMMAND,
};

/**
 * MIL-STD-2525C 2-character Equipment Mobility (`MO`–`MY`) and Naval Towed Array (`NS`, `NL`)
 * symbol modifiers (indices 10–11) → 20-digit Amplifier codes.
 */
export const SIDC15_MOBILITY_AND_TOWED_MAP: Readonly<Record<string, SidcKnownAmplifier>> = {
  MO: SIDC_AMPLIFIERS.WHEELED_LIMITED_CROSS_COUNTRY,
  MP: SIDC_AMPLIFIERS.WHEELED_CROSS_COUNTRY,
  MQ: SIDC_AMPLIFIERS.TRACKED,
  MR: SIDC_AMPLIFIERS.HALF_TRACK,
  MS: SIDC_AMPLIFIERS.TOWED,
  MT: SIDC_AMPLIFIERS.RAIL,
  MU: SIDC_AMPLIFIERS.OVER_SNOW,
  MV: SIDC_AMPLIFIERS.SLED,
  MW: SIDC_AMPLIFIERS.PACK_ANIMALS,
  MX: SIDC_AMPLIFIERS.BARGE,
  MY: SIDC_AMPLIFIERS.AMPHIBIOUS,
  NS: SIDC_AMPLIFIERS.SHORT_TOWED_ARRAY,
  NL: SIDC_AMPLIFIERS.LONG_TOWED_ARRAY,
};

/** Default 20-digit Symbol Set for Warfighting (`S`) Battle Dimensions (index 2). */
export const SIDC15_WARFIGHTING_DIMENSION_SYMBOL_SET: Readonly<Record<string, SidcSymbolSet>> = {
  P: SIDC_SYMBOL_SETS.SPACE,
  A: SIDC_SYMBOL_SETS.AIR,
  G: SIDC_SYMBOL_SETS.LAND_UNIT,
  S: SIDC_SYMBOL_SETS.SEA_SURFACE,
  U: SIDC_SYMBOL_SETS.SEA_SUBSURFACE,
  F: SIDC_SYMBOL_SETS.LAND_UNIT,
  C: SIDC_SYMBOL_SETS.CYBERSPACE,
  X: SIDC_SYMBOL_SETS.UNSPECIFIED,
  Z: SIDC_SYMBOL_SETS.UNSPECIFIED,
};

/** Default 20-digit Symbol Set for SIGINT (`I`) Battle Dimensions (index 2). */
export const SIDC15_SIGINT_DIMENSION_SYMBOL_SET: Readonly<Record<string, SidcSymbolSet>> = {
  P: SIDC_SYMBOL_SETS.SIGINT_SPACE,
  A: SIDC_SYMBOL_SETS.SIGINT_AIR,
  G: SIDC_SYMBOL_SETS.SIGINT_LAND,
  S: SIDC_SYMBOL_SETS.SIGINT_SURFACE,
  U: SIDC_SYMBOL_SETS.SIGINT_SUBSURFACE,
};

/** Default 20-digit Symbol Set for Weather (`W`) Category characters (index 1). */
export const SIDC15_WEATHER_CATEGORY_SYMBOL_SET: Readonly<Record<string, SidcSymbolSet>> = {
  A: SIDC_SYMBOL_SETS.ATMOSPHERIC,
  O: SIDC_SYMBOL_SETS.OCEANOGRAPHIC,
  S: SIDC_SYMBOL_SETS.METEOROLOGICAL_SPACE,
};

/** Returns `true` if a single character is a MIL-STD-2525C filler (`'-'` or `'*'`). */
export function isSidc15FillerChar(ch: string): boolean {
  return ch === '-' || ch === '*';
}

/** Returns `true` if every character in `slice` is a MIL-STD-2525C filler (`'-'` or `'*'`). */
export function isSidc15Filler(slice: string): boolean {
  for (let i = 0; i < slice.length; i += 1) {
    const ch = slice.charAt(i);
    if (ch !== '-' && ch !== '*') {
      return false;
    }
  }
  return true;
}
