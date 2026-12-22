import { composeIconRegistry } from '../registry/registry.js';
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
import type { DescribeSidcOptions, ParsedSidc, SidcSymbolSet } from './types.js';

const LAND_UNIT_SELF_NAMED_SUFFIX_RE = /\b(?:Unit|Headquarters|Forces|Police|Facility)$/i;

function normalizeEntityName(name: string | undefined): string | undefined {
  if (name === undefined) {
    return undefined;
  }
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Pure ARIA description formatter with zero dependency on `sidc/entities.ts`.
 * Formats a validated `ParsedSidc` and optional resolved entity name into a deterministic
 * accessible English label.
 */
export function formatSidcDescription(
  parsed: ParsedSidc,
  resolvedEntityName: string | undefined,
): string {
  const effectiveIdentity = resolveEffectiveIdentity(parsed.context, parsed.standardIdentity);
  const identityLabel = SIDC_EFFECTIVE_IDENTITY_LABELS[effectiveIdentity];
  const normalizedEntity = normalizeEntityName(resolvedEntityName);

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

/**
 * Unified, tree-shakeable ARIA description seam shared by `describeSidc` and `renderSymbol`
 * with zero static dependency on `sidc/entities.ts`.
 *
 * Resolution precedence:
 * 1. `options.entityNameResolver(symbolSet, entityCode)` (when returning a non-empty string)
 * 2. Composed `options.registry` / `options.sets` when either is provided (never falls back to
 *    `fallbackEntityLookup`, keeping scoped descriptions aligned with `renderSymbol`)
 * 3. Optional `fallbackEntityLookup` (supplied only by standalone `describeSidc`)
 */
export function describeParsedSidc(
  parsed: ParsedSidc,
  options?: DescribeSidcOptions,
  fallbackEntityLookup?: (symbolSet: SidcSymbolSet, entityCode: string) => string | undefined,
): string {
  const customEntityName = normalizeEntityName(
    options?.entityNameResolver?.(parsed.symbolSet, parsed.entityCode),
  );
  if (customEntityName !== undefined) {
    return formatSidcDescription(parsed, customEntityName);
  }

  if (options?.registry !== undefined || options?.sets !== undefined) {
    const registry = composeIconRegistry(options.registry, options.sets);
    const registryEntityName = normalizeEntityName(
      registry?.getEntityName(parsed.symbolSet, parsed.entityCode),
    );
    return formatSidcDescription(parsed, registryEntityName);
  }

  const fallbackEntityName = normalizeEntityName(
    fallbackEntityLookup?.(parsed.symbolSet, parsed.entityCode),
  );
  return formatSidcDescription(parsed, fallbackEntityName);
}
