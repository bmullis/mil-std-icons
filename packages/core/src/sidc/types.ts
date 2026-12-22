import type { IconRegistry, SymbolSetDefinition } from '../registry/types.js';
import type {
  CORE_SYMBOL_SETS,
  SIDC_AMPLIFIERS,
  SIDC_CONTEXTS,
  SIDC_HQ_TASK_FORCE_DUMMY,
  SIDC_STANDARD_IDENTITIES,
  SIDC_STATUSES,
  SIDC_SYMBOL_SETS,
  SIDC_VERSIONS,
} from './constants.js';

/** Supported 20-digit MIL-STD-2525D/E & APP-6D/E SIDC version codes (digits 0–1). */
export type SidcVersion = (typeof SIDC_VERSIONS)[keyof typeof SIDC_VERSIONS];

/** Operational Context of a Tactical Symbol (digit 2). */
export type SidcContext = (typeof SIDC_CONTEXTS)[keyof typeof SIDC_CONTEXTS];

/** Standard Identity affiliation code (digit 3). */
export type SidcStandardIdentity =
  (typeof SIDC_STANDARD_IDENTITIES)[keyof typeof SIDC_STANDARD_IDENTITIES];

/**
 * Semantic identity resolved from Context + Standard Identity.
 * In Exercise context (`1`), Suspect (`5`) resolves to `'joker'` and Hostile (`6`) resolves to `'faker'`.
 */
export type SidcEffectiveIdentity =
  | 'pending'
  | 'unknown'
  | 'assumed-friend'
  | 'friend'
  | 'neutral'
  | 'suspect'
  | 'hostile'
  | 'joker'
  | 'faker';

/** The 7 v0.1 Core Tactical Pack Symbol Sets (digits 4–5). */
export type CoreSymbolSet = (typeof CORE_SYMBOL_SETS)[keyof typeof CORE_SYMBOL_SETS];

/** All recognized MIL-STD-2525D/E & APP-6D/E two-digit Symbol Sets (digits 4–5). */
export type SidcSymbolSet = (typeof SIDC_SYMBOL_SETS)[keyof typeof SIDC_SYMBOL_SETS];

/** Operational Status code (digit 6). */
export type SidcStatus = (typeof SIDC_STATUSES)[keyof typeof SIDC_STATUSES];

/** HQ / Task Force / Feint-Dummy bitmask code (digit 7, `'0'`–`'7'`). */
export type SidcHqTaskForceDummy =
  (typeof SIDC_HQ_TASK_FORCE_DUMMY)[keyof typeof SIDC_HQ_TASK_FORCE_DUMMY];

/** Named MIL-STD-2525D/E & APP-6D/E Amplifier codes (digits 8–9). */
export type SidcKnownAmplifier = (typeof SIDC_AMPLIFIERS)[keyof typeof SIDC_AMPLIFIERS];

/**
 * Two-digit Amplifier code (`'00'`–`'99'`).
 * Preserves IDE autocompletion for named codes while allowing any valid 2-digit spec code.
 */
export type SidcAmplifier = SidcKnownAmplifier | (string & {});

/** High-level classification for a two-digit Amplifier code (digits 8–9). */
export type SidcAmplifierCategory =
  'none' | 'echelon' | 'mobility' | 'towed-array' | 'leadership' | 'other';

/** Decomposed boolean flags for the HQ / Task Force / Feint-Dummy digit (digit 7). */
export interface HqTaskForceDummyFlags {
  readonly isHeadquarters: boolean;
  readonly isTaskForce: boolean;
  readonly isFeintDummy: boolean;
}

/** Field identifiers referenced in structured SIDC validation diagnostics. */
export type SidcFieldName =
  | 'sidc'
  | 'version'
  | 'context'
  | 'standardIdentity'
  | 'symbolSet'
  | 'status'
  | 'hqTaskForceDummy'
  | 'amplifier'
  | 'entityCode'
  | 'entity'
  | 'entityType'
  | 'entitySubtype'
  | 'modifier1'
  | 'modifier2';

