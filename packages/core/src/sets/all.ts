import type { SymbolSetDefinition } from '../registry/types.js';
import { activitiesSymbolSet } from './activities.js';
import { airSymbolSet } from './air.js';
import { airMissileSymbolSet } from './air-missile.js';
import { controlMeasuresSymbolSet } from './control-measures.js';
import { coreSymbolSets } from './core.js';
import { cyberspaceSymbolSet } from './cyberspace.js';
import { landEquipmentSymbolSet } from './land-equipment.js';
import { landInstallationsSymbolSet } from './land-installations.js';
import { landUnitSymbolSet } from './land-unit.js';
import { seaSubsurfaceSymbolSet } from './sea-subsurface.js';
import { seaSurfaceSymbolSet } from './sea-surface.js';
import { spaceSymbolSet } from './space.js';

/**
 * Convenience barrel exporting all 11 MIL-STD-2525D/E & APP-6D/E Symbol Sets as an immutable
 * tuple combining the 7 v0.1 `coreSymbolSets` plus Space (`05`), Point Control Measures (`25`),
 * Activities (`40`), and Cyberspace (`60`).
 *
 * For strict bundle-size optimization, import `@mil-std-icons/core/sets/core` (7 v0.1 sets)
 * or individual sets from `@mil-std-icons/core/sets/<id>` so bundlers tree-shake unused sets.
 */
export const allSymbolSets: readonly [
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
  SymbolSetDefinition,
] = [
  ...coreSymbolSets,
  spaceSymbolSet,
  controlMeasuresSymbolSet,
  activitiesSymbolSet,
  cyberspaceSymbolSet,
] as const;

export {
  activitiesSymbolSet,
  airMissileSymbolSet,
  airSymbolSet,
  controlMeasuresSymbolSet,
  cyberspaceSymbolSet,
  landEquipmentSymbolSet,
  landInstallationsSymbolSet,
  landUnitSymbolSet,
  seaSubsurfaceSymbolSet,
  seaSurfaceSymbolSet,
  spaceSymbolSet,
};
