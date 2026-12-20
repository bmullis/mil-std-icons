import type {
  CoreSymbolSet,
  HqTaskForceDummyFlags,
  SidcAmplifierCategory,
  SidcContext,
  SidcEffectiveIdentity,
  SidcHqTaskForceDummy,
  SidcKnownAmplifier,
  SidcStandardIdentity,
  SidcStatus,
  SidcSymbolSet,
  SidcVersion,
} from './types.js';

/** Exact character length of a MIL-STD-2525D/E & APP-6D/E 20-digit SIDC. */
export const SIDC_LENGTH = 20 as const;

/** Zero-based `[start, end)` character spans for each field of a 20-digit SIDC. */
export const SIDC_FIELD_SPANS = {
  version: [0, 2],
  context: [2, 3],
  standardIdentity: [3, 4],
  symbolSet: [4, 6],
  status: [6, 7],
  hqTaskForceDummy: [7, 8],
  amplifier: [8, 10],
  entityCode: [10, 16],
  entity: [10, 12],
  entityType: [12, 14],
  entitySubtype: [14, 16],
  modifier1: [16, 18],
  modifier2: [18, 20],
} as const;

/** Supported MIL-STD-2525D/E & APP-6D/E Version codes (digits 0–1). */
export const SIDC_VERSIONS = {
  MIL_STD_2525D: '10',
  MIL_STD_2525D_CH1: '11',
  MIL_STD_2525E: '13',
} as const;

export const SIDC_VERSION_LABELS: Readonly<Record<SidcVersion, string>> = {
  '10': 'MIL-STD-2525D / APP-6D',
  '11': 'MIL-STD-2525D Change 1 / APP-6D',
  '13': 'MIL-STD-2525E / APP-6E',
};

/** Operational Context codes (digit 2). */
export const SIDC_CONTEXTS = {
  REALITY: '0',
  EXERCISE: '1',
  SIMULATION: '2',
} as const;

export const SIDC_CONTEXT_LABELS: Readonly<Record<SidcContext, string>> = {
  '0': 'Reality',
  '1': 'Exercise',
  '2': 'Simulation',
};

/** Standard Identity affiliation codes (digit 3). */
export const SIDC_STANDARD_IDENTITIES = {
  PENDING: '0',
  UNKNOWN: '1',
  ASSUMED_FRIEND: '2',
  FRIEND: '3',
  NEUTRAL: '4',
  SUSPECT: '5',
  HOSTILE: '6',
} as const;

export const SIDC_STANDARD_IDENTITY_LABELS: Readonly<Record<SidcStandardIdentity, string>> = {
  '0': 'Pending',
  '1': 'Unknown',
  '2': 'Assumed Friend',
  '3': 'Friend',
  '4': 'Neutral',
  '5': 'Suspect',
  '6': 'Hostile',
};

/** Adjective forms used for accessible ARIA descriptions (`describeSidc`). */
export const SIDC_EFFECTIVE_IDENTITY_LABELS: Readonly<Record<SidcEffectiveIdentity, string>> = {
  pending: 'Pending',
  unknown: 'Unknown',
  'assumed-friend': 'Assumed Friendly',
  friend: 'Friendly',
  neutral: 'Neutral',
  suspect: 'Suspect',
  hostile: 'Hostile',
  joker: 'Joker',
  faker: 'Faker',
};

/** The 7 v0.1 Core Tactical Pack Symbol Sets (digits 4–5). */
export const CORE_SYMBOL_SETS = {
  AIR: '01',
  AIR_MISSILE: '02',
  LAND_UNIT: '10',
  LAND_EQUIPMENT: '15',
  LAND_INSTALLATIONS: '20',
  SEA_SURFACE: '30',
  SEA_SUBSURFACE: '35',
} as const;

/** All recognized MIL-STD-2525D/E & APP-6D/E two-digit Symbol Sets (digits 4–5). */
export const SIDC_SYMBOL_SETS = {
  UNSPECIFIED: '00',
  AIR: '01',
  AIR_MISSILE: '02',
  SPACE: '05',
  SPACE_MISSILE: '06',
  LAND_UNIT: '10',
  LAND_CIVILIAN: '11',
  LAND_EQUIPMENT: '15',
  LAND_INSTALLATIONS: '20',
  CONTROL_MEASURE: '25',
  DISMOUNTED_INDIVIDUAL: '27',
  SEA_SURFACE: '30',
  SEA_SUBSURFACE: '35',
  MINE_WARFARE: '36',
  ACTIVITY: '40',
  ATMOSPHERIC: '45',
  OCEANOGRAPHIC: '46',
  METEOROLOGICAL_SPACE: '47',
  SIGINT_SPACE: '50',
  SIGINT_AIR: '51',
  SIGINT_LAND: '52',
  SIGINT_SURFACE: '53',
  SIGINT_SUBSURFACE: '54',
  CYBERSPACE: '60',
} as const;

