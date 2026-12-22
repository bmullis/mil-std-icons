export { cotToSidc, sidcToCot } from './bridge.js';
export {
  COT_ATOM_SIDC_MAPPINGS,
  COT_TO_SIDC_AFFILIATION,
  type CotAffiliationMapping,
  SYMBOL_SET_DEFAULT_COT_PATH,
} from './mappings.js';
export {
  COT_TACTICAL_MARKERS,
  getCotTacticalMarker,
  listCotTacticalMarkers,
} from './markers.js';
export {
  COT_AFFILIATION_LABELS,
  COT_BATTLE_DIMENSION_LABELS,
  COT_ROOT_LABELS,
  isCotAffiliation,
  isCotBattleDimension,
  isCotRootCategory,
  parseCotType,
} from './parser.js';
export { renderCotSymbol } from './render.js';
export { createCotRenderer } from './renderer.js';
export {
  COT_AFFILIATIONS,
  COT_BATTLE_DIMENSIONS,
  COT_ROOT_CATEGORIES,
  type CotAffiliation,
  type CotAtomSidcMapping,
  type CotBattleDimension,
  type CotMarkerAnchorMode,
  type CotNonAtomRootCategory,
  type CotRootCategory,
  type CotSymbolRenderer,
  type CotTacticalMarkerCategory,
  type CotTacticalMarkerMetadata,
  type CotToSidcOptions,
  type CotToSidcResult,
  type ParseCotTypeResult,
  type ParsedCotAtom,
  type ParsedCotNonAtom,
  type ParsedCotType,
  type RenderCotSymbolOptions,
  type RenderCotSymbolResult,
  type SidcToCotResult,
} from './types.js';
