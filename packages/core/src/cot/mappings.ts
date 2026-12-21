import {
  CORE_SYMBOL_SETS,
  SIDC_CONTEXTS,
  SIDC_STANDARD_IDENTITIES,
  SIDC_SYMBOL_SETS,
  type SidcContext,
  type SidcStandardIdentity,
  type SidcSymbolSet,
} from '../sidc/index.js';
import type { CotAffiliation, CotAtomSidcMapping } from './types.js';

/** Mapping from a CoT Atom affiliation character to MIL-STD-2525D/E Context + Standard Identity. */
export interface CotAffiliationMapping {
  readonly context: SidcContext;
  readonly standardIdentity: SidcStandardIdentity;
}

/**
 * Bidirectional affiliation table between CoT Atom affiliation characters and 20-digit SIDC
 * Context + Standard Identity digits.
 */
export const COT_TO_SIDC_AFFILIATION: Readonly<Record<CotAffiliation, CotAffiliationMapping>> = {
  p: { context: SIDC_CONTEXTS.REALITY, standardIdentity: SIDC_STANDARD_IDENTITIES.PENDING },
  u: { context: SIDC_CONTEXTS.REALITY, standardIdentity: SIDC_STANDARD_IDENTITIES.UNKNOWN },
  a: { context: SIDC_CONTEXTS.REALITY, standardIdentity: SIDC_STANDARD_IDENTITIES.ASSUMED_FRIEND },
  f: { context: SIDC_CONTEXTS.REALITY, standardIdentity: SIDC_STANDARD_IDENTITIES.FRIEND },
  n: { context: SIDC_CONTEXTS.REALITY, standardIdentity: SIDC_STANDARD_IDENTITIES.NEUTRAL },
  s: { context: SIDC_CONTEXTS.REALITY, standardIdentity: SIDC_STANDARD_IDENTITIES.SUSPECT },
  h: { context: SIDC_CONTEXTS.REALITY, standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE },
  j: { context: SIDC_CONTEXTS.EXERCISE, standardIdentity: SIDC_STANDARD_IDENTITIES.SUSPECT },
  k: { context: SIDC_CONTEXTS.EXERCISE, standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE },
  d: { context: SIDC_CONTEXTS.EXERCISE, standardIdentity: SIDC_STANDARD_IDENTITIES.PENDING },
  g: { context: SIDC_CONTEXTS.EXERCISE, standardIdentity: SIDC_STANDARD_IDENTITIES.UNKNOWN },
  o: { context: SIDC_CONTEXTS.REALITY, standardIdentity: SIDC_STANDARD_IDENTITIES.UNKNOWN },
  x: { context: SIDC_CONTEXTS.REALITY, standardIdentity: SIDC_STANDARD_IDENTITIES.UNKNOWN },
};

/**
 * Curated CoT Atom (`a-<aff>-<path>`) ↔ 20-digit MIL-STD-2525D/E SIDC mapping table
 * spanning all 11 MIL-STD-2525D/E Symbol Sets: the 7 v0.1 Core Tactical Pack sets plus
 * Space (`05`), Point Control Measures (`25`), Activities (`40`), and Cyberspace (`60`).
 */
