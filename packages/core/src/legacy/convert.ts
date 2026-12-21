import {
  isValidSidcVersion,
  SIDC_AMPLIFIERS,
  SIDC_CONTEXTS,
  SIDC_HQ_TASK_FORCE_DUMMY,
  SIDC_LENGTH,
  SIDC_STANDARD_IDENTITIES,
  SIDC_STATUSES,
  SIDC_SYMBOL_SETS,
  SIDC_VERSIONS,
} from '../sidc/constants.js';
import { buildSidc, parseSidc } from '../sidc/engine.js';
import type {
  SidcAmplifier,
  SidcContext,
  SidcHqTaskForceDummy,
  SidcStandardIdentity,
  SidcStatus,
  SidcSymbolSet,
  SidcVersion,
} from '../sidc/types.js';
import {
  isSidc15Filler,
  isSidc15FillerChar,
  SIDC15_AFFILIATION_MAP,
  SIDC15_CODING_SCHEME_SET,
  SIDC15_ECHELON_MAP,
  SIDC15_FIELD_SPANS,
  SIDC15_HQ_TF_DUMMY_MAP,
  SIDC15_LENGTH,
  SIDC15_MOBILITY_AND_TOWED_MAP,
  SIDC15_STATUS_MAP,
  SIDC15_WEATHER_CATEGORY_SYMBOL_SET,
} from './constants.js';
import { resolveSidc15FunctionMapping } from './mappings.js';
import type {
  NormalizeSidcOptions,
  NormalizeSidcResult,
  Sidc15CodingScheme,
  Sidc15ConversionError,
  Sidc15Diagnostic,
  Sidc15To20Options,
  Sidc15To20Result,
} from './types.js';

/**
 * Strict structural pattern for 15-character MIL-STD-2525C codes (case-insensitive ASCII):
 * - `[0]` Coding Scheme: `S`, `G`, `W`, `I`, `O`, `E`
 * - `[1]` Affiliation (or Weather category `A`/`O`/`S`): standard 2525C affiliation letters or `-`/`*` filler
 * - `[2]` Battle Dimension / Category: ASCII letter or `-`/`*` filler
 * - `[3]` Status: ASCII letter or `-`/`*` filler
 * - `[4..9]` Function ID: 6 ASCII alphanumerics or `-`/`*` fillers
 * - `[10..11]` Symbol Modifiers: 2 ASCII alphanumerics or `-`/`*` fillers
 * - `[12..13]` Country Code: 2 ASCII letters or `-`/`*` fillers
 * - `[14]` Order of Battle: 1 ASCII letter or `-`/`*` filler
 */
const SIDC15_STRUCTURE_RE =
  /^[SGWIOE][PUAFNSHGWMDLJK\-*O][A-Z\-*][A-Z\-*][A-Z0-9\-*]{6}[A-Z0-9\-*]{2}[A-Z\-*]{2}[A-Z\-*]$/i;

const ASCII_LETTER_OR_FILLER_RE = /^[A-Z\-*]$/;
const ASCII_ALNUM_OR_FILLER_RE = /^[A-Z0-9\-*]+$/;
const ASCII_LETTERS_OR_FILLER_RE = /^[A-Z\-*]+$/;

/**
 * Fast, strict structural detector for 15-character MIL-STD-2525C SIDC strings.
 * Rejects 20-digit SIDCs, wrong lengths, whitespace, non-ASCII, and invalid scheme/character patterns.
 * Never throws.
 */
export function isSidc15(input: unknown): input is string {
  return (
    typeof input === 'string' && input.length === SIDC15_LENGTH && SIDC15_STRUCTURE_RE.test(input)
  );
}