export const SIDC_SYMBOL_SET_LABELS: Readonly<Record<SidcSymbolSet, string>> = {
  '00': 'Unspecified',
  '01': 'Air',
  '02': 'Air Missile',
  '05': 'Space',
  '06': 'Space Missile',
  '10': 'Land Unit',
  '11': 'Land Civilian Unit/Organization',
  '15': 'Land Equipment',
  '20': 'Land Installations',
  '25': 'Control Measure',
  '27': 'Dismounted Individual',
  '30': 'Sea Surface',
  '35': 'Sea Subsurface',
  '36': 'Mine Warfare',
  '40': 'Activity',
  '45': 'Atmospheric',
  '46': 'Oceanographic',
  '47': 'Meteorological Space',
  '50': 'Signals Intelligence - Space',
  '51': 'Signals Intelligence - Air',
  '52': 'Signals Intelligence - Land',
  '53': 'Signals Intelligence - Surface',
  '54': 'Signals Intelligence - Subsurface',
  '60': 'Cyberspace',
};

/** Natural singular nouns used for fallback ARIA descriptions when an Entity Code is unrecognized. */
export const SIDC_SYMBOL_SET_FALLBACK_NOUNS: Readonly<Record<SidcSymbolSet, string>> = {
  '00': 'Tactical Symbol',
  '01': 'Air Track',
  '02': 'Air Missile',
  '05': 'Space Track',
  '06': 'Space Missile',
  '10': 'Land Unit',
  '11': 'Land Civilian Unit',
  '15': 'Land Equipment',
  '20': 'Land Installation',
  '25': 'Control Measure',
  '27': 'Dismounted Individual',
  '30': 'Sea Surface Track',
  '35': 'Sea Subsurface Track',
  '36': 'Mine Warfare Symbol',
  '40': 'Activity',
  '45': 'Atmospheric Symbol',
  '46': 'Oceanographic Symbol',
  '47': 'Meteorological Space Symbol',
  '50': 'Space SIGINT Track',
  '51': 'Air SIGINT Track',
  '52': 'Land SIGINT Track',
  '53': 'Surface SIGINT Track',
  '54': 'Subsurface SIGINT Track',
  '60': 'Cyberspace Symbol',
};

/** Operational Status codes (digit 6). */
export const SIDC_STATUSES = {
  PRESENT: '0',
  PLANNED_ANTICIPATED_SUSPECT: '1',
  PRESENT_FULLY_CAPABLE: '2',
  PRESENT_DAMAGED: '3',
  PRESENT_DESTROYED: '4',
  PRESENT_FULL_TO_CAPACITY: '5',
} as const;

export const SIDC_STATUS_LABELS: Readonly<Record<SidcStatus, string>> = {
  '0': 'Present',
  '1': 'Planned/Anticipated/Suspect',
  '2': 'Present/Fully Capable',
  '3': 'Present/Damaged',
  '4': 'Present/Destroyed',
  '5': 'Present/Full to Capacity',
};

/** Concise status descriptors appended in `describeSidc` when Status is non-default. */
export const SIDC_STATUS_ARIA_QUALIFIERS: Readonly<Record<SidcStatus, string | undefined>> = {
  '0': undefined,
  '1': 'Planned/Anticipated',
  '2': 'Fully Capable',
  '3': 'Damaged',
  '4': 'Destroyed',
  '5': 'Full to Capacity',
};

/** HQ / Task Force / Feint-Dummy bitmask codes (digit 7). */
export const SIDC_HQ_TASK_FORCE_DUMMY = {
  NONE: '0',
  FEINT_DUMMY: '1',
  HEADQUARTERS: '2',
  FEINT_DUMMY_HEADQUARTERS: '3',
  TASK_FORCE: '4',
  FEINT_DUMMY_TASK_FORCE: '5',
  TASK_FORCE_HEADQUARTERS: '6',
  FEINT_DUMMY_TASK_FORCE_HEADQUARTERS: '7',
} as const;