export const COT_ATOM_SIDC_MAPPINGS: readonly CotAtomSidcMapping[] = [
  // ─── 01: Air (a-*-A-*) ────────────────────────────────────────────────────────
  { path: 'A', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '000000' },
  { path: 'A-M', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110000' },
  { path: 'A-M-F', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110100' },
  { path: 'A-M-F-M', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110101' },
  { path: 'A-M-F-A', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110102' },
  { path: 'A-M-F-B', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110103' },
  { path: 'A-M-F-F', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110104' },
  { path: 'A-M-F-F-B', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110105' },
  { path: 'A-M-F-C', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110107' },
  { path: 'A-M-F-J', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110108' },
  { path: 'A-M-F-K', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110109' },
  { path: 'A-M-F-P', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110110' },
  { path: 'A-M-F-R', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110111' },
  { path: 'A-M-F-U', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110113' },
  { path: 'A-M-H', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110200' },
  { path: 'A-M-H-A', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110200', modifier1: '01' },
  { path: 'A-M-H-C', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110200', modifier1: '03' },
  { path: 'A-M-H-U', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110200', modifier1: '07' },
  { path: 'A-M-H-M', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110200', modifier1: '12' },
  { path: 'A-M-H-R', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110200', modifier1: '14' },
  { path: 'A-M-F-Q', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110300' },
  { path: 'A-M-F-Q-V', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110400' },
  { path: 'A-M-H-Q', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110400', canonical: false },
  { path: 'A-M-L', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110500' },
  { path: 'A-M-L-A', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '110600' },
  { path: 'A-C', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '120000' },
  { path: 'A-C-F', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '120100' },
  { path: 'A-C-H', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '120200' },
  { path: 'A-W', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '130000' },
  { path: 'A-W-D', symbolSet: CORE_SYMBOL_SETS.AIR, entityCode: '130200' },

  // ─── 02: Air Missile (a-*-A-W-M*) ─────────────────────────────────────────────
  { path: 'A-W-M', symbolSet: CORE_SYMBOL_SETS.AIR_MISSILE, entityCode: '110000' },
  { path: 'A-W-M-A', symbolSet: CORE_SYMBOL_SETS.AIR_MISSILE, entityCode: '110100' },
  { path: 'A-W-M-A-S', symbolSet: CORE_SYMBOL_SETS.AIR_MISSILE, entityCode: '110200' },
  { path: 'A-W-M-S', symbolSet: CORE_SYMBOL_SETS.AIR_MISSILE, entityCode: '110300' },
  { path: 'A-W-M-S-S', symbolSet: CORE_SYMBOL_SETS.AIR_MISSILE, entityCode: '110400' },
  { path: 'A-W-M-A-B', symbolSet: CORE_SYMBOL_SETS.AIR_MISSILE, entityCode: '110500' },
  { path: 'A-W-M-B', symbolSet: CORE_SYMBOL_SETS.AIR_MISSILE, entityCode: '110600' },
  { path: 'A-W-M-C', symbolSet: CORE_SYMBOL_SETS.AIR_MISSILE, entityCode: '110700' },
  { path: 'A-W-M-I', symbolSet: CORE_SYMBOL_SETS.AIR_MISSILE, entityCode: '110800' },
  { path: 'A-W-M-S-M', symbolSet: CORE_SYMBOL_SETS.AIR_MISSILE, entityCode: '110900' },

  // ─── 05: Space (a-*-P-*) ──────────────────────────────────────────────────────
  { path: 'P', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '000000' },
  { path: 'P-M', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '110000' },
  { path: 'P-V', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '110100' },
  { path: 'P-S', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '110200' },
  { path: 'P-M-S', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '110200', canonical: false },
  { path: 'P-T', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '110300' },
  { path: 'P-L', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '110400' },
  { path: 'P-M-C', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '110500' },
  { path: 'P-M-R', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '110600' },
  { path: 'P-M-N', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '110700' },
  { path: 'P-M-W', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '110800' },
  { path: 'P-M-E', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '110900' },
  { path: 'P-M-A', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '111000' },
  { path: 'P-R', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '111100' },
  { path: 'P-O', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '111200' },
  { path: 'P-P', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '111300' },
  { path: 'P-C', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '120000' },
  { path: 'P-C-S', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '120200' },
  { path: 'P-D', symbolSet: SIDC_SYMBOL_SETS.SPACE, entityCode: '130000' },

  // ─── 10: Land Unit (a-*-G-U-* & a-*-F-*) ──────────────────────────────────────
  { path: 'G', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '000000' },
  { path: 'G-U', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '000000', canonical: false },
  { path: 'G-U-C', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '120900' },
  { path: 'G-U-C-I', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '121100' },
  {
    path: 'G-U-C-I-d',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '121100',
    canonical: false,
  },
  { path: 'G-U-C-I-N', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '121101' },
  { path: 'G-U-C-I-Z', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '121102' },
  { path: 'G-U-C-I-M', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '121104' },
  {
    path: 'G-U-C-I-A',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '121100',
    modifier2: '01',
  },
  {
    path: 'G-U-C-I-L',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '121100',
    modifier2: '21',
  },
  {
    path: 'G-U-C-I-O',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '121100',
    modifier2: '27',
  },
  { path: 'G-U-C-I-S', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '120100' },
  {
    path: 'G-U-C-I-s',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '121800',
    canonical: false,
  },
  { path: 'G-U-C-I-K', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '121500' },
  { path: 'G-U-C-C', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '121000' },
  { path: 'G-U-C-A', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '120500' },
  {
    path: 'G-U-C-A-T',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '120500',
    canonical: false,
  },
  {
    path: 'G-U-C-A-W',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '120500',
    modifier2: '51',
  },
  { path: 'G-U-C-A-A', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '120400' },
  { path: 'G-U-C-R', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '121300' },
  {
    path: 'G-U-C-R-V',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '121300',
    canonical: false,
  },
  {
    path: 'G-U-C-R-O',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '121300',
    canonical: false,
  },
  { path: 'G-U-C-F', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '130300' },
  {
    path: 'G-U-C-F-H',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '130300',
    canonical: false,
  },
  { path: 'G-U-C-F-H-S', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '130301' },
  { path: 'G-U-C-F-M', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '130800' },
  {
    path: 'G-U-C-F-R',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '130300',
    modifier1: '35',
  },
  { path: 'G-U-C-M', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '130700' },
  {
    path: 'G-U-C-F-S',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '130700',
    canonical: false,
  },
  { path: 'G-U-C-D', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '130100' },
  { path: 'G-U-C-D-M', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '130102' },
  { path: 'G-U-C-E', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '140700' },
  { path: 'G-U-C-E-C-Z', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '140701' },
  {
    path: 'G-U-C-E-C-A',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '140701',
    canonical: false,
  },
  { path: 'G-U-C-V', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '120600' },
  {
    path: 'G-U-C-V-R',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '120600',
    canonical: false,
  },
  { path: 'G-U-C-V-F', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '120800' },
  { path: 'G-U-C-V-U', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '121900' },
  { path: 'G-U-C-S', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '141700' },
  { path: 'G-U-U', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '140200' },
  { path: 'G-U-U-I', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '110000' },
  { path: 'G-U-U-C', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '110200' },
  { path: 'G-U-U-P', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '110600' },
  { path: 'G-U-U-S', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '111000' },
  { path: 'G-U-U-A', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '140100' },
  { path: 'G-U-U-E', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '140800' },
  { path: 'G-U-U-L', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '141200' },
  { path: 'G-U-U-M', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '150900' },
  { path: 'G-U-U-M-E', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '150500' },
  { path: 'G-U-S', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '160000' },
  { path: 'G-U-S-X', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '161100' },
  { path: 'G-U-S-M', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '161300' },
  { path: 'G-U-S-M-T', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '161301' },
  { path: 'G-U-S-S', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '163400' },
  { path: 'G-U-S-T', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '163600' },
  { path: 'G-U-H', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '180000' },
  // Special Operations Forces (CoT Battle Dimension 'F')
  { path: 'F', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '121800' },
  { path: 'F-G', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '121800', canonical: false },
  { path: 'F-G-S', symbolSet: CORE_SYMBOL_SETS.LAND_UNIT, entityCode: '121700' },
  {
    path: 'F-G-S-F',
    symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
    entityCode: '121700',
    canonical: false,
  },

  // ─── 15: Land Equipment (a-*-G-E-*) ───────────────────────────────────────────
  { path: 'G-E', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '000000' },
  { path: 'G-E-W', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '110000' },
  { path: 'G-E-W-R', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '110100' },
  { path: 'G-E-W-M-G', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '110200' },
  { path: 'G-E-W-G', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '110300' },
  { path: 'G-E-W-A', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '110500' },
  { path: 'G-E-W-D', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '110600' },
  { path: 'G-E-W-H', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '110900' },
  { path: 'G-E-W-M-A', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '111100' },
  { path: 'G-E-W-M-T', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '111200' },
  { path: 'G-E-W-M', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '111400' },
  { path: 'G-E-W-X', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '111600' },
  { path: 'G-E-V', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '120000' },
  { path: 'G-E-V-A', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '120101' },
  {
    path: 'G-E-V-A-I',
    symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT,
    entityCode: '120101',
    canonical: false,
  },
  { path: 'G-E-V-A-A', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '120103' },
  { path: 'G-E-V-A-T', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '120200' },
  { path: 'G-E-V-E-B', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '130100' },
  { path: 'G-E-V-E-M', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '130900' },
  { path: 'G-E-V-U', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '140100' },
  { path: 'G-E-V-U-T', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '140800' },
  { path: 'G-E-S', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '220100' },
  { path: 'G-E-S-R', symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT, entityCode: '220300' },

  // ─── 20: Land Installations (a-*-G-I-*) ───────────────────────────────────────
  { path: 'G-I', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '000000' },
  { path: 'G-I-M-A', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '110300' },
  { path: 'G-I-X-C', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '110600' },
  { path: 'G-I-N', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '111500' },
  { path: 'G-I-R', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '111600' },
  { path: 'G-I-U', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '111800' },
  { path: 'G-I-K', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '111900' },
  { path: 'G-I-L', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '112000' },
  { path: 'G-I-P', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '120502' },
  {
    path: 'G-I-E',
    symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS,
    entityCode: '120502',
    canonical: false,
  },
  { path: 'G-I-P-O', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '120504' },
  { path: 'G-I-G', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '120600' },
  { path: 'G-I-H', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '120702' },
  { path: 'G-I-M', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '120802' },
  { path: 'G-I-C', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '121203' },
  { path: 'G-I-A', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '121301' },
  { path: 'G-I-B', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '121304' },
  { path: 'G-I-T-H', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '121305' },
  { path: 'G-I-S', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '121309' },
  { path: 'G-I-W', symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS, entityCode: '121400' },

  // ─── 25: Point Control Measures (a-*-G-G-*) ───────────────────────────────────
  { path: 'G-G', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '000000' },
  // Maneuver & Navigation
  { path: 'G-G-G-P-P-K', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '130300' },
  { path: 'G-G-G-P-P-C', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '130400' },
  { path: 'G-G-G-P-P-O', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '130500' },
  { path: 'G-G-G-P-P-D', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '130600' },
  { path: 'G-G-G-P-P-L', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '131000' },
  { path: 'G-G-G-P-P-P', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '131100' },
  { path: 'G-G-G-P-P-R', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '131300' },
  { path: 'G-G-G-P-P-E', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '131400' },
  { path: 'G-G-G-P-P-S', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '131500' },
  { path: 'G-G-G-P-P-W', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '131700' },
  { path: 'G-G-G-P-D', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '160300' },
  // Reconnaissance & Tactical
  { path: 'G-G-G-P-O', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '160100' },
  { path: 'G-G-G-P-O-C', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '160200' },
  { path: 'G-G-G-P-O-S', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '160203' },
  { path: 'G-G-T-A', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '280100' },
  {
    path: 'G-T-A',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '280100',
    canonical: false,
  },
  { path: 'G-G-M-B-C', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '270900' },
  {
    path: 'G-M-B-C',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '270900',
    canonical: false,
  },
  // Aviation & Airspace
  { path: 'G-G-G-P-W-A', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '180100' },
  { path: 'G-G-G-P-W-D', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '180400' },
  { path: 'G-G-G-P-D-Z', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '200100' },
  { path: 'G-G-G-P-L-Z', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '200300' },
  { path: 'G-G-G-P-P-Z', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '200400' },
  { path: 'G-G-S-P-F', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '321600' },
  {
    path: 'G-S-P-F',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '321600',
    canonical: false,
  },
  // Fires & Targets
  { path: 'G-G-F-P-T-S', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '240600' },
  {
    path: 'G-F-P-T-S',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '240600',
    canonical: false,
  },
  { path: 'G-G-F-P-T-N', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '240601' },
  {
    path: 'G-F-P-T-N',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '240601',
    canonical: false,
  },
  { path: 'G-G-F-P-T-R', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '240602' },
  {
    path: 'G-F-P-T-R',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '240602',
    canonical: false,
  },
  {
    path: 'G-G-G-P-F',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '240602',
    canonical: false,
  },
  { path: 'G-G-F-P-T-A', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '240603' },
  {
    path: 'G-F-P-T-A',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '240603',
    canonical: false,
  },
  // Protection & Obstacles
  { path: 'G-G-M-O-B', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '270100' },
  {
    path: 'G-M-O-B',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '270100',
    canonical: false,
  },
  { path: 'G-G-M-O-M', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '270500' },
  {
    path: 'G-M-O-M',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '270500',
    canonical: false,
  },
  { path: 'G-G-M-O-G-B', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '270600' },
  {
    path: 'G-M-O-G-B',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '270600',
    canonical: false,
  },
  { path: 'G-G-M-N-E', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '271700' },
  {
    path: 'G-M-N-E',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '271700',
    canonical: false,
  },
  // Sustainment & Medical
  { path: 'G-G-S-P-X', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '320100' },
  {
    path: 'G-S-P-X',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '320100',
    canonical: false,
  },
  { path: 'G-G-S-P-Y', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '320300' },
  {
    path: 'G-S-P-Y',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '320300',
    canonical: false,
  },
  { path: 'G-G-S-P-D', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '320500' },
  {
    path: 'G-S-P-D',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '320500',
    canonical: false,
  },
  { path: 'G-G-S-P-S', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '321400' },
  {
    path: 'G-S-P-S',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '321400',
    canonical: false,
  },
  { path: 'G-G-S-P-S-E', symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, entityCode: '321500' },
  {
    path: 'G-S-P-S-E',
    symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
    entityCode: '321500',
    canonical: false,
  },

  // ─── 30: Sea Surface (a-*-S-*) ────────────────────────────────────────────────
  { path: 'S', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '000000' },
  { path: 'S-O', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '110000' },
  { path: 'S-C-L-C-V', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120100' },
  { path: 'S-C', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120200' },
  {
    path: 'S-C-L',
    symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE,
    entityCode: '120200',
    canonical: false,
  },
  { path: 'S-C-L-C-G', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120202' },
  {
    path: 'S-C-L-B-B',
    symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE,
    entityCode: '120202',
    canonical: false,
  },
  { path: 'S-C-L-D-D', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120203' },
  { path: 'S-C-L-F-F', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120204' },
  { path: 'S-C-L-F-S', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120205' },
  { path: 'S-C-L-L-C', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120206' },
  { path: 'S-A', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120300' },
  { path: 'S-A-L', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120308' },
  { path: 'S-M', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120400' },
  { path: 'S-P', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120500' },
  { path: 'S-U', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '120700' },
  { path: 'S-N', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '130100' },
  { path: 'S-N-M', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '130107' },
  { path: 'S-N-R', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '130110' },
  { path: 'S-X-M', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '140101' },
  {
    path: 'S-X',
    symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE,
    entityCode: '140101',
    canonical: false,
  },
  { path: 'S-X-M-O', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '140109' },
  { path: 'S-X-F', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '140200' },
  { path: 'S-X-L', symbolSet: CORE_SYMBOL_SETS.SEA_SURFACE, entityCode: '140300' },

  // ─── 35: Sea Subsurface (a-*-U-*) ─────────────────────────────────────────────
  { path: 'U', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '000000' },
  { path: 'U-S', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '110100' },
  {
    path: 'U-S-N',
    symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE,
    entityCode: '110100',
    modifier2: '01',
  },
  {
    path: 'U-S-C',
    symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE,
    entityCode: '110100',
    modifier2: '02',
  },
  { path: 'U-S-S', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '110101' },
  { path: 'U-S-K', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '110102' },
  { path: 'U-S-B', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '110103' },
  { path: 'U-S-O', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '110200' },
  { path: 'U-N', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '110300' },
  { path: 'U-U', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '110400' },
  { path: 'U-N-D', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '110500' },
  { path: 'U-W-T', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '130100' },
  {
    path: 'U-W',
    symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE,
    entityCode: '130100',
    canonical: false,
  },
  { path: 'U-W-M', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '130200' },
  { path: 'U-W-D', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '130300' },
  { path: 'U-N-W', symbolSet: CORE_SYMBOL_SETS.SEA_SUBSURFACE, entityCode: '200200' },

  // ─── 40: Activities / Stability Operations (a-*-O-*) ──────────────────────────
  { path: 'O', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '000000' },
  { path: 'O-V', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '110000' },
  { path: 'O-O-R', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '110101' },
  { path: 'O-V-A', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '110102' },
  { path: 'O-V-M', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '110103' },
  { path: 'O-V-M-A', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '110103', canonical: false },
  { path: 'O-V-B', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '110200' },
  { path: 'O-V-B-I', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '110200', canonical: false },
  { path: 'O-V-S', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '110500' },
  { path: 'O-V-P', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '110600' },
  { path: 'O-O-K', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '110800' },
  { path: 'O-O-H', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '110900' },
  { path: 'O-O-L', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '111000' },
  { path: 'O-O-P', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '111100' },
  { path: 'O-O-S', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '111200' },
  { path: 'O-O-N', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '111300' },
  { path: 'O-O-B', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '111400' },
  { path: 'O-O', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '120000' },
  { path: 'O-O-D-R', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '120100' },
  { path: 'O-O-D', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '120200' },
  { path: 'O-O-F', symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, entityCode: '120300' },

  // ─── 60: Cyberspace (a-*-C-* & a-*-G-U-C-Y-*) ─────────────────────────────────
  { path: 'C', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '000000' },
  { path: 'C-O', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '110000' },
  {
    path: 'G-U-C-Y',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '110000',
    canonical: false,
  },
  { path: 'C-O-D', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '110100' },
  {
    path: 'G-U-C-Y-D',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '110100',
    canonical: false,
  },
  { path: 'C-O-O', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '110200' },
  {
    path: 'G-U-C-Y-O',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '110200',
    canonical: false,
  },
  { path: 'C-O-C', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '110300' },
  {
    path: 'G-U-C-Y-C',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '110300',
    canonical: false,
  },
  { path: 'C-T-A', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '120100' },
  {
    path: 'C-T',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '120100',
    canonical: false,
  },
  {
    path: 'G-U-C-Y-T',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '120100',
    canonical: false,
  },
  { path: 'C-T-M', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '120200' },
  {
    path: 'G-U-C-Y-M',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '120200',
    canonical: false,
  },
  { path: 'C-T-B', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '120300' },
  {
    path: 'G-U-C-Y-B',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '120300',
    canonical: false,
  },
  { path: 'C-T-P', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '120400' },
  {
    path: 'G-U-C-Y-P',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '120400',
    canonical: false,
  },
  { path: 'C-T-D', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '120500' },
  {
    path: 'G-U-C-Y-A',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '120500',
    canonical: false,
  },
  { path: 'C-T-X', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '120600' },
  {
    path: 'G-U-C-Y-X',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '120600',
    canonical: false,
  },
  { path: 'C-I-S', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '130100' },
  {
    path: 'G-U-C-Y-S',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '130100',
    canonical: false,
  },
  { path: 'C-I-F', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '130200' },
  {
    path: 'G-U-C-Y-F',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '130200',
    canonical: false,
  },
  { path: 'C-I-I', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '130300' },
  {
    path: 'G-U-C-Y-I',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '130300',
    canonical: false,
  },
  { path: 'C-I-W', symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE, entityCode: '130400' },
  {
    path: 'G-U-C-Y-W',
    symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
    entityCode: '130400',
    canonical: false,
  },

  // ─── Unspecified dimensions (graceful framed fallback) ────────────────────────
  { path: 'X', symbolSet: SIDC_SYMBOL_SETS.UNSPECIFIED, entityCode: '000000' },
  { path: 'Z', symbolSet: SIDC_SYMBOL_SETS.UNSPECIFIED, entityCode: '000000', canonical: false },
];

/** Default CoT dimension+function root used by `sidcToCot` when an entity is unmapped. */
export const SYMBOL_SET_DEFAULT_COT_PATH: Readonly<Partial<Record<SidcSymbolSet, string>>> = {
  '00': 'X',
  '01': 'A',
  '02': 'A-W-M',
  '05': 'P',
  '06': 'P',
  '10': 'G-U',
  '11': 'G-U',
  '15': 'G-E',
  '20': 'G-I',
  '25': 'G-G',
  '27': 'G-U',
  '30': 'S',
  '35': 'U',
  '36': 'U',
  '40': 'O',
  '60': 'C',
};

const EXACT_PATH_INDEX = new Map<string, CotAtomSidcMapping>();
const UPPER_PATH_INDEX = new Map<string, CotAtomSidcMapping>();
const REVERSE_MOD_INDEX = new Map<string, string>();
const REVERSE_ENTITY_INDEX = new Map<string, string>();

for (const entry of COT_ATOM_SIDC_MAPPINGS) {
  EXACT_PATH_INDEX.set(entry.path, entry);
  const upperPath = entry.path.toUpperCase();
  if (!UPPER_PATH_INDEX.has(upperPath)) {
    UPPER_PATH_INDEX.set(upperPath, entry);
  }

  if (entry.canonical !== false) {
    const mod1 = entry.modifier1 ?? '00';
    const mod2 = entry.modifier2 ?? '00';
    if (mod1 !== '00' || mod2 !== '00') {
      const modKey = `${entry.symbolSet}:${entry.entityCode}:${mod1}:${mod2}`;
      if (!REVERSE_MOD_INDEX.has(modKey)) {
        REVERSE_MOD_INDEX.set(modKey, entry.path);
      }
    } else {
      const entityKey = `${entry.symbolSet}:${entry.entityCode}`;
      if (!REVERSE_ENTITY_INDEX.has(entityKey)) {
        REVERSE_ENTITY_INDEX.set(entityKey, entry.path);
      }
    }
  }
}

/** Looks up a CoT Atom dimension+function path (exact casing first, then uppercase). */
export function lookupCotAtomMapping(path: string): CotAtomSidcMapping | undefined {
  return EXACT_PATH_INDEX.get(path) ?? UPPER_PATH_INDEX.get(path.toUpperCase());
}

/** Looks up a canonical CoT Atom dimension+function path for a given SIDC entity and modifiers. */
export function lookupReverseCotPath(
  symbolSet: SidcSymbolSet,
  entityCode: string,
  modifier1: string,
  modifier2: string,
): { readonly path: string; readonly exact: boolean } {
  if (modifier1 !== '00' || modifier2 !== '00') {
    const modMatch = REVERSE_MOD_INDEX.get(`${symbolSet}:${entityCode}:${modifier1}:${modifier2}`);
    if (modMatch !== undefined) {
      return { path: modMatch, exact: true };
    }
  }

  const entityMatch = REVERSE_ENTITY_INDEX.get(`${symbolSet}:${entityCode}`);
  if (entityMatch !== undefined) {
    return { path: entityMatch, exact: true };
  }

  const rootPath = SYMBOL_SET_DEFAULT_COT_PATH[symbolSet] ?? 'X';
  return {
    path: rootPath,
    exact: entityCode === '000000' && symbolSet in SYMBOL_SET_DEFAULT_COT_PATH,
  };
}
