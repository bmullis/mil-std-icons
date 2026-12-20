import {
  buildSidc,
  type ParsedSidc,
  parseSidc,
  SIDC_CONTEXTS,
  SIDC_STANDARD_IDENTITIES,
  SIDC_SYMBOL_SETS,
} from '../sidc/index.js';
import { COT_TO_SIDC_AFFILIATION, lookupCotAtomMapping, lookupReverseCotPath } from './mappings.js';
import { parseCotType } from './parser.js';
import type {
  CotAffiliation,
  CotToSidcOptions,
  CotToSidcResult,
  SidcToCotResult,
} from './types.js';

function sidcIdentityToCotAffiliation(parsed: ParsedSidc): CotAffiliation {
  if (parsed.context === SIDC_CONTEXTS.EXERCISE) {
    switch (parsed.standardIdentity) {
      case SIDC_STANDARD_IDENTITIES.PENDING:
        return 'd';
      case SIDC_STANDARD_IDENTITIES.UNKNOWN:
        return 'g';
      case SIDC_STANDARD_IDENTITIES.ASSUMED_FRIEND:
        return 'a';
      case SIDC_STANDARD_IDENTITIES.FRIEND:
        return 'f';
      case SIDC_STANDARD_IDENTITIES.NEUTRAL:
        return 'n';
      case SIDC_STANDARD_IDENTITIES.SUSPECT:
        return 'j';
      case SIDC_STANDARD_IDENTITIES.HOSTILE:
        return 'k';
    }
  }

  switch (parsed.standardIdentity) {
    case SIDC_STANDARD_IDENTITIES.PENDING:
      return 'p';
    case SIDC_STANDARD_IDENTITIES.UNKNOWN:
      return 'u';
    case SIDC_STANDARD_IDENTITIES.ASSUMED_FRIEND:
      return 'a';
    case SIDC_STANDARD_IDENTITIES.FRIEND:
      return 'f';
    case SIDC_STANDARD_IDENTITIES.NEUTRAL:
      return 'n';
    case SIDC_STANDARD_IDENTITIES.SUSPECT:
      return 's';
    case SIDC_STANDARD_IDENTITIES.HOSTILE:
      return 'h';
  }
}

/**
 * Translates a Cursor on Target Atom (`a-*`) CoT Type string into a valid 20-digit
 * MIL-STD-2525D/E & APP-6D/E SIDC with hierarchical prefix fallback.
 *
 * Returns a discriminated result (`{ ok: true, sidc, exact, matchedPrefix, parsed, parsedCot }` or
 * `{ ok: false, reason }`) and never throws on malformed or non-atom CoT strings.
 */
export function cotToSidc(cotType: string, options?: CotToSidcOptions): CotToSidcResult {
  const parsedResult = parseCotType(cotType);
  if (!parsedResult.ok) {
    return { ok: false, reason: parsedResult.reason };
  }

  if (parsedResult.value.kind !== 'atom') {
    return {
      ok: false,
      reason: `CoT type "${parsedResult.value.normalized}" is non-atom (root "${parsedResult.value.root}") and has no 20-digit MIL-STD SIDC representation.`,
    };
  }

  const atom = parsedResult.value;
  const affiliationMapping = COT_TO_SIDC_AFFILIATION[atom.affiliation];
  const hierarchySegments = [atom.battleDimension, ...atom.functionSegments];

  let matched = lookupCotAtomMapping(hierarchySegments.join('-'));
  let matchedDepth = hierarchySegments.length;

  while (matched === undefined && matchedDepth > 1) {
    matchedDepth -= 1;
    matched = lookupCotAtomMapping(hierarchySegments.slice(0, matchedDepth).join('-'));
  }

  const exact = matched !== undefined && matchedDepth === hierarchySegments.length;
  const symbolSet = matched?.symbolSet ?? SIDC_SYMBOL_SETS.UNSPECIFIED;
  const entityCode = matched?.entityCode ?? '000000';
  const matchedPrefix =
    matched !== undefined
      ? `a-${atom.affiliation}-${hierarchySegments.slice(0, matchedDepth).join('-')}`
      : `a-${atom.affiliation}-${atom.battleDimension}`;

  let sidc: string;
  try {
    sidc = buildSidc({
      version: options?.version,
      context: affiliationMapping.context,
      standardIdentity: affiliationMapping.standardIdentity,
      symbolSet,
      status: options?.status,
      hqTaskForceDummy: options?.hqTaskForceDummy,
      isHeadquarters: options?.isHeadquarters,
      isTaskForce: options?.isTaskForce,
      isFeintDummy: options?.isFeintDummy,
      amplifier: options?.amplifier,
      entityCode,
      modifier1: options?.modifier1 ?? matched?.modifier1,
      modifier2: options?.modifier2 ?? matched?.modifier2,
    });
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message : 'Invalid SIDC override options.',
    };
  }

  const parsedSidcResult = parseSidc(sidc);
  if (!parsedSidcResult.ok) {
    return {
      ok: false,
      reason: parsedSidcResult.errors.map((err) => err.message).join('; '),
    };
  }

  return {
    ok: true,
    sidc,
    exact,
    matchedPrefix,
    parsed: parsedSidcResult.value,
    parsedCot: atom,
  };
}

/**
 * Translates a valid 20-digit MIL-STD-2525D/E & APP-6D/E SIDC (or `ParsedSidc`) back into
 * a canonical Cursor on Target Atom (`a-*`) CoT Type string.
 *
 * Preserves Standard Identity and Exercise Joker (`j`) / Faker (`k`) affiliations and falls back
 * cleanly to the symbol-set root CoT path for unmapped entities. Never throws on malformed input.
 */
export function sidcToCot(sidcOrParsed: string | ParsedSidc): SidcToCotResult {
  let parsed: ParsedSidc;

  if (typeof sidcOrParsed === 'string') {
    const result = parseSidc(sidcOrParsed);
    if (!result.ok) {
      return {
        ok: false,
        reason: result.errors.map((err) => err.message).join('; '),
      };
    }
    parsed = result.value;
  } else if (
    typeof sidcOrParsed === 'object' &&
    sidcOrParsed !== null &&
    typeof sidcOrParsed.raw === 'string'
  ) {
    const verified = parseSidc(sidcOrParsed.raw);
    if (!verified.ok) {
      return {
        ok: false,
        reason: verified.errors.map((err) => err.message).join('; '),
      };
    }
    parsed = verified.value;
  } else {
    return {
      ok: false,
      reason: 'sidcToCot expects a 20-digit SIDC string or a valid ParsedSidc object.',
    };
  }

  const affiliation = sidcIdentityToCotAffiliation(parsed);
  const reverse = lookupReverseCotPath(
    parsed.symbolSet,
    parsed.entityCode,
    parsed.modifier1,
    parsed.modifier2,
  );

  return {
    ok: true,
    cotType: `a-${affiliation}-${reverse.path}`,
    exact: reverse.exact,
    parsed,
  };
}
