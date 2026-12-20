import {
  decodeHqTaskForceDummy,
  getAmplifierCategory,
  resolveEffectiveIdentity,
  SIDC_AMPLIFIER_ARIA_LABELS,
  SIDC_CONTEXTS,
  SIDC_EFFECTIVE_IDENTITY_LABELS,
  SIDC_STATUS_ARIA_QUALIFIERS,
  SIDC_SYMBOL_SET_FALLBACK_NOUNS,
  SIDC_SYMBOL_SETS,
} from './constants.js';
import type { ParsedSidc } from './types.js';

const LAND_UNIT_SELF_NAMED_SUFFIX_RE = /\b(?:Unit|Headquarters|Forces|Police|Facility)$/i;

/**
 * Pure ARIA description formatter with zero dependency on `CORE_ENTITY_NAMES`.
 * Used by both `describeSidc` (with `CORE_ENTITY_NAMES` fallback) and `renderSymbol`
 * (with registered `SymbolSetDefinition` metadata) so tree-shaken renderer bundles
 * never pull in unused symbol set tables.
 */
export function formatSidcDescription(
  parsed: ParsedSidc,
  resolvedEntityName: string | undefined,
): string {
  const effectiveIdentity = resolveEffectiveIdentity(parsed.context, parsed.standardIdentity);
  const identityLabel = SIDC_EFFECTIVE_IDENTITY_LABELS[effectiveIdentity];

  const normalizedEntity =
    resolvedEntityName !== undefined && resolvedEntityName.trim().length > 0
      ? resolvedEntityName.trim()
      : undefined;

  const amplifierCategory = getAmplifierCategory(parsed.amplifier);
  const amplifierAria = (
    SIDC_AMPLIFIER_ARIA_LABELS as Readonly<Record<string, string | undefined>>
  )[parsed.amplifier];

  let nounPhrase: string;
  if (normalizedEntity !== undefined) {
    if (parsed.symbolSet === SIDC_SYMBOL_SETS.LAND_UNIT) {
      if (amplifierCategory === 'echelon' && amplifierAria !== undefined) {
        nounPhrase = `${normalizedEntity} ${amplifierAria}`;
      } else if (LAND_UNIT_SELF_NAMED_SUFFIX_RE.test(normalizedEntity)) {
        nounPhrase = normalizedEntity;
      } else {
        nounPhrase = `${normalizedEntity} Unit`;
      }
    } else if (amplifierCategory === 'echelon' && amplifierAria !== undefined) {
      nounPhrase = `${normalizedEntity} ${amplifierAria}`;
    } else {
      nounPhrase = normalizedEntity;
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
