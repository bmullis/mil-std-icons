import {
  COT_AFFILIATIONS,
  COT_BATTLE_DIMENSIONS,
  COT_ROOT_CATEGORIES,
  type CotAffiliation,
  type CotBattleDimension,
  type CotNonAtomRootCategory,
  type CotRootCategory,
  type ParseCotTypeResult,
} from './types.js';

const COT_ROOT_SET = new Set<string>(COT_ROOT_CATEGORIES);
const COT_AFFILIATION_SET = new Set<string>(COT_AFFILIATIONS);
const COT_DIMENSION_SET = new Set<string>(COT_BATTLE_DIMENSIONS);
const VALID_COT_SEGMENT_RE = /^[a-zA-Z0-9_]+$/;

/** Human-readable labels for CoT root categories. */
export const COT_ROOT_LABELS: Readonly<Record<CotRootCategory, string>> = {
  a: 'Atom',
  b: 'Bits',
  t: 'Tasking',
  r: 'Reply',
  y: 'Capability/Ack',
  c: 'Capability',
};

/** Human-readable labels for CoT Atom affiliation characters. */
export const COT_AFFILIATION_LABELS: Readonly<Record<CotAffiliation, string>> = {
  p: 'Pending',
  u: 'Unknown',
  a: 'Assumed Friend',
  f: 'Friend',
  n: 'Neutral',
  s: 'Suspect',
  h: 'Hostile',
  j: 'Joker',
  k: 'Faker',
  d: 'Exercise Pending',
  g: 'Exercise Unknown',
  o: 'None Specified',
  x: 'Other',
};

/** Human-readable labels for CoT Atom battle dimensions. */
export const COT_BATTLE_DIMENSION_LABELS: Readonly<Record<CotBattleDimension, string>> = {
  A: 'Air',
  G: 'Ground',
  S: 'Sea Surface',
  U: 'Subsurface',
  P: 'Space',
  F: 'Special Operations Forces',
  O: 'Stability Operations / Activities',
  C: 'Cyberspace',
  X: 'Other',
  Z: 'Unknown',
};

/** Type guard checking whether a string is a recognized CoT root category. */
export function isCotRootCategory(value: string): value is CotRootCategory {
  return COT_ROOT_SET.has(value);
}

/** Type guard checking whether a string is a recognized CoT Atom affiliation character. */
export function isCotAffiliation(value: string): value is CotAffiliation {
  return COT_AFFILIATION_SET.has(value);
}

/** Type guard checking whether a string is a recognized CoT Atom battle dimension character. */
export function isCotBattleDimension(value: string): value is CotBattleDimension {
  return COT_DIMENSION_SET.has(value);
}

/**
 * Parses a Cursor on Target (CoT Type) classification string into a strictly typed discriminated
 * result for either an Atom (`a-*`) or Non-Atom (`b-*`, `t-*`, `r-*`, `y-*`, `c-*`) event.
 * Never throws on empty, malformed, or non-string runtime input.
 */
export function parseCotType(cotType: string): ParseCotTypeResult {
  if (typeof cotType !== 'string') {
    return {
      ok: false,
      raw: '',
      reason: 'CoT type must be a non-empty string.',
    };
  }

  if (cotType.length === 0) {
    return {
      ok: false,
      raw: cotType,
      reason: 'CoT type must not be empty.',
    };
  }

  const rawSegments = cotType.split('-');
  for (let i = 0; i < rawSegments.length; i += 1) {
    const segment = rawSegments[i];
    if (segment === undefined || segment.length === 0 || !VALID_COT_SEGMENT_RE.test(segment)) {
      return {
        ok: false,
        raw: cotType,
        reason: `Invalid CoT segment at index ${i}: segments must be non-empty ASCII alphanumeric tokens.`,
      };
    }
  }

  const rootCandidate = rawSegments[0]?.toLowerCase() ?? '';
  if (!isCotRootCategory(rootCandidate)) {
    return {
      ok: false,
      raw: cotType,
      reason: `Unrecognized CoT root category "${rawSegments[0]}".`,
    };
  }

  if (rootCandidate === 'a') {
    if (rawSegments.length < 3) {
      return {
        ok: false,
        raw: cotType,
        reason:
          'Atom CoT type must contain at least 3 segments: "a-<affiliation>-<battleDimension>".',
      };
    }

    const affiliationCandidate = rawSegments[1]?.toLowerCase() ?? '';
    if (!isCotAffiliation(affiliationCandidate)) {
      return {
        ok: false,
        raw: cotType,
        reason: `Unrecognized CoT Atom affiliation "${rawSegments[1]}".`,
      };
    }

    const dimensionCandidate = rawSegments[2]?.toUpperCase() ?? '';
    if (!isCotBattleDimension(dimensionCandidate)) {
      return {
        ok: false,
        raw: cotType,
        reason: `Unrecognized CoT Atom battle dimension "${rawSegments[2]}".`,
      };
    }

    const functionSegments = rawSegments.slice(3);
    const normalizedSegments = ['a', affiliationCandidate, dimensionCandidate, ...functionSegments];

    return {
      ok: true,
      value: {
        kind: 'atom',
        raw: cotType,
        normalized: normalizedSegments.join('-'),
        root: 'a',
        affiliation: affiliationCandidate,
        battleDimension: dimensionCandidate,
        functionSegments,
        functionPath: functionSegments.join('-'),
        segments: normalizedSegments,
      },
    };
  }

  const normalizedSegments = rawSegments.map((segment) => segment.toLowerCase());
  const subSegments = normalizedSegments.slice(1);

  return {
    ok: true,
    value: {
      kind: 'non-atom',
      raw: cotType,
      normalized: normalizedSegments.join('-'),
      root: rootCandidate as CotNonAtomRootCategory,
      segments: normalizedSegments,
      subSegments,
    },
  };
}