function validateSidc15Structure(input: unknown): readonly Sidc15ConversionError[] {
  if (typeof input !== 'string') {
    return [
      {
        field: 'sidc15',
        start: 0,
        end: 0,
        code: 'INVALID_TYPE',
        message: '15-character MIL-STD-2525C SIDC must be a string.',
      },
    ];
  }

  if (input.length !== SIDC15_LENGTH) {
    return [
      {
        field: 'sidc15',
        start: 0,
        end: input.length,
        code: 'INVALID_LENGTH',
        message: `MIL-STD-2525C SIDC must be exactly ${SIDC15_LENGTH} characters long (received ${input.length}).`,
      },
    ];
  }

  const upper = input.toUpperCase();
  const errors: Sidc15ConversionError[] = [];

  const codingScheme = upper.slice(...SIDC15_FIELD_SPANS.codingScheme);
  if (!SIDC15_CODING_SCHEME_SET.has(codingScheme)) {
    errors.push({
      field: 'codingScheme',
      start: SIDC15_FIELD_SPANS.codingScheme[0],
      end: SIDC15_FIELD_SPANS.codingScheme[1],
      code: 'INVALID_CODING_SCHEME',
      message: `Unsupported MIL-STD-2525C Coding Scheme ${JSON.stringify(codingScheme)} (expected one of S, G, W, I, O, E).`,
    });
  }

  const affiliation = upper.slice(...SIDC15_FIELD_SPANS.affiliation);
  const validWeatherCategory =
    codingScheme === 'W' &&
    (affiliation in SIDC15_WEATHER_CATEGORY_SYMBOL_SET || isSidc15FillerChar(affiliation));
  if (
    !validWeatherCategory &&
    !(affiliation in SIDC15_AFFILIATION_MAP) &&
    !isSidc15FillerChar(affiliation)
  ) {
    errors.push({
      field: 'affiliation',
      start: SIDC15_FIELD_SPANS.affiliation[0],
      end: SIDC15_FIELD_SPANS.affiliation[1],
      code: 'INVALID_AFFILIATION',
      message: `Invalid MIL-STD-2525C Affiliation ${JSON.stringify(affiliation)}.`,
    });
  }

  const dimension = upper.slice(...SIDC15_FIELD_SPANS.battleDimension);
  if (!ASCII_LETTER_OR_FILLER_RE.test(dimension)) {
    errors.push({
      field: 'battleDimension',
      start: SIDC15_FIELD_SPANS.battleDimension[0],
      end: SIDC15_FIELD_SPANS.battleDimension[1],
      code: 'INVALID_BATTLE_DIMENSION',
      message: `Invalid MIL-STD-2525C Battle Dimension ${JSON.stringify(dimension)} (expected ASCII letter or filler).`,
    });
  }

  const status = upper.slice(...SIDC15_FIELD_SPANS.status);
  if (!ASCII_LETTER_OR_FILLER_RE.test(status)) {
    errors.push({
      field: 'status',
      start: SIDC15_FIELD_SPANS.status[0],
      end: SIDC15_FIELD_SPANS.status[1],
      code: 'INVALID_CHARACTER',
      message: `Invalid MIL-STD-2525C Status character ${JSON.stringify(status)}.`,
    });
  }

  const functionId = upper.slice(...SIDC15_FIELD_SPANS.functionId);
  if (!ASCII_ALNUM_OR_FILLER_RE.test(functionId)) {
    errors.push({
      field: 'functionId',
      start: SIDC15_FIELD_SPANS.functionId[0],
      end: SIDC15_FIELD_SPANS.functionId[1],
      code: 'INVALID_CHARACTER',
      message: `MIL-STD-2525C Function ID ${JSON.stringify(functionId)} contains invalid characters.`,
    });
  }

  const symbolModifier = upper.slice(...SIDC15_FIELD_SPANS.symbolModifier);
  if (!ASCII_ALNUM_OR_FILLER_RE.test(symbolModifier)) {
    errors.push({
      field: 'symbolModifier',
      start: SIDC15_FIELD_SPANS.symbolModifier[0],
      end: SIDC15_FIELD_SPANS.symbolModifier[1],
      code: 'INVALID_CHARACTER',
      message: `MIL-STD-2525C Symbol Modifier ${JSON.stringify(symbolModifier)} contains invalid characters.`,
    });
  }

  const countryCode = upper.slice(...SIDC15_FIELD_SPANS.countryCode);
  if (!ASCII_LETTERS_OR_FILLER_RE.test(countryCode)) {
    errors.push({
      field: 'countryCode',
      start: SIDC15_FIELD_SPANS.countryCode[0],
      end: SIDC15_FIELD_SPANS.countryCode[1],
      code: 'INVALID_CHARACTER',
      message: `MIL-STD-2525C Country Code ${JSON.stringify(countryCode)} contains invalid characters.`,
    });
  }

  const orderOfBattle = upper.slice(...SIDC15_FIELD_SPANS.orderOfBattle);
  if (!ASCII_LETTER_OR_FILLER_RE.test(orderOfBattle)) {
    errors.push({
      field: 'orderOfBattle',
      start: SIDC15_FIELD_SPANS.orderOfBattle[0],
      end: SIDC15_FIELD_SPANS.orderOfBattle[1],
      code: 'INVALID_CHARACTER',
      message: `MIL-STD-2525C Order of Battle ${JSON.stringify(orderOfBattle)} contains invalid characters.`,
    });
  }

  return errors;
}