export const SIDC_HQ_TASK_FORCE_DUMMY_LABELS: Readonly<Record<SidcHqTaskForceDummy, string>> = {
  '0': 'None',
  '1': 'Feint/Dummy',
  '2': 'Headquarters',
  '3': 'Feint/Dummy Headquarters',
  '4': 'Task Force',
  '5': 'Feint/Dummy Task Force',
  '6': 'Task Force Headquarters',
  '7': 'Feint/Dummy Task Force Headquarters',
};

/** Named MIL-STD-2525D/E & APP-6D/E Amplifier codes (digits 8–9). */
export const SIDC_AMPLIFIERS = {
  NONE: '00',
  // Echelon (11–26)
  TEAM_CREW: '11',
  SQUAD: '12',
  SECTION: '13',
  PLATOON_DETACHMENT: '14',
  COMPANY_BATTERY_TROOP: '15',
  BATTALION_SQUADRON: '16',
  REGIMENT_GROUP: '17',
  BRIGADE: '18',
  DIVISION: '21',
  CORPS_MEF: '22',
  ARMY: '23',
  ARMY_GROUP_FRONT: '24',
  REGION_THEATER: '25',
  COMMAND: '26',
  // Equipment Mobility (31–52)
  WHEELED_LIMITED_CROSS_COUNTRY: '31',
  WHEELED_CROSS_COUNTRY: '32',
  TRACKED: '33',
  HALF_TRACK: '34',
  TOWED: '35',
  RAIL: '36',
  PACK_ANIMALS: '37',
  OVER_SNOW: '41',
  SLED: '42',
  BARGE: '51',
  AMPHIBIOUS: '52',
  // Naval Towed Array (61–62)
  SHORT_TOWED_ARRAY: '61',
  LONG_TOWED_ARRAY: '62',
  // Leadership (71)
  LEADERSHIP: '71',
} as const;

export const SIDC_AMPLIFIER_LABELS: Readonly<Record<SidcKnownAmplifier, string>> = {
  '00': 'None',
  '11': 'Team/Crew',
  '12': 'Squad',
  '13': 'Section',
  '14': 'Platoon/Detachment',
  '15': 'Company/Battery/Troop',
  '16': 'Battalion/Squadron',
  '17': 'Regiment/Group',
  '18': 'Brigade',
  '21': 'Division',
  '22': 'Corps/MEF',
  '23': 'Army',
  '24': 'Army Group/Front',
  '25': 'Region/Theater',
  '26': 'Command',
  '31': 'Wheeled (Limited Cross Country)',
  '32': 'Wheeled (Cross Country)',
  '33': 'Tracked',
  '34': 'Half-Track',
  '35': 'Towed',
  '36': 'Rail',
  '37': 'Pack Animals',
  '41': 'Over-Snow',
  '42': 'Sled',
  '51': 'Barge',
  '52': 'Amphibious',
  '61': 'Short Towed Array',
  '62': 'Long Towed Array',
  '71': 'Leadership',
};

/** Concise amplifier words used in `describeSidc` ARIA descriptions. */
export const SIDC_AMPLIFIER_ARIA_LABELS: Readonly<Record<SidcKnownAmplifier, string | undefined>> =
  {
    '00': undefined,
    '11': 'Team/Crew',
    '12': 'Squad',
    '13': 'Section',
    '14': 'Platoon',
    '15': 'Company',
    '16': 'Battalion',
    '17': 'Regiment',
    '18': 'Brigade',
    '21': 'Division',
    '22': 'Corps',
    '23': 'Army',
    '24': 'Army Group',
    '25': 'Region',
    '26': 'Command',
    '31': 'Wheeled',
    '32': 'Cross-Country Wheeled',
    '33': 'Tracked',
    '34': 'Half-Track',
    '35': 'Towed',
    '36': 'Rail',
    '37': 'Pack Animals',
    '41': 'Over-Snow',
    '42': 'Sled',
    '51': 'Barge',
    '52': 'Amphibious',
    '61': 'Short Towed Array',
    '62': 'Long Towed Array',
    '71': 'Leader',
  };

