import type { ParsedSidc, SidcValidationError, SidcVersion } from '../sidc/types.js';

/** Recognized MIL-STD-2525C Coding Scheme characters (index 0). */
export type Sidc15CodingScheme = 'S' | 'G' | 'W' | 'I' | 'O' | 'E';

/** Field identifiers referenced in 15-character MIL-STD-2525C errors and lossy-field diagnostics. */
export type Sidc15FieldName =
  | 'sidc15'
  | 'codingScheme'
  | 'affiliation'
  | 'battleDimension'
  | 'status'
  | 'functionId'
  | 'symbolModifier'
  | 'countryCode'
  | 'orderOfBattle';

/** Machine-readable fatal error codes emitted by `sidc15To20`. */
export type Sidc15ErrorCode =
  | 'INVALID_TYPE'
  | 'INVALID_LENGTH'
  | 'INVALID_CHARACTER'
  | 'INVALID_CODING_SCHEME'
  | 'INVALID_AFFILIATION'
  | 'INVALID_BATTLE_DIMENSION'
  | 'INVALID_OPTIONS';

/** Structured fatal error describing why a 15-character MIL-STD-2525C code could not be converted. */
export interface Sidc15ConversionError {
  readonly field: Sidc15FieldName;
  readonly start: number;
  readonly end: number;
  readonly code: Sidc15ErrorCode;
  readonly message: string;
}

/** Machine-readable non-fatal diagnostic codes for lossy or approximate 2525C → 2525D/E conversions. */
export type Sidc15DiagnosticCode =
  | 'DROPPED_COUNTRY_CODE'
  | 'DROPPED_ORDER_OF_BATTLE'
  | 'APPROXIMATE_ENTITY_MAPPING'
  | 'FALLBACK_ENTITY_CODE'
  | 'APPROXIMATE_CODING_SCHEME'
  | 'APPROXIMATE_AFFILIATION_MAPPING'
  | 'APPROXIMATE_STATUS_MAPPING'
  | 'APPROXIMATE_MODIFIER_MAPPING';

/** Structured non-fatal diagnostic emitted when a 2525C field has no exact 1:1 2525D/E counterpart. */
export interface Sidc15Diagnostic {
  readonly field: Sidc15FieldName;
  readonly code: Sidc15DiagnosticCode;
  readonly legacyValue: string;
  readonly mappedValue: string;
  readonly message: string;
}

/** Optional configuration accepted by `sidc15To20`. */
export interface Sidc15To20Options {
  /**
   * Target 20-digit MIL-STD-2525D/E & APP-6D/E version code (`'10'`, `'11'`, or `'13'`).
   * Defaults to `'10'` (MIL-STD-2525D / APP-6D).
   */
  readonly version?: SidcVersion;
}

/** Discriminated result returned by `sidc15To20`. Never throws on untrusted input. */
export type Sidc15To20Result =
  | {
      readonly ok: true;
      /** Converted, validated 20-digit MIL-STD-2525D/E & APP-6D/E SIDC string. */
      readonly sidc: string;
      /** Fully parsed representation of the converted 20-digit SIDC. */
      readonly parsed: ParsedSidc;
      /** `true` when zero lossy-field diagnostics were emitted; `false` otherwise. */
      readonly exact: boolean;
      /** Structured non-fatal diagnostics describing dropped or approximated legacy fields. */
      readonly diagnostics: readonly Sidc15Diagnostic[];
    }
  | {
      readonly ok: false;
      /** Structured errors explaining why the input could not be converted. */
      readonly errors: readonly Sidc15ConversionError[];
    };

/** Source format detected by `normalizeSidc`. */
export type NormalizeSidcSourceFormat = '20-digit' | '15-char';

/** Optional configuration accepted by `normalizeSidc`. */
export type NormalizeSidcOptions = Sidc15To20Options;

/** Structured error type returned when `normalizeSidc` rejects malformed input. */
export type NormalizeSidcError = SidcValidationError | Sidc15ConversionError;

/** Discriminated result returned by `normalizeSidc`. Never throws on untrusted input. */
export type NormalizeSidcResult =
  | {
      readonly ok: true;
      /** Detected input format (`'20-digit'` pass-through or `'15-char'` converted). */
      readonly sourceFormat: NormalizeSidcSourceFormat;
      /** Normalized, validated 20-digit MIL-STD-2525D/E & APP-6D/E SIDC string. */
      readonly sidc: string;
      /** Fully parsed representation of the normalized 20-digit SIDC. */
      readonly parsed: ParsedSidc;
      /** `true` for 20-digit pass-through and lossless 15-char conversions; `false` when diagnostics exist. */
      readonly exact: boolean;
      /** Empty for 20-digit pass-through and exact 15-char conversions; populated for lossy 15-char fields. */
      readonly diagnostics: readonly Sidc15Diagnostic[];
    }
  | {
      readonly ok: false;
      readonly errors: readonly NormalizeSidcError[];
    };