function resolveAffiliation(
  codingScheme: Sidc15CodingScheme,
  affiliation: string,
  diagnostics: Sidc15Diagnostic[],
): { readonly context: SidcContext; readonly standardIdentity: SidcStandardIdentity } {
  if (codingScheme === 'W') {
    diagnostics.push({
      field: 'codingScheme',
      code: 'APPROXIMATE_CODING_SCHEME',
      legacyValue: `${codingScheme}${affiliation}`,
      mappedValue: `${SIDC_CONTEXTS.REALITY}${SIDC_STANDARD_IDENTITIES.UNKNOWN}`,
      message: `Weather coding scheme "${codingScheme}" encodes meteorological category "${affiliation}" rather than military affiliation; defaulted to Reality Unknown.`,
    });
    return {
      context: SIDC_CONTEXTS.REALITY,
      standardIdentity: SIDC_STANDARD_IDENTITIES.UNKNOWN,
    };
  }

  if (isSidc15FillerChar(affiliation)) {
    diagnostics.push({
      field: 'affiliation',
      code: 'APPROXIMATE_AFFILIATION_MAPPING',
      legacyValue: affiliation,
      mappedValue: `${SIDC_CONTEXTS.REALITY}${SIDC_STANDARD_IDENTITIES.UNKNOWN}`,
      message: `Unspecified 2525C Affiliation filler "${affiliation}" defaulted to Reality Unknown.`,
    });
    return {
      context: SIDC_CONTEXTS.REALITY,
      standardIdentity: SIDC_STANDARD_IDENTITIES.UNKNOWN,
    };
  }

  const mapped = SIDC15_AFFILIATION_MAP[affiliation];
  if (mapped === undefined) {
    diagnostics.push({
      field: 'affiliation',
      code: 'APPROXIMATE_AFFILIATION_MAPPING',
      legacyValue: affiliation,
      mappedValue: `${SIDC_CONTEXTS.REALITY}${SIDC_STANDARD_IDENTITIES.UNKNOWN}`,
      message: `Legacy Affiliation "${affiliation}" has no exact 2525D/E counterpart; defaulted to Reality Unknown.`,
    });
    return {
      context: SIDC_CONTEXTS.REALITY,
      standardIdentity: SIDC_STANDARD_IDENTITIES.UNKNOWN,
    };
  }

  if (!mapped.exact) {
    diagnostics.push({
      field: 'affiliation',
      code: 'APPROXIMATE_AFFILIATION_MAPPING',
      legacyValue: affiliation,
      mappedValue: `${mapped.context}${mapped.standardIdentity}`,
      message: `Legacy Affiliation "${affiliation}" (None Specified) has no exact 2525D/E counterpart; mapped to Reality Unknown.`,
    });
  }

  return { context: mapped.context, standardIdentity: mapped.standardIdentity };
}

function resolveStatus(statusChar: string, diagnostics: Sidc15Diagnostic[]): SidcStatus {
  const mapped = SIDC15_STATUS_MAP[statusChar];
  if (mapped !== undefined) {
    return mapped;
  }

  diagnostics.push({
    field: 'status',
    code: 'APPROXIMATE_STATUS_MAPPING',
    legacyValue: statusChar,
    mappedValue: SIDC_STATUSES.PRESENT,
    message: `Legacy Status "${statusChar}" has no exact 2525D/E counterpart; defaulted to Present ("0").`,
  });
  return SIDC_STATUSES.PRESENT;
}

