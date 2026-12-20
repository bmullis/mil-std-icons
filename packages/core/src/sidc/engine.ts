import {
  CORE_SYMBOL_SETS,
  decodeHqTaskForceDummy,
  encodeHqTaskForceDummy,
  getAmplifierCategory,
  isCoreSymbolSet,
  isValidHqTaskForceDummy,
  isValidSidcContext,
  isValidSidcStatus,
  isValidSidcVersion,
  isValidStandardIdentity,
  isValidSymbolSet,
  resolveEffectiveIdentity,
  SIDC_AMPLIFIER_ARIA_LABELS,
  SIDC_AMPLIFIERS,
  SIDC_CONTEXTS,
  SIDC_EFFECTIVE_IDENTITY_LABELS,
  SIDC_FIELD_SPANS,
  SIDC_HQ_TASK_FORCE_DUMMY,
  SIDC_LENGTH,
  SIDC_STANDARD_IDENTITIES,
  SIDC_STATUS_ARIA_QUALIFIERS,
  SIDC_STATUSES,
  SIDC_SYMBOL_SET_FALLBACK_NOUNS,
  SIDC_SYMBOL_SETS,
  SIDC_VERSIONS,
} from './constants.js';
import { getCoreEntityName } from './entities.js';
import type {
  BuildSidcInput,
  DescribeSidcOptions,
  ParsedSidc,
  ParseSidcResult,
  SidcAmplifier,
  SidcContext,
  SidcFieldName,
  SidcHqTaskForceDummy,
  SidcStandardIdentity,
  SidcStatus,
  SidcSymbolSet,
  SidcValidationError,
  SidcValidationResult,
  SidcVersion,
} from './types.js';

const ASCII_DIGITS_RE = /^[0-9]+$/;
const TWO_ASCII_DIGITS_RE = /^[0-9]{2}$/;
const SIX_ASCII_DIGITS_RE = /^[0-9]{6}$/;
const LAND_UNIT_SELF_NAMED_SUFFIX_RE = /\b(?:Unit|Headquarters|Forces|Police|Facility)$/i;
const UNKNOWN_SYMBOL_LABEL = 'Unknown Tactical Symbol';

function isAsciiDigit(charCode: number): boolean {
  return charCode >= 48 && charCode <= 57;
}

function collectNonDigitErrors(
  text: string,
  field: SidcFieldName,
  offset: number,
  errors: SidcValidationError[],
): boolean {
  let hasError = false;
  let index = 0;

  while (index < text.length) {
    if (!isAsciiDigit(text.charCodeAt(index))) {
      const spanStart = index;
      while (index < text.length && !isAsciiDigit(text.charCodeAt(index))) {
        index += 1;
      }
      const badSlice = text.slice(spanStart, index);
      errors.push({
        field,
        start: offset + spanStart,
        end: offset + index,
        code: 'NON_DIGIT_CHARACTER',
        message: `Field "${field}" must contain only ASCII digits 0-9; found ${JSON.stringify(badSlice)} at index ${offset + spanStart}.`,
      });
      hasError = true;
    } else {
      index += 1;
    }
  }

  return hasError;
}

/**
 * Validates a 20-digit MIL-STD-2525D/E & APP-6D/E SIDC string.
 * Never throws on malformed or non-string runtime input.
 */