/** Machine-readable validation error codes emitted by `validateSidc` and `parseSidc`. */
export type SidcValidationErrorCode =
  | 'INVALID_TYPE'
  | 'INVALID_LENGTH'
  | 'NON_DIGIT_CHARACTER'
  | 'INVALID_VERSION'
  | 'INVALID_CONTEXT'
  | 'INVALID_STANDARD_IDENTITY'
  | 'INVALID_SYMBOL_SET'
  | 'INVALID_STATUS'
  | 'INVALID_HQ_TASK_FORCE_DUMMY'
  | 'INVALID_AMPLIFIER'
  | 'INVALID_ENTITY_CODE'
  | 'INVALID_MODIFIER_1'
  | 'INVALID_MODIFIER_2';

/** Structured diagnostic describing a single validation error and its 0-based character span `[start, end)`. */
export interface SidcValidationError {
  readonly field: SidcFieldName;
  readonly start: number;
  readonly end: number;
  readonly code: SidcValidationErrorCode;
  readonly message: string;
}

/** Result returned by `validateSidc`. */
export interface SidcValidationResult {
  readonly valid: boolean;
  readonly errors: readonly SidcValidationError[];
}

/** Fully parsed, immutable representation of a valid 20-digit MIL-STD-2525D/E & APP-6D/E SIDC. */
export interface ParsedSidc {
  readonly raw: string;
  readonly version: SidcVersion;
  readonly context: SidcContext;
  readonly standardIdentity: SidcStandardIdentity;
  readonly effectiveIdentity: SidcEffectiveIdentity;
  readonly symbolSet: SidcSymbolSet;
  readonly isCoreSymbolSet: boolean;
  readonly status: SidcStatus;
  readonly hqTaskForceDummy: SidcHqTaskForceDummy;
  readonly isHeadquarters: boolean;
  readonly isTaskForce: boolean;
  readonly isFeintDummy: boolean;
  readonly amplifier: SidcAmplifier;
  readonly amplifierCategory: SidcAmplifierCategory;
  readonly entityCode: string;
  readonly entity: string;
  readonly entityType: string;
  readonly entitySubtype: string;
  readonly modifier1: string;
  readonly modifier2: string;
}

/** Discriminated result returned by `parseSidc`. */
export type ParseSidcResult =
  | { readonly ok: true; readonly value: ParsedSidc }
  | { readonly ok: false; readonly errors: readonly SidcValidationError[] };

/**
 * Input options accepted by `buildSidc`.
 * All fields are optional and default to a standard Reality Friendly Present Land Unit (`10031000000000000000`).
 */
export interface BuildSidcInput {
  readonly version?: SidcVersion;
  readonly context?: SidcContext;
  readonly standardIdentity?: SidcStandardIdentity;
  readonly symbolSet?: SidcSymbolSet;
  readonly status?: SidcStatus;
  readonly hqTaskForceDummy?: SidcHqTaskForceDummy;
  readonly isHeadquarters?: boolean;
  readonly isTaskForce?: boolean;
  readonly isFeintDummy?: boolean;
  readonly amplifier?: SidcAmplifier;
  readonly entityCode?: string;
  readonly entity?: string;
  readonly entityType?: string;
  readonly entitySubtype?: string;
  readonly modifier1?: string;
  readonly modifier2?: string;
}

/** Optional configuration for `describeSidc`. */
export interface DescribeSidcOptions {
  /**
   * Optional resolver that returns a canonical entity name for a given Symbol Set and 6-digit Entity Code.
   * When returning a non-empty string, takes precedence over `registry`, `sets`, and the built-in catalog.
   */
  readonly entityNameResolver?: (
    symbolSet: SidcSymbolSet,
    entityCode: string,
  ) => string | undefined;
  /**
   * Pre-built `IconRegistry` to resolve Entity Code names from (matching `renderSymbol`'s `registry` option).
   * When `registry` or `sets` is provided, entity names are resolved strictly from the provided
   * registry/sets without falling back to the built-in entity table.
   */
  readonly registry?: IconRegistry;
  /**
   * Tree-shakeable `SymbolSetDefinition` list to resolve Entity Code names from (matching `renderSymbol`'s `sets` option).
   * When `sets` or `registry` is provided, entity names are resolved strictly from the provided
   * sets/registry without falling back to the built-in entity table.
   */
  readonly sets?: readonly SymbolSetDefinition[];
}