function resolveSymbolModifier(
  symbolModifier: string,
  symbolSet: SidcSymbolSet,
  diagnostics: Sidc15Diagnostic[],
): { readonly hqTaskForceDummy: SidcHqTaskForceDummy; readonly amplifier: SidcAmplifier } {
  if (isSidc15Filler(symbolModifier)) {
    return {
      hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.NONE,
      amplifier: SIDC_AMPLIFIERS.NONE,
    };
  }

  // 1. Equipment Mobility (MO–MY) and Naval Towed Arrays (NS, NL).
  const mobilityOrTowed = SIDC15_MOBILITY_AND_TOWED_MAP[symbolModifier];
  if (mobilityOrTowed !== undefined) {
    return {
      hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.NONE,
      amplifier: mobilityOrTowed,
    };
  }

  const mod0 = symbolModifier.charAt(0);
  const mod1 = symbolModifier.charAt(1);

  // 2. Installation modifiers ('H-' / 'H*' installation indicator, 'HB' feint/dummy installation).
  if (mod0 === 'H') {
    if (isSidc15FillerChar(mod1)) {
      if (symbolSet !== SIDC_SYMBOL_SETS.LAND_INSTALLATIONS) {
        diagnostics.push({
          field: 'symbolModifier',
          code: 'APPROXIMATE_MODIFIER_MAPPING',
          legacyValue: symbolModifier,
          mappedValue: `${SIDC_HQ_TASK_FORCE_DUMMY.NONE}/${SIDC_AMPLIFIERS.NONE}`,
          message: `Legacy Installation modifier "${symbolModifier}" has no separate 2525D/E modifier digit outside Symbol Set 20 (Land Installations).`,
        });
      }
      return {
        hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.NONE,
        amplifier: SIDC_AMPLIFIERS.NONE,
      };
    }
    if (mod1 === 'B') {
      if (symbolSet !== SIDC_SYMBOL_SETS.LAND_INSTALLATIONS) {
        diagnostics.push({
          field: 'symbolModifier',
          code: 'APPROXIMATE_MODIFIER_MAPPING',
          legacyValue: symbolModifier,
          mappedValue: `${SIDC_HQ_TASK_FORCE_DUMMY.FEINT_DUMMY}/${SIDC_AMPLIFIERS.NONE}`,
          message: `Legacy Feint/Dummy Installation modifier "${symbolModifier}" mapped to Feint/Dummy ("1") without changing Symbol Set ${symbolSet}.`,
        });
      }
      return {
        hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.FEINT_DUMMY,
        amplifier: SIDC_AMPLIFIERS.NONE,
      };
    }
  }

  // 3. Command/Deception (char 10: '-', '*', 'A'–'G') + Echelon (char 11: '-', '*', 'A'–'N').
  const hqTfDummy = SIDC15_HQ_TF_DUMMY_MAP[mod0];
  const echelon = SIDC15_ECHELON_MAP[mod1];
  if (hqTfDummy !== undefined && echelon !== undefined) {
    return {
      hqTaskForceDummy: hqTfDummy,
      amplifier: echelon,
    };
  }

  diagnostics.push({
    field: 'symbolModifier',
    code: 'APPROXIMATE_MODIFIER_MAPPING',
    legacyValue: symbolModifier,
    mappedValue: `${SIDC_HQ_TASK_FORCE_DUMMY.NONE}/${SIDC_AMPLIFIERS.NONE}`,
    message: `Legacy Symbol Modifier "${symbolModifier}" has no exact 2525D/E counterpart; defaulted to None ("0"/"00").`,
  });
  return {
    hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.NONE,
    amplifier: SIDC_AMPLIFIERS.NONE,
  };
}

/**
 * Converts a legacy 15-character MIL-STD-2525C SIDC into a validated 20-digit
 * MIL-STD-2525D/E & APP-6D/E SIDC with structured lossy-field diagnostics.
 *
 * Returns a discriminated result (`{ ok: true, sidc, parsed, exact, diagnostics }` or
 * `{ ok: false, errors }`) and never throws on untrusted or malformed input.
 */
