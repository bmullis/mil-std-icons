import type { SymbolSetDefinition } from '../registry/types.js';
import { airSymbolSet } from './air.js';
import { airMissileSymbolSet } from './air-missile.js';
import { landEquipmentSymbolSet } from './land-equipment.js';
import { landInstallationsSymbolSet } from './land-installations.js';
import { landUnitSymbolSet } from './land-unit.js';
import { seaSubsurfaceSymbolSet } from './sea-subsurface.js';
import { seaSurfaceSymbolSet } from './sea-surface.js';

/**
 * Convenience barrel exporting all 7 v0.1 Core Tactical Pack Symbol Sets as an immutable tuple.
 *
 * For strict bundle-size optimization, import individual sets from `@mil-std-icons/core/sets/<id>`
 * instead of this barrel so bundlers can tree-shake unused Symbol Sets completely.
 */
export const coreSymbolSets: readonly [
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
] = [
  airSymbolSet,
  airMissileSymbolSet,
  landUnitSymbolSet,
  landEquipmentSymbolSet,
  landInstallationsSymbolSet,
  seaSurfaceSymbolSet,
  seaSubsurfaceSymbolSet,
] as const;

export {
  airMissileSymbolSet,
  airSymbolSet,
  landEquipmentSymbolSet,
  landInstallationsSymbolSet,
  landUnitSymbolSet,
  seaSubsurfaceSymbolSet,
  seaSurfaceSymbolSet,
};