const VALID_VERSION_SET = new Set<string>(Object.values(SIDC_VERSIONS));
const VALID_CONTEXT_SET = new Set<string>(Object.values(SIDC_CONTEXTS));
const VALID_STANDARD_IDENTITY_SET = new Set<string>(Object.values(SIDC_STANDARD_IDENTITIES));
const CORE_SYMBOL_SET_LOOKUP = new Set<string>(Object.values(CORE_SYMBOL_SETS));
const VALID_SYMBOL_SET_LOOKUP = new Set<string>(Object.values(SIDC_SYMBOL_SETS));
const VALID_STATUS_SET = new Set<string>(Object.values(SIDC_STATUSES));
const VALID_HQ_TF_DUMMY_SET = new Set<string>(Object.values(SIDC_HQ_TASK_FORCE_DUMMY));

const ECHELON_CODES = new Set<string>([
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
  '21',
  '22',
  '23',
  '24',
  '25',
  '26',
]);

const MOBILITY_CODES = new Set<string>([
  '31',
  '32',
  '33',
  '34',
  '35',
  '36',
  '37',
  '41',
  '42',
  '51',
  '52',
  '53',
  '54',
]);

const TOWED_ARRAY_CODES = new Set<string>(['61', '62']);

export function isValidSidcVersion(value: string): value is SidcVersion {
  return VALID_VERSION_SET.has(value);
}

export function isValidSidcContext(value: string): value is SidcContext {
  return VALID_CONTEXT_SET.has(value);
}

export function isValidStandardIdentity(value: string): value is SidcStandardIdentity {
  return VALID_STANDARD_IDENTITY_SET.has(value);
}

export function isCoreSymbolSet(value: string): value is CoreSymbolSet {
  return CORE_SYMBOL_SET_LOOKUP.has(value);
}

export function isValidSymbolSet(value: string): value is SidcSymbolSet {
  return VALID_SYMBOL_SET_LOOKUP.has(value);
}

export function isValidSidcStatus(value: string): value is SidcStatus {
  return VALID_STATUS_SET.has(value);
}

export function isValidHqTaskForceDummy(value: string): value is SidcHqTaskForceDummy {
  return VALID_HQ_TF_DUMMY_SET.has(value);
}

/**
 * Resolves the effective identity from Context (digit 2) and Standard Identity (digit 3).
 * In Exercise context (`'1'`), Suspect (`'5'`) is Joker and Hostile (`'6'`) is Faker.
 */
export function resolveEffectiveIdentity(
  context: SidcContext,
  standardIdentity: SidcStandardIdentity,
): SidcEffectiveIdentity {
  if (context === SIDC_CONTEXTS.EXERCISE) {
    if (standardIdentity === SIDC_STANDARD_IDENTITIES.SUSPECT) {
      return 'joker';
    }
    if (standardIdentity === SIDC_STANDARD_IDENTITIES.HOSTILE) {
      return 'faker';
    }
  }

  switch (standardIdentity) {
    case '0':
      return 'pending';
    case '1':
      return 'unknown';
    case '2':
      return 'assumed-friend';
    case '3':
      return 'friend';
    case '4':
      return 'neutral';
    case '5':
      return 'suspect';
    case '6':
      return 'hostile';
  }
}

/** Decodes digit 7 (`'0'`–`'7'`) into its HQ, Task Force, and Feint/Dummy boolean flags. */
export function decodeHqTaskForceDummy(code: SidcHqTaskForceDummy): HqTaskForceDummyFlags {
  const mask = Number(code);
  return {
    isFeintDummy: (mask & 1) !== 0,
    isHeadquarters: (mask & 2) !== 0,
    isTaskForce: (mask & 4) !== 0,
  };
}

/** Encodes HQ, Task Force, and Feint/Dummy boolean flags into digit 7 (`'0'`–`'7'`). */
export function encodeHqTaskForceDummy(
  flags: Partial<HqTaskForceDummyFlags>,
): SidcHqTaskForceDummy {
  const mask =
    (flags.isFeintDummy ? 1 : 0) | (flags.isHeadquarters ? 2 : 0) | (flags.isTaskForce ? 4 : 0);
  return String(mask) as SidcHqTaskForceDummy;
}

/** Classifies a two-digit Amplifier code (`'00'`–`'99'`) into its high-level category. */
export function getAmplifierCategory(code: string): SidcAmplifierCategory {
  if (code === '00') {
    return 'none';
  }
  if (ECHELON_CODES.has(code)) {
    return 'echelon';
  }
  if (MOBILITY_CODES.has(code)) {
    return 'mobility';
  }
  if (TOWED_ARRAY_CODES.has(code)) {
    return 'towed-array';
  }
  if (code === '71') {
    return 'leadership';
  }
  return 'other';
}