export function sidc15To20(sidc15: string, options?: Sidc15To20Options): Sidc15To20Result {
  const version: SidcVersion = options?.version ?? SIDC_VERSIONS.MIL_STD_2525D;
  if (typeof version !== 'string' || !isValidSidcVersion(version)) {
    return {
      ok: false,
      errors: [
        {
          field: 'sidc15',
          start: 0,
          end: 0,
          code: 'INVALID_OPTIONS',
          message: `Unsupported target SIDC version ${JSON.stringify(version)} (expected "10", "11", or "13").`,
        },
      ],
    };
  }

  const structureErrors = validateSidc15Structure(sidc15);
  if (structureErrors.length > 0) {
    return { ok: false, errors: structureErrors };
  }

  const upper = sidc15.toUpperCase();
  const codingScheme = upper.slice(...SIDC15_FIELD_SPANS.codingScheme) as Sidc15CodingScheme;
  const affiliation = upper.slice(...SIDC15_FIELD_SPANS.affiliation);
  const dimension = upper.slice(...SIDC15_FIELD_SPANS.battleDimension);
  const statusChar = upper.slice(...SIDC15_FIELD_SPANS.status);
  const functionId = upper.slice(...SIDC15_FIELD_SPANS.functionId);
  const symbolModifier = upper.slice(...SIDC15_FIELD_SPANS.symbolModifier);
  const countryCode = upper.slice(...SIDC15_FIELD_SPANS.countryCode);
  const orderOfBattle = upper.slice(...SIDC15_FIELD_SPANS.orderOfBattle);

  const diagnostics: Sidc15Diagnostic[] = [];

  // 1. Coding Scheme approximation notes (Emergency Management maps onto Activity / Installations).
  if (codingScheme === 'E') {
    const mappedSet =
      dimension === 'F' ? SIDC_SYMBOL_SETS.LAND_INSTALLATIONS : SIDC_SYMBOL_SETS.ACTIVITY;
    diagnostics.push({
      field: 'codingScheme',
      code: 'APPROXIMATE_CODING_SCHEME',
      legacyValue: `${codingScheme}${dimension}`,
      mappedValue: mappedSet,
      message: `Emergency Management coding scheme "E" (category "${dimension}") has no dedicated 2525D/E Symbol Set; approximated using Symbol Set "${mappedSet}".`,
    });
  }

  // 2. Affiliation → Context + Standard Identity.
  const { context, standardIdentity } = resolveAffiliation(codingScheme, affiliation, diagnostics);

  // 3. Status → 20-digit Status digit.
  const status = resolveStatus(statusChar, diagnostics);

  // 4. Function ID → Symbol Set + 6-digit Entity Code + Sector 1/2 Modifiers.
  const fnResolution = resolveSidc15FunctionMapping(
    codingScheme,
    affiliation,
    dimension,
    functionId,
  );
  if (fnResolution.matchKind === 'prefix') {
    diagnostics.push({
      field: 'functionId',
      code: 'APPROXIMATE_ENTITY_MAPPING',
      legacyValue: functionId,
      mappedValue: `${fnResolution.symbolSet}:${fnResolution.entityCode}`,
      message: `Function ID "${functionId}" resolved via hierarchical parent prefix "${fnResolution.matchedPrefix}" to Symbol Set "${fnResolution.symbolSet}" Entity Code "${fnResolution.entityCode}".`,
    });
  } else if (fnResolution.matchKind === 'fallback') {
    diagnostics.push({
      field: 'functionId',
      code: 'FALLBACK_ENTITY_CODE',
      legacyValue: functionId,
      mappedValue: `${fnResolution.symbolSet}:${fnResolution.entityCode}`,
      message: `Function ID "${functionId}" has no curated 2525D/E entity mapping; fell back to Symbol Set "${fnResolution.symbolSet}" Entity Code "${fnResolution.entityCode}".`,
    });
  }

  // 5. Unrecognized Warfighting battle dimension diagnostic.
  if (
    codingScheme === 'S' &&
    fnResolution.symbolSet === SIDC_SYMBOL_SETS.UNSPECIFIED &&
    !isSidc15FillerChar(dimension) &&
    dimension !== 'X' &&
    dimension !== 'Z'
  ) {
    diagnostics.push({
      field: 'battleDimension',
      code: 'APPROXIMATE_CODING_SCHEME',
      legacyValue: dimension,
      mappedValue: SIDC_SYMBOL_SETS.UNSPECIFIED,
      message: `Unrecognized Warfighting Battle Dimension "${dimension}" mapped to Unspecified Symbol Set ("00").`,
    });
  }

  // 6. Symbol Modifiers (chars 10–11) → HQ/TF/Dummy + Amplifier.
  const { hqTaskForceDummy, amplifier } = resolveSymbolModifier(
    symbolModifier,
    fnResolution.symbolSet,
    diagnostics,
  );

  // 7. Lossy 2525C fields with no 20-digit SIDC equivalent: Country Code (chars 12–13) & Order of Battle (char 14).
  if (!isSidc15Filler(countryCode)) {
    diagnostics.push({
      field: 'countryCode',
      code: 'DROPPED_COUNTRY_CODE',
      legacyValue: countryCode,
      mappedValue: '',
      message: `2525C Country Code "${countryCode}" cannot be represented in a 20-digit MIL-STD-2525D/E SIDC and was omitted.`,
    });
  }

  if (!isSidc15Filler(orderOfBattle)) {
    diagnostics.push({
      field: 'orderOfBattle',
      code: 'DROPPED_ORDER_OF_BATTLE',
      legacyValue: orderOfBattle,
      mappedValue: '',
      message: `2525C Order of Battle "${orderOfBattle}" cannot be represented in a 20-digit MIL-STD-2525D/E SIDC and was omitted.`,
    });
  }

  const sidc = buildSidc({
    version,
    context,
    standardIdentity,
    symbolSet: fnResolution.symbolSet,
    status,
    hqTaskForceDummy,
    amplifier,
    entityCode: fnResolution.entityCode,
    modifier1: fnResolution.modifier1,
    modifier2: fnResolution.modifier2,
  });

  const parsedResult = parseSidc(sidc);
  if (!parsedResult.ok) {
    return {
      ok: false,
      errors: [
        {
          field: 'sidc15',
          start: 0,
          end: SIDC15_LENGTH,
          code: 'INVALID_OPTIONS',
          message: parsedResult.errors.map((err) => err.message).join('; '),
        },
      ],
    };
  }

  return {
    ok: true,
    sidc,
    parsed: parsedResult.value,
    exact: diagnostics.length === 0,
    diagnostics,
  };
}