export function validateSidc(sidc: string): SidcValidationResult {
  if (typeof sidc !== 'string') {
    return {
      valid: false,
      errors: [
        {
          field: 'sidc',
          start: 0,
          end: 0,
          code: 'INVALID_TYPE',
          message: 'SIDC must be a string.',
        },
      ],
    };
  }

  const errors: SidcValidationError[] = [];

  if (sidc.length !== SIDC_LENGTH) {
    errors.push({
      field: 'sidc',
      start: 0,
      end: sidc.length,
      code: 'INVALID_LENGTH',
      message: `SIDC must be exactly ${SIDC_LENGTH} ASCII digits long (received ${sidc.length}).`,
    });
    if (sidc.length > 0 && !ASCII_DIGITS_RE.test(sidc)) {
      collectNonDigitErrors(sidc, 'sidc', 0, errors);
    }
    return { valid: false, errors };
  }

  const [vStart, vEnd] = SIDC_FIELD_SPANS.version;
  const version = sidc.slice(vStart, vEnd);
  if (!collectNonDigitErrors(version, 'version', vStart, errors) && !isValidSidcVersion(version)) {
    errors.push({
      field: 'version',
      start: vStart,
      end: vEnd,
      code: 'INVALID_VERSION',
      message: `Unsupported SIDC version "${version}" (expected "10", "11", or "13").`,
    });
  }

  const [cStart, cEnd] = SIDC_FIELD_SPANS.context;
  const context = sidc.slice(cStart, cEnd);
  if (!collectNonDigitErrors(context, 'context', cStart, errors) && !isValidSidcContext(context)) {
    errors.push({
      field: 'context',
      start: cStart,
      end: cEnd,
      code: 'INVALID_CONTEXT',
      message: `Invalid Context "${context}" (expected "0" Reality, "1" Exercise, or "2" Simulation).`,
    });
  }

  const [idStart, idEnd] = SIDC_FIELD_SPANS.standardIdentity;
  const standardIdentity = sidc.slice(idStart, idEnd);
  if (
    !collectNonDigitErrors(standardIdentity, 'standardIdentity', idStart, errors) &&
    !isValidStandardIdentity(standardIdentity)
  ) {
    errors.push({
      field: 'standardIdentity',
      start: idStart,
      end: idEnd,
      code: 'INVALID_STANDARD_IDENTITY',
      message: `Invalid Standard Identity "${standardIdentity}" (expected "0" through "6").`,
    });
  }

  const [ssStart, ssEnd] = SIDC_FIELD_SPANS.symbolSet;
  const symbolSet = sidc.slice(ssStart, ssEnd);
  if (
    !collectNonDigitErrors(symbolSet, 'symbolSet', ssStart, errors) &&
    !isValidSymbolSet(symbolSet)
  ) {
    errors.push({
      field: 'symbolSet',
      start: ssStart,
      end: ssEnd,
      code: 'INVALID_SYMBOL_SET',
      message: `Unrecognized MIL-STD-2525D/E & APP-6D/E Symbol Set "${symbolSet}".`,
    });
  }

  const [stStart, stEnd] = SIDC_FIELD_SPANS.status;
  const status = sidc.slice(stStart, stEnd);
  if (!collectNonDigitErrors(status, 'status', stStart, errors) && !isValidSidcStatus(status)) {
    errors.push({
      field: 'status',
      start: stStart,
      end: stEnd,
      code: 'INVALID_STATUS',
      message: `Invalid Status "${status}" (expected "0" through "5").`,
    });
  }

  const [hqStart, hqEnd] = SIDC_FIELD_SPANS.hqTaskForceDummy;
  const hqTaskForceDummy = sidc.slice(hqStart, hqEnd);
  if (
    !collectNonDigitErrors(hqTaskForceDummy, 'hqTaskForceDummy', hqStart, errors) &&
    !isValidHqTaskForceDummy(hqTaskForceDummy)
  ) {
    errors.push({
      field: 'hqTaskForceDummy',
      start: hqStart,
      end: hqEnd,
      code: 'INVALID_HQ_TASK_FORCE_DUMMY',
      message: `Invalid HQ/Task Force/Dummy code "${hqTaskForceDummy}" (expected "0" through "7").`,
    });
  }

  const [ampStart, ampEnd] = SIDC_FIELD_SPANS.amplifier;
  collectNonDigitErrors(sidc.slice(ampStart, ampEnd), 'amplifier', ampStart, errors);

  const [entStart, entEnd] = SIDC_FIELD_SPANS.entityCode;
  collectNonDigitErrors(sidc.slice(entStart, entEnd), 'entityCode', entStart, errors);

  const [m1Start, m1End] = SIDC_FIELD_SPANS.modifier1;
  collectNonDigitErrors(sidc.slice(m1Start, m1End), 'modifier1', m1Start, errors);

  const [m2Start, m2End] = SIDC_FIELD_SPANS.modifier2;
  collectNonDigitErrors(sidc.slice(m2Start, m2End), 'modifier2', m2Start, errors);

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Parses a 20-digit MIL-STD-2525D/E & APP-6D/E SIDC into a strictly typed `ParsedSidc`.
 * Returns a discriminated result and never throws on malformed input.
 */
export function parseSidc(sidc: string): ParseSidcResult {
  const validation = validateSidc(sidc);
  if (!validation.valid) {
    return {
      ok: false,
      errors: validation.errors,
    };
  }

  const version = sidc.slice(...SIDC_FIELD_SPANS.version) as SidcVersion;
  const context = sidc.slice(...SIDC_FIELD_SPANS.context) as SidcContext;
  const standardIdentity = sidc.slice(...SIDC_FIELD_SPANS.standardIdentity) as SidcStandardIdentity;
  const symbolSet = sidc.slice(...SIDC_FIELD_SPANS.symbolSet) as SidcSymbolSet;
  const status = sidc.slice(...SIDC_FIELD_SPANS.status) as SidcStatus;
  const hqTaskForceDummy = sidc.slice(...SIDC_FIELD_SPANS.hqTaskForceDummy) as SidcHqTaskForceDummy;
  const amplifier = sidc.slice(...SIDC_FIELD_SPANS.amplifier) as SidcAmplifier;
  const entityCode = sidc.slice(...SIDC_FIELD_SPANS.entityCode);
  const entity = sidc.slice(...SIDC_FIELD_SPANS.entity);
  const entityType = sidc.slice(...SIDC_FIELD_SPANS.entityType);
  const entitySubtype = sidc.slice(...SIDC_FIELD_SPANS.entitySubtype);
  const modifier1 = sidc.slice(...SIDC_FIELD_SPANS.modifier1);
  const modifier2 = sidc.slice(...SIDC_FIELD_SPANS.modifier2);

  const hqFlags = decodeHqTaskForceDummy(hqTaskForceDummy);

  return {
    ok: true,
    value: {
      raw: sidc,
      version,
      context,
      standardIdentity,
      effectiveIdentity: resolveEffectiveIdentity(context, standardIdentity),
      symbolSet,
      isCoreSymbolSet: isCoreSymbolSet(symbolSet),
      status,
      hqTaskForceDummy,
      isHeadquarters: hqFlags.isHeadquarters,
      isTaskForce: hqFlags.isTaskForce,
      isFeintDummy: hqFlags.isFeintDummy,
      amplifier,
      amplifierCategory: getAmplifierCategory(amplifier),
      entityCode,
      entity,
      entityType,
      entitySubtype,
      modifier1,
      modifier2,
    },
  };
}

function assertTwoDigitField(name: string, value: unknown): string {
  if (typeof value !== 'string' || !TWO_ASCII_DIGITS_RE.test(value)) {
    throw new RangeError(
      `Invalid ${name} ${JSON.stringify(value)}: expected a 2-digit ASCII numeric string ("00"–"99").`,
    );
  }
  return value;
}

function resolveBuildHqTaskForceDummy(input: BuildSidcInput): SidcHqTaskForceDummy {
  const hasFlags =
    input.isHeadquarters !== undefined ||
    input.isTaskForce !== undefined ||
    input.isFeintDummy !== undefined;

  if (input.hqTaskForceDummy !== undefined) {
    if (
      typeof input.hqTaskForceDummy !== 'string' ||
      !isValidHqTaskForceDummy(input.hqTaskForceDummy)
    ) {
      throw new RangeError(
        `Invalid hqTaskForceDummy ${JSON.stringify(input.hqTaskForceDummy)}: expected "0" through "7".`,
      );
    }
    if (hasFlags) {
      const decoded = decodeHqTaskForceDummy(input.hqTaskForceDummy);
      if (
        (input.isHeadquarters !== undefined && input.isHeadquarters !== decoded.isHeadquarters) ||
        (input.isTaskForce !== undefined && input.isTaskForce !== decoded.isTaskForce) ||
        (input.isFeintDummy !== undefined && input.isFeintDummy !== decoded.isFeintDummy)
      ) {
        throw new RangeError(
          `Conflicting hqTaskForceDummy ("${input.hqTaskForceDummy}") and boolean HQ/Task Force/Feint-Dummy flags.`,
        );
      }
    }
    return input.hqTaskForceDummy;
  }

  if (hasFlags) {
    return encodeHqTaskForceDummy({
      isHeadquarters: Boolean(input.isHeadquarters),
      isTaskForce: Boolean(input.isTaskForce),
      isFeintDummy: Boolean(input.isFeintDummy),
    });
  }

  return SIDC_HQ_TASK_FORCE_DUMMY.NONE;
}

function resolveBuildEntityCode(input: BuildSidcInput): string {
  const hasSegments =
    input.entity !== undefined ||
    input.entityType !== undefined ||
    input.entitySubtype !== undefined;

  if (input.entityCode !== undefined) {
    if (typeof input.entityCode !== 'string' || !SIX_ASCII_DIGITS_RE.test(input.entityCode)) {
      throw new RangeError(
        `Invalid entityCode ${JSON.stringify(input.entityCode)}: expected a 6-digit ASCII numeric string ("000000"–"999999").`,
      );
    }
    if (hasSegments) {
      const expectedEntity = input.entityCode.slice(0, 2);
      const expectedType = input.entityCode.slice(2, 4);
      const expectedSubtype = input.entityCode.slice(4, 6);

      if (input.entity !== undefined) {
        const entity = assertTwoDigitField('entity', input.entity);
        if (entity !== expectedEntity) {
          throw new RangeError(
            `Conflicting entityCode ("${input.entityCode}") and entity ("${entity}").`,
          );
        }
      }
      if (input.entityType !== undefined) {
        const entityType = assertTwoDigitField('entityType', input.entityType);
        if (entityType !== expectedType) {
          throw new RangeError(
            `Conflicting entityCode ("${input.entityCode}") and entityType ("${entityType}").`,
          );
        }
      }
      if (input.entitySubtype !== undefined) {
        const entitySubtype = assertTwoDigitField('entitySubtype', input.entitySubtype);
        if (entitySubtype !== expectedSubtype) {
          throw new RangeError(
            `Conflicting entityCode ("${input.entityCode}") and entitySubtype ("${entitySubtype}").`,
          );
        }
      }
    }
    return input.entityCode;
  }

  if (hasSegments) {
    const entity = input.entity !== undefined ? assertTwoDigitField('entity', input.entity) : '00';
    const entityType =
      input.entityType !== undefined ? assertTwoDigitField('entityType', input.entityType) : '00';
    const entitySubtype =
      input.entitySubtype !== undefined
        ? assertTwoDigitField('entitySubtype', input.entitySubtype)
        : '00';
    return `${entity}${entityType}${entitySubtype}`;
  }

  return '000000';
}

/**
 * Constructs a normalized 20-digit MIL-STD-2525D/E & APP-6D/E SIDC string.
 * Validates all supplied fields and throws a descriptive `RangeError` on invalid input.
 */
export function buildSidc(input: BuildSidcInput = {}): string {
  if (typeof input !== 'object' || input === null) {
    throw new RangeError('buildSidc input must be an object.');
  }

  const version = input.version ?? SIDC_VERSIONS.MIL_STD_2525D;
  if (typeof version !== 'string' || !isValidSidcVersion(version)) {
    throw new RangeError(
      `Invalid version ${JSON.stringify(version)}: expected "10", "11", or "13".`,
    );
  }

  const context = input.context ?? SIDC_CONTEXTS.REALITY;
  if (typeof context !== 'string' || !isValidSidcContext(context)) {
    throw new RangeError(
      `Invalid context ${JSON.stringify(context)}: expected "0" (Reality), "1" (Exercise), or "2" (Simulation).`,
    );
  }

  const standardIdentity = input.standardIdentity ?? SIDC_STANDARD_IDENTITIES.FRIEND;
  if (typeof standardIdentity !== 'string' || !isValidStandardIdentity(standardIdentity)) {
    throw new RangeError(
      `Invalid standardIdentity ${JSON.stringify(standardIdentity)}: expected "0" through "6".`,
    );
  }

  const symbolSet = input.symbolSet ?? CORE_SYMBOL_SETS.LAND_UNIT;
  if (typeof symbolSet !== 'string' || !isValidSymbolSet(symbolSet)) {
    throw new RangeError(
      `Invalid symbolSet ${JSON.stringify(symbolSet)}: unrecognized MIL-STD-2525D/E & APP-6D/E Symbol Set.`,
    );
  }

  const status = input.status ?? SIDC_STATUSES.PRESENT;
  if (typeof status !== 'string' || !isValidSidcStatus(status)) {
    throw new RangeError(`Invalid status ${JSON.stringify(status)}: expected "0" through "5".`);
  }

  const hqTaskForceDummy = resolveBuildHqTaskForceDummy(input);
  const amplifier = assertTwoDigitField('amplifier', input.amplifier ?? SIDC_AMPLIFIERS.NONE);
  const entityCode = resolveBuildEntityCode(input);
  const modifier1 = assertTwoDigitField('modifier1', input.modifier1 ?? '00');
  const modifier2 = assertTwoDigitField('modifier2', input.modifier2 ?? '00');

  return `${version}${context}${standardIdentity}${symbolSet}${status}${hqTaskForceDummy}${amplifier}${entityCode}${modifier1}${modifier2}`;
}

function isParsedSidcLike(value: unknown): value is ParsedSidc {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<ParsedSidc>;
  return (
    typeof candidate.context === 'string' &&
    isValidSidcContext(candidate.context) &&
    typeof candidate.standardIdentity === 'string' &&
    isValidStandardIdentity(candidate.standardIdentity) &&
    typeof candidate.symbolSet === 'string' &&
    isValidSymbolSet(candidate.symbolSet) &&
    typeof candidate.status === 'string' &&
    isValidSidcStatus(candidate.status) &&
    typeof candidate.hqTaskForceDummy === 'string' &&
    isValidHqTaskForceDummy(candidate.hqTaskForceDummy) &&
    typeof candidate.amplifier === 'string' &&
    TWO_ASCII_DIGITS_RE.test(candidate.amplifier) &&
    typeof candidate.entityCode === 'string' &&
    SIX_ASCII_DIGITS_RE.test(candidate.entityCode)
  );
}

/**
 * Generates a concise, deterministic, accessible English description suitable for `aria-label` and SVG `<title>`.
 * Falls back cleanly to `"<Identity> <Symbol Set>"` for unrecognized entity codes and
 * `"Unknown Tactical Symbol"` for invalid SIDC strings. Never throws.
 */
export function describeSidc(
  sidcOrParsed: string | ParsedSidc,
  options?: DescribeSidcOptions,
): string {
  let parsed: ParsedSidc;

  if (typeof sidcOrParsed === 'string') {
    const result = parseSidc(sidcOrParsed);
    if (!result.ok) {
      return UNKNOWN_SYMBOL_LABEL;
    }
    parsed = result.value;
  } else if (isParsedSidcLike(sidcOrParsed)) {
    parsed = sidcOrParsed;
  } else {
    return UNKNOWN_SYMBOL_LABEL;
  }

  const effectiveIdentity = resolveEffectiveIdentity(parsed.context, parsed.standardIdentity);
  const identityLabel = SIDC_EFFECTIVE_IDENTITY_LABELS[effectiveIdentity];

  const customEntityName = options?.entityNameResolver?.(parsed.symbolSet, parsed.entityCode);
  const resolvedEntity = customEntityName ?? getCoreEntityName(parsed.symbolSet, parsed.entityCode);

  const amplifierCategory = getAmplifierCategory(parsed.amplifier);
  const amplifierAria = (
    SIDC_AMPLIFIER_ARIA_LABELS as Readonly<Record<string, string | undefined>>
  )[parsed.amplifier];

  let nounPhrase: string;
  if (resolvedEntity !== undefined) {
    if (parsed.symbolSet === SIDC_SYMBOL_SETS.LAND_UNIT) {
      if (amplifierCategory === 'echelon' && amplifierAria !== undefined) {
        nounPhrase = `${resolvedEntity} ${amplifierAria}`;
      } else if (LAND_UNIT_SELF_NAMED_SUFFIX_RE.test(resolvedEntity)) {
        nounPhrase = resolvedEntity;
      } else {
        nounPhrase = `${resolvedEntity} Unit`;
      }
    } else if (amplifierCategory === 'echelon' && amplifierAria !== undefined) {
      nounPhrase = `${resolvedEntity} ${amplifierAria}`;
    } else {
      nounPhrase = resolvedEntity;
    }
  } else {
    const fallbackNoun = SIDC_SYMBOL_SET_FALLBACK_NOUNS[parsed.symbolSet];
    if (amplifierCategory === 'echelon' && amplifierAria !== undefined) {
      nounPhrase = `${fallbackNoun} ${amplifierAria}`;
    } else {
      nounPhrase = fallbackNoun;
    }
  }

  const suffixParts: string[] = [];
  if (amplifierCategory === 'leadership' && amplifierAria !== undefined) {
    suffixParts.push(amplifierAria);
  }

  const hqFlags = decodeHqTaskForceDummy(parsed.hqTaskForceDummy);
  if (hqFlags.isFeintDummy) {
    suffixParts.push('Feint/Dummy');
  }
  if (hqFlags.isTaskForce) {
    suffixParts.push('Task Force');
  }
  if (hqFlags.isHeadquarters) {
    suffixParts.push('HQ');
  }

  if (suffixParts.length > 0) {
    nounPhrase = `${nounPhrase} ${suffixParts.join(' ')}`;
  }

  const parentheticals: string[] = [];
  if (
    (amplifierCategory === 'mobility' || amplifierCategory === 'towed-array') &&
    amplifierAria !== undefined
  ) {
    parentheticals.push(amplifierAria);
  }

  const statusQualifier = SIDC_STATUS_ARIA_QUALIFIERS[parsed.status];
  if (statusQualifier !== undefined) {
    parentheticals.push(statusQualifier);
  }

  if (parsed.context === SIDC_CONTEXTS.EXERCISE) {
    parentheticals.push('Exercise');
  } else if (parsed.context === SIDC_CONTEXTS.SIMULATION) {
    parentheticals.push('Simulation');
  }

  const baseDescription = `${identityLabel} ${nounPhrase}`;
  return parentheticals.length > 0
    ? `${baseDescription} (${parentheticals.join(', ')})`
    : baseDescription;
}