/**
 * Unified SIDC normalizer accepting either a 20-digit MIL-STD-2525D/E & APP-6D/E SIDC
 * (passed through with `sourceFormat: '20-digit'`, `exact: true`, `diagnostics: []`)
 * or a legacy 15-character MIL-STD-2525C code (converted via `sidc15To20` with `sourceFormat: '15-char'`).
 *
 * Never throws on malformed or untrusted input.
 */
export function normalizeSidc(input: string, options?: NormalizeSidcOptions): NormalizeSidcResult {
  if (typeof input !== 'string') {
    return {
      ok: false,
      errors: [
        {
          field: 'sidc',
          start: 0,
          end: 0,
          code: 'INVALID_TYPE',
          message:
            'SIDC must be a 20-digit MIL-STD-2525D/E string or a 15-character MIL-STD-2525C string.',
        },
      ],
    };
  }

  // Fast path: 20-digit MIL-STD-2525D/E & APP-6D/E SIDC.
  if (input.length === SIDC_LENGTH) {
    const parsed20 = parseSidc(input);
    if (parsed20.ok) {
      return {
        ok: true,
        sourceFormat: '20-digit',
        sidc: parsed20.value.raw,
        parsed: parsed20.value,
        exact: true,
        diagnostics: [],
      };
    }
    return { ok: false, errors: parsed20.errors };
  }

  // Legacy 15-character MIL-STD-2525C path.
  if (input.length === SIDC15_LENGTH) {
    const converted = sidc15To20(input, options);
    if (converted.ok) {
      return {
        ok: true,
        sourceFormat: '15-char',
        sidc: converted.sidc,
        parsed: converted.parsed,
        exact: converted.exact,
        diagnostics: converted.diagnostics,
      };
    }
    return { ok: false, errors: converted.errors };
  }

  // Any other length delegates to 20-digit validation for consistent structured diagnostics.
  const failed = parseSidc(input);
  return {
    ok: false,
    errors: failed.ok ? [] : failed.errors,
  };
}
