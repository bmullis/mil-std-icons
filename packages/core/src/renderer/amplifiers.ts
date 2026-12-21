import {
  type ParsedSidc,
  SIDC_CONTEXTS,
  SIDC_STANDARD_IDENTITIES,
  SIDC_STATUSES,
} from '../sidc/index.js';
import {
  formatSvgNumber,
  type SvgElementNode,
  svgCircle,
  svgGroup,
  svgLine,
  svgPath,
  svgRect,
  svgTextElement,
} from '../svg/index.js';
import type { ResolvedThemeTokens, StatusColorKey } from '../themes/index.js';
import type { FrameGeometry } from './frames.js';
import {
  BASE_CENTER_X,
  type BoundingBox,
  expandBBox,
  expandBBoxPoint,
  type MutableBoundingBox,
} from './geometry.js';
import {
  resolveOpticalFineStrokeWidth,
  resolveOpticalFontSize,
  resolveOpticalFontWeight,
} from './optical.js';

const AMP_STROKE_RATIO = 0.85;
const FEINT_DASH_ARRAY = '9 6';

/** Context badge letter emitted for Exercise (`X`), Joker (`J`), Faker (`K`), or Simulation (`S`). */
export type ContextBadgeCode = 'X' | 'J' | 'K' | 'S';

/** Output from composing all exterior indicators, amplifiers, status bars, and badges. */
export interface ExteriorCompositionResult {
  readonly nodes: readonly SvgElementNode[];
  readonly hqTip?: { readonly x: number; readonly y: number };
  readonly badge?: ContextBadgeCode;
}

/** Resolves the MIL-STD-2525D/E exterior Context badge letter (`X`, `J`, `K`, `S`), if any. */
export function resolveContextBadge(parsed: ParsedSidc): ContextBadgeCode | undefined {
  if (parsed.context === SIDC_CONTEXTS.EXERCISE) {
    if (parsed.standardIdentity === SIDC_STANDARD_IDENTITIES.SUSPECT) {
      return 'J';
    }
    if (parsed.standardIdentity === SIDC_STANDARD_IDENTITIES.HOSTILE) {
      return 'K';
    }
    return 'X';
  }
  if (parsed.context === SIDC_CONTEXTS.SIMULATION) {
    return 'S';
  }
  return undefined;
}

function resolveStatusColorKey(status: ParsedSidc['status']): StatusColorKey | undefined {
  switch (status) {
    case SIDC_STATUSES.PRESENT_FULLY_CAPABLE:
      return 'fully-capable';
    case SIDC_STATUSES.PRESENT_DAMAGED:
      return 'damaged';
    case SIDC_STATUSES.PRESENT_DESTROYED:
      return 'destroyed';
    case SIDC_STATUSES.PRESENT_FULL_TO_CAPACITY:
      return 'full-to-capacity';
    default:
      return undefined;
  }
}

function strokedPathWithHalo(
  d: string,
  tokens: ResolvedThemeTokens,
  strokeWidth: number,
  extraAttrs?: {
    readonly 'stroke-dasharray'?: string;
    readonly 'data-layer'?: string;
  },
): readonly SvgElementNode[] {
  const nodes: SvgElementNode[] = [];
  if (tokens.haloWidth > 0) {
    nodes.push(
      svgPath(d, {
        fill: 'none',
        stroke: tokens.haloColor,
        'stroke-width': strokeWidth + tokens.haloWidth * 2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'stroke-dasharray': extraAttrs?.['stroke-dasharray'],
      }),
    );
  }
  nodes.push(
    svgPath(d, {
      fill: 'none',
      stroke: tokens.amplifierColor,
      'stroke-width': strokeWidth,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'stroke-dasharray': extraAttrs?.['stroke-dasharray'],
      'data-layer': extraAttrs?.['data-layer'],
    }),
  );
  return nodes;
}

function filledCircleWithHalo(
  cx: number,
  cy: number,
  r: number,
  tokens: ResolvedThemeTokens,
): readonly SvgElementNode[] {
  const nodes: SvgElementNode[] = [];
  if (tokens.haloWidth > 0) {
    nodes.push(
      svgCircle(cx, cy, r + tokens.haloWidth, {
        fill: tokens.haloColor,
        stroke: 'none',
      }),
    );
  }
  nodes.push(
    svgCircle(cx, cy, r, {
      fill: tokens.amplifierColor,
      stroke: 'none',
    }),
  );
  return nodes;
}

function strokedCircleWithHalo(
  cx: number,
  cy: number,
  r: number,
  tokens: ResolvedThemeTokens,
  strokeWidth: number,
): readonly SvgElementNode[] {
  const nodes: SvgElementNode[] = [];
  if (tokens.haloWidth > 0) {
    nodes.push(
      svgCircle(cx, cy, r, {
        fill: 'none',
        stroke: tokens.haloColor,
        'stroke-width': strokeWidth + tokens.haloWidth * 2,
      }),
    );
  }
  nodes.push(
    svgCircle(cx, cy, r, {
      fill: 'none',
      stroke: tokens.amplifierColor,
      'stroke-width': strokeWidth,
    }),
  );
  return nodes;
}

function filledRectWithHalo(
  x: number,
  y: number,
  width: number,
  height: number,
  tokens: ResolvedThemeTokens,
): readonly SvgElementNode[] {
  const nodes: SvgElementNode[] = [];
  if (tokens.haloWidth > 0) {
    nodes.push(
      svgRect(x, y, width, height, {
        fill: tokens.haloColor,
        stroke: tokens.haloColor,
        'stroke-width': tokens.haloWidth * 2,
        'stroke-linejoin': 'round',
      }),
    );
  }
  nodes.push(
    svgRect(x, y, width, height, {
      fill: tokens.amplifierColor,
      stroke: 'none',
    }),
  );
  return nodes;
}

interface EchelonSpec {
  readonly width: number;
  readonly height: number;
  readonly render: (
    centerY: number,
    tokens: ResolvedThemeTokens,
    strokeW: number,
  ) => readonly SvgElementNode[];
}

function renderVerticalBars(
  count: number,
  spacing: number,
  halfH: number,
  centerY: number,
  tokens: ResolvedThemeTokens,
  strokeW: number,
): readonly SvgElementNode[] {
  const startX = BASE_CENTER_X - ((count - 1) * spacing) / 2;
  const topY = formatSvgNumber(centerY - halfH);
  const botY = formatSvgNumber(centerY + halfH);
  const parts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const x = formatSvgNumber(startX + i * spacing);
    parts.push(`M ${x} ${topY} V ${botY}`);
  }
  return strokedPathWithHalo(parts.join(' '), tokens, strokeW);
}

function renderCrosses(
  count: number,
  spacing: number,
  halfW: number,
  halfH: number,
  centerY: number,
  tokens: ResolvedThemeTokens,
  strokeW: number,
): readonly SvgElementNode[] {
  const startX = BASE_CENTER_X - ((count - 1) * spacing) / 2;
  const topY = formatSvgNumber(centerY - halfH);
  const botY = formatSvgNumber(centerY + halfH);
  const parts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const cx = startX + i * spacing;
    const x1 = formatSvgNumber(cx - halfW);
    const x2 = formatSvgNumber(cx + halfW);
    parts.push(`M ${x1} ${topY} L ${x2} ${botY} M ${x2} ${topY} L ${x1} ${botY}`);
  }
  return strokedPathWithHalo(parts.join(' '), tokens, strokeW);
}

function renderDots(
  count: number,
  spacing: number,
  radius: number,
  centerY: number,
  tokens: ResolvedThemeTokens,
): readonly SvgElementNode[] {
  const startX = BASE_CENTER_X - ((count - 1) * spacing) / 2;
  const nodes: SvgElementNode[] = [];
  for (let i = 0; i < count; i += 1) {
    nodes.push(...filledCircleWithHalo(startX + i * spacing, centerY, radius, tokens));
  }
  return nodes;
}

function getUpperAmplifierSpec(code: string): EchelonSpec | undefined {
  switch (code) {
    case '11': // Team/Crew: Ø
      return {
        width: 16,
        height: 16,
        render: (cy, tokens, sw) => [
          ...strokedCircleWithHalo(BASE_CENTER_X, cy, 6.5, tokens, sw),
          ...strokedPathWithHalo(
            `M ${formatSvgNumber(BASE_CENTER_X - 7)} ${formatSvgNumber(cy + 7)} L ${formatSvgNumber(BASE_CENTER_X + 7)} ${formatSvgNumber(cy - 7)}`,
            tokens,
            sw,
          ),
        ],
      };
    case '12': // Squad: ●
      return {
        width: 10,
        height: 12,
        render: (cy, tokens) => renderDots(1, 0, 5, cy, tokens),
      };
    case '13': // Section: ●●
      return {
        width: 26,
        height: 12,
        render: (cy, tokens) => renderDots(2, 16, 5, cy, tokens),
      };
    case '14': // Platoon: ●●●
      return {
        width: 40,
        height: 12,
        render: (cy, tokens) => renderDots(3, 15, 5, cy, tokens),
      };
    case '15': // Company: |
      return {
        width: 6,
        height: 16,
        render: (cy, tokens, sw) => renderVerticalBars(1, 0, 8, cy, tokens, sw),
      };
    case '16': // Battalion: ||
      return {
        width: 16,
        height: 16,
        render: (cy, tokens, sw) => renderVerticalBars(2, 10, 8, cy, tokens, sw),
      };
    case '17': // Regiment: |||
      return {
        width: 26,
        height: 16,
        render: (cy, tokens, sw) => renderVerticalBars(3, 10, 8, cy, tokens, sw),
      };
    case '18': // Brigade: X
      return {
        width: 14,
        height: 14,
        render: (cy, tokens, sw) => renderCrosses(1, 0, 6, 7, cy, tokens, sw),
      };
    case '21': // Division: XX
      return {
        width: 30,
        height: 14,
        render: (cy, tokens, sw) => renderCrosses(2, 16, 6, 7, cy, tokens, sw),
      };
    case '22': // Corps: XXX
      return {
        width: 46,
        height: 14,
        render: (cy, tokens, sw) => renderCrosses(3, 16, 6, 7, cy, tokens, sw),
      };
    case '23': // Army: XXXX
      return {
        width: 62,
        height: 14,
        render: (cy, tokens, sw) => renderCrosses(4, 16, 6, 7, cy, tokens, sw),
      };
    case '24': // Army Group: XXXXX
      return {
        width: 74,
        height: 14,
        render: (cy, tokens, sw) => renderCrosses(5, 15, 5.5, 7, cy, tokens, sw),
      };
    case '25': // Region: XXXXXX
      return {
        width: 84,
        height: 14,
        render: (cy, tokens, sw) => renderCrosses(6, 14, 5, 7, cy, tokens, sw),
      };
    case '26': // Command: ++
      return {
        width: 32,
        height: 14,
        render: (cy, tokens, sw) => {
          const left = BASE_CENTER_X - 9;
          const right = BASE_CENTER_X + 9;
          const fcy = formatSvgNumber(cy);
          const topY = formatSvgNumber(cy - 7);
          const botY = formatSvgNumber(cy + 7);
          const d = `M ${left - 6} ${fcy} H ${left + 6} M ${left} ${topY} V ${botY} M ${right - 6} ${fcy} H ${right + 6} M ${right} ${topY} V ${botY}`;
          return strokedPathWithHalo(d, tokens, sw);
        },
      };
    case '71': // Leadership: ^
      return {
        width: 32,
        height: 14,
        render: (cy, tokens, sw) =>
          strokedPathWithHalo(
            `M ${BASE_CENTER_X - 16} ${formatSvgNumber(cy + 7)} L ${BASE_CENTER_X} ${formatSvgNumber(cy - 7)} L ${BASE_CENTER_X + 16} ${formatSvgNumber(cy + 7)}`,
            tokens,
            sw,
          ),
      };
    default:
      return undefined;
  }
}

interface LowerAmplifierResult {
  readonly nodes: readonly SvgElementNode[];
  readonly bbox: BoundingBox;
}

function renderLowerAmplifier(
  code: string,
  yTop: number,
  tokens: ResolvedThemeTokens,
  strokeW: number,
): LowerAmplifierResult | undefined {
  switch (code) {
    case '31': {
      // Wheeled (Limited Cross Country): bar + 2 wheels
      const barY = yTop + 2;
      const wheelY = yTop + 9;
      return {
        nodes: [
          ...strokedPathWithHalo(`M 64 ${barY} H 136`, tokens, strokeW),
          ...strokedCircleWithHalo(72, wheelY, 5.5, tokens, strokeW),
          ...strokedCircleWithHalo(128, wheelY, 5.5, tokens, strokeW),
        ],
        bbox: { minX: 64, minY: yTop, maxX: 136, maxY: wheelY + 6 },
      };
    }
    case '32': {
      // Wheeled (Cross Country): bar + 3 wheels
      const barY = yTop + 2;
      const wheelY = yTop + 9;
      return {
        nodes: [
          ...strokedPathWithHalo(`M 60 ${barY} H 140`, tokens, strokeW),
          ...strokedCircleWithHalo(68, wheelY, 5.5, tokens, strokeW),
          ...strokedCircleWithHalo(100, wheelY, 5.5, tokens, strokeW),
          ...strokedCircleWithHalo(132, wheelY, 5.5, tokens, strokeW),
        ],
        bbox: { minX: 60, minY: yTop, maxX: 140, maxY: wheelY + 6 },
      };
    }
    case '33': {
      // Tracked: closed stadium/oval track
      const top = yTop + 2;
      const bot = yTop + 15;
      const d = `M 70.5 ${top} H 129.5 A 6.5 6.5 0 0 1 129.5 ${bot} H 70.5 A 6.5 6.5 0 0 1 70.5 ${top} Z`;
      return {
        nodes: strokedPathWithHalo(d, tokens, strokeW),
        bbox: { minX: 64, minY: top, maxX: 136, maxY: bot },
      };
    }
    case '34': {
      // Half-Track: wheel on left + tracked loop on right
      const top = yTop + 2;
      const bot = yTop + 15;
      const midY = (top + bot) / 2;
      const trackPath = `M 85.5 ${top} H 129.5 A 6.5 6.5 0 0 1 129.5 ${bot} H 85.5 A 6.5 6.5 0 0 1 85.5 ${top} Z`;
      return {
        nodes: [
          ...strokedCircleWithHalo(66, midY, 5.5, tokens, strokeW),
          ...strokedPathWithHalo(trackPath, tokens, strokeW),
        ],
        bbox: { minX: 60, minY: top, maxX: 136, maxY: bot },
      };
    }
    case '35': {
      // Towed: horizontal line connecting two end wheels
      const midY = yTop + 8;
      return {
        nodes: [
          ...strokedPathWithHalo(`M 68 ${midY} H 132`, tokens, strokeW),
          ...strokedCircleWithHalo(63, midY, 4.5, tokens, strokeW),
          ...strokedCircleWithHalo(137, midY, 4.5, tokens, strokeW),
        ],
        bbox: { minX: 58, minY: midY - 5, maxX: 142, maxY: midY + 5 },
      };
    }
    case '36': {
      // Rail: horizontal bar + two pairs of double wheels
      const barY = yTop + 2;
      const wheelY = yTop + 9;
      return {
        nodes: [
          ...strokedPathWithHalo(`M 58 ${barY} H 142`, tokens, strokeW),
          ...strokedCircleWithHalo(66, wheelY, 5, tokens, strokeW),
          ...strokedCircleWithHalo(78, wheelY, 5, tokens, strokeW),
          ...strokedCircleWithHalo(122, wheelY, 5, tokens, strokeW),
          ...strokedCircleWithHalo(134, wheelY, 5, tokens, strokeW),
        ],
        bbox: { minX: 58, minY: yTop, maxX: 142, maxY: wheelY + 5.5 },
      };
    }
    case '37': {
      // Pack Animals: jagged M / double chevron
      const top = yTop + 2;
      const bot = yTop + 14;
      const d = `M 72 ${bot} L 86 ${top} L 100 ${bot} L 114 ${top} L 128 ${bot}`;
      return {
        nodes: strokedPathWithHalo(d, tokens, strokeW),
        bbox: { minX: 72, minY: top, maxX: 128, maxY: bot },
      };
    }
    case '41': {
      // Over-Snow (Prime Mover): upturned front ski runner
      const top = yTop + 2;
      const bot = yTop + 13;
      const d = `M 64 ${top} Q 68 ${bot} 78 ${bot} H 136`;
      return {
        nodes: strokedPathWithHalo(d, tokens, strokeW),
        bbox: { minX: 64, minY: top, maxX: 136, maxY: bot },
      };
    }
    case '42': {
      // Sled: runner upturned on both ends
      const top = yTop + 2;
      const bot = yTop + 13;
      const d = `M 62 ${top} Q 68 ${bot} 78 ${bot} H 122 Q 132 ${bot} 138 ${top}`;
      return {
        nodes: strokedPathWithHalo(d, tokens, strokeW),
        bbox: { minX: 62, minY: top, maxX: 138, maxY: bot },
      };
    }
    case '51': {
      // Barge: trapezoidal flat-bottom hull
      const top = yTop + 2;
      const bot = yTop + 14;
      const d = `M 64 ${top} L 74 ${bot} H 126 L 136 ${top} Z`;
      return {
        nodes: strokedPathWithHalo(d, tokens, strokeW),
        bbox: { minX: 64, minY: top, maxX: 136, maxY: bot },
      };
    }
    case '52': {
      // Amphibious: continuous wave line
      const midY = yTop + 8;
      const crest = yTop + 1;
      const d = `M 60 ${midY} Q 65 ${crest} 70 ${midY} T 80 ${midY} T 90 ${midY} T 100 ${midY} T 110 ${midY} T 120 ${midY} T 130 ${midY} T 140 ${midY}`;
      return {
        nodes: strokedPathWithHalo(d, tokens, strokeW),
        bbox: { minX: 60, minY: crest, maxX: 140, maxY: yTop + 15 },
      };
    }
    case '53':
    case '54': {
      // Reserved mobility extension codes: clean horizontal mobility bar with end ticks
      const top = yTop + 3;
      const bot = yTop + 13;
      const midY = yTop + 8;
      const d = `M 68 ${midY} H 132 M 68 ${top} V ${bot} M 132 ${top} V ${bot}`;
      return {
        nodes: strokedPathWithHalo(d, tokens, strokeW),
        bbox: { minX: 68, minY: top, maxX: 132, maxY: bot },
      };
    }
    case '61': {
      // Short Towed Array: horizontal line with 3 solid squares
      const midY = yTop + 7;
      const sq = 9;
      const sqY = midY - sq / 2;
      return {
        nodes: [
          ...strokedPathWithHalo(`M 64 ${midY} H 136`, tokens, strokeW),
          ...filledRectWithHalo(68 - sq / 2, sqY, sq, sq, tokens),
          ...filledRectWithHalo(100 - sq / 2, sqY, sq, sq, tokens),
          ...filledRectWithHalo(132 - sq / 2, sqY, sq, sq, tokens),
        ],
        bbox: { minX: 63, minY: sqY, maxX: 137, maxY: sqY + sq },
      };
    }
    case '62': {
      // Long Towed Array: horizontal line with 5 solid squares
      const midY = yTop + 7;
      const sq = 8;
      const sqY = midY - sq / 2;
      const xs = [58, 79, 100, 121, 142];
      return {
        nodes: [
          ...strokedPathWithHalo(`M 54 ${midY} H 146`, tokens, strokeW),
          ...xs.flatMap((cx) => filledRectWithHalo(cx - sq / 2, sqY, sq, sq, tokens)),
        ],
        bbox: { minX: 54, minY: sqY, maxX: 146, maxY: sqY + sq },
      };
    }
    default:
      return undefined;
  }
}

export interface ComposeExteriorOptions {
  readonly destroyedCrossOut: boolean;
  /** Whether lower mobility (`31–54`) & towed-array (`61–62`) amplifiers are rendered (default: `true`). */
  readonly showLowerAmplifier?: boolean;
  /** Whether upper echelon (`11–26`), leadership (`71`), & Task Force brackets are rendered (default: `true`). */
  readonly showUpperAmplifier?: boolean;
  /** Whether the HQ staff uses compact shortened proportions (default: `false`). */
  readonly compactHqStaff?: boolean;
}

/**
 * Composes Status indicators, HQ staff, Task Force bracket, Feint/Dummy chevron,
 * exterior Amplifiers (Echelon, Mobility, Towed Array, Leadership), and Context badges,
 * updating `bbox` in-place so no drawn feature ever clips outside the final `viewBox`.
 */
export function composeExteriorFeatures(
  parsed: ParsedSidc,
  frame: FrameGeometry,
  tokens: ResolvedThemeTokens,
  bbox: MutableBoundingBox,
  options: ComposeExteriorOptions,
): ExteriorCompositionResult {
  const nodes: SvgElementNode[] = [];
  const ampStroke = Math.max(2.5, Math.round(tokens.strokeWidth * AMP_STROKE_RATIO * 100) / 100);
  const showLowerAmplifier = options.showLowerAmplifier ?? true;
  const showUpperAmplifier = options.showUpperAmplifier ?? true;
  const compactHqStaff = options.compactHqStaff ?? false;

  let topCursorY = frame.isUnframed ? Math.min(frame.bbox.minY, bbox.minY) : frame.bbox.minY;
  let bottomCursorY = frame.isUnframed ? Math.max(frame.bbox.maxY, bbox.maxY) : frame.bbox.maxY;
  const contentBox: BoundingBox = frame.isUnframed
    ? {
        minX: Math.min(frame.frameBBox.minX, bbox.minX),
        minY: Math.min(frame.frameBBox.minY, bbox.minY),
        maxX: Math.max(frame.frameBBox.maxX, bbox.maxX),
        maxY: Math.max(frame.frameBBox.maxY, bbox.maxY),
      }
    : frame.frameBBox;
  let upperClearance: { minX: number; maxX: number; minY: number } | undefined;

  if (frame.installationBar !== undefined) {
    upperClearance = {
      minX: frame.installationBar.x,
      maxX: frame.installationBar.x + frame.installationBar.width,
      minY: frame.installationBar.y,
    };
  }

  // 1. Destroyed diagonal X cross-out across the frame (`status === '4'`).
  if (parsed.status === SIDC_STATUSES.PRESENT_DESTROYED && options.destroyedCrossOut) {
    const pad = 6;
    const x1 = contentBox.minX - pad;
    const y1 = contentBox.minY - pad;
    const x2 = contentBox.maxX + pad;
    const y2 = contentBox.maxY + pad;
    const fx1 = formatSvgNumber(x1);
    const fy1 = formatSvgNumber(y1);
    const fx2 = formatSvgNumber(x2);
    const fy2 = formatSvgNumber(y2);
    const crossNodes = strokedPathWithHalo(
      `M ${fx1} ${fy1} L ${fx2} ${fy2} M ${fx2} ${fy1} L ${fx1} ${fy2}`,
      tokens,
      ampStroke,
      { 'data-layer': 'status-destroyed-cross' },
    );
    nodes.push(svgGroup({ 'data-layer': 'status-cross-group' }, crossNodes));
    expandBBox(bbox, { minX: x1, minY: y1, maxX: x2, maxY: y2 });
  }

  // 2. Lower Amplifiers: Mobility (`31`–`54`) & Naval Towed Array (`61`–`62`).
  const lowerAmp = showLowerAmplifier
    ? renderLowerAmplifier(parsed.amplifier, bottomCursorY + 6, tokens, ampStroke)
    : undefined;
  if (lowerAmp !== undefined) {
    nodes.push(
      svgGroup(
        {
          'data-layer': 'amplifier-lower',
          'data-amplifier': parsed.amplifier,
        },
        lowerAmp.nodes,
      ),
    );
    expandBBox(bbox, lowerAmp.bbox);
    bottomCursorY = lowerAmp.bbox.maxY;
  }

  // 3. Operational Condition Status bar (`2` Fully Capable, `3` Damaged, `4` Destroyed, `5` Full to Capacity).
  const statusKey = resolveStatusColorKey(parsed.status);
  if (statusKey !== undefined) {
    const barWidth = 80;
    const barHeight = 12;
    const barX = BASE_CENTER_X - barWidth / 2;
    const barY = bottomCursorY + 8;
    const statusBarStroke = resolveOpticalFineStrokeWidth(tokens, 0.625, 2.5);
    const barNodes: SvgElementNode[] = [];
    if (tokens.haloWidth > 0) {
      barNodes.push(
        svgRect(barX, barY, barWidth, barHeight, {
          fill: 'none',
          stroke: tokens.haloColor,
          'stroke-width': Math.round((statusBarStroke + tokens.haloWidth * 2) * 100) / 100,
          'stroke-linejoin': 'round',
        }),
      );
    }
    barNodes.push(
      svgRect(barX, barY, barWidth, barHeight, {
        fill: tokens.statusColors[statusKey],
        stroke: tokens.amplifierColor,
        'stroke-width': statusBarStroke,
        'data-layer': 'status-bar',
        'data-status': statusKey,
      }),
    );
    nodes.push(svgGroup({ 'data-layer': 'status-bar-group' }, barNodes));
    expandBBox(bbox, {
      minX: barX,
      minY: barY,
      maxX: barX + barWidth,
      maxY: barY + barHeight,
    });
    bottomCursorY = barY + barHeight;
  }

  // 4. Upper Amplifiers (Echelon `11`–`26` / Leadership `71`) and Task Force bracket (`isTaskForce`).
  const upperSpec = showUpperAmplifier ? getUpperAmplifierSpec(parsed.amplifier) : undefined;
  if (showUpperAmplifier && parsed.isTaskForce) {
    const bracketWidth = upperSpec !== undefined ? Math.max(72, upperSpec.width + 24) : 72;
    const bracketHeight = upperSpec !== undefined ? Math.max(24, upperSpec.height + 12) : 22;
    const bracketBottomY = topCursorY - 2;
    const bracketTopY = bracketBottomY - bracketHeight;
    const leftX = BASE_CENTER_X - bracketWidth / 2;
    const rightX = BASE_CENTER_X + bracketWidth / 2;

    const tfPath = `M ${formatSvgNumber(leftX)} ${formatSvgNumber(bracketBottomY)} V ${formatSvgNumber(bracketTopY)} H ${formatSvgNumber(rightX)} V ${formatSvgNumber(bracketBottomY)}`;
    const tfNodes = [
      ...strokedPathWithHalo(tfPath, tokens, ampStroke, { 'data-layer': 'task-force-bracket' }),
    ];

    if (upperSpec !== undefined) {
      const echelonCenterY = bracketBottomY - bracketHeight / 2;
      tfNodes.push(
        svgGroup(
          {
            'data-layer': 'amplifier-upper',
            'data-amplifier': parsed.amplifier,
          },
          upperSpec.render(echelonCenterY, tokens, ampStroke),
        ),
      );
    }

    nodes.push(svgGroup({ 'data-layer': 'task-force-group' }, tfNodes));
    expandBBox(bbox, {
      minX: leftX,
      minY: bracketTopY,
      maxX: rightX,
      maxY: bracketBottomY,
    });
    topCursorY = bracketTopY;
    upperClearance = { minX: leftX, maxX: rightX, minY: bracketTopY };
  } else if (upperSpec !== undefined) {
    const echelonBottomY = topCursorY - 6;
    const echelonTopY = echelonBottomY - upperSpec.height;
    const echelonCenterY = echelonBottomY - upperSpec.height / 2;
    const leftX = BASE_CENTER_X - upperSpec.width / 2;
    const rightX = BASE_CENTER_X + upperSpec.width / 2;

    nodes.push(
      svgGroup(
        {
          'data-layer': 'amplifier-upper',
          'data-amplifier': parsed.amplifier,
        },
        upperSpec.render(echelonCenterY, tokens, ampStroke),
      ),
    );
    expandBBox(bbox, {
      minX: leftX,
      minY: echelonTopY,
      maxX: rightX,
      maxY: echelonBottomY,
    });
    topCursorY = echelonTopY;
    upperClearance = { minX: leftX, maxX: rightX, minY: echelonTopY };
  }

  // 5. Feint / Dummy dashed inverted-V chevron (`isFeintDummy`), guaranteed clear of Task Force & Echelon.
  if (parsed.isFeintDummy) {
    const chevronHeight = 30;
    let leftX: number;
    let rightX: number;
    let baseY: number;
    let apexY: number;

    if (upperClearance !== undefined) {
      // Seat the chevron cleanly above any Task Force bracket, Echelon, or Installation bar
      // so the arms never slice through upper features and vertical height stays tightly bounded.
      const frameHalfSpan = (frame.feintRightX - frame.feintLeftX) / 2;
      const upperHalfSpan = (upperClearance.maxX - upperClearance.minX) / 2;
      const halfSpan = Math.max(upperHalfSpan, Math.min(56, frameHalfSpan));
      leftX = BASE_CENTER_X - halfSpan;
      rightX = BASE_CENTER_X + halfSpan;
      baseY = upperClearance.minY - 4;
      apexY = baseY - chevronHeight;
    } else {
      leftX = frame.feintLeftX;
      rightX = frame.feintRightX;
      baseY = frame.feintBaseY;
      apexY = Math.min(topCursorY, baseY) - chevronHeight;
    }

    const feintPath = `M ${formatSvgNumber(leftX)} ${formatSvgNumber(baseY)} L ${formatSvgNumber(BASE_CENTER_X)} ${formatSvgNumber(apexY)} L ${formatSvgNumber(rightX)} ${formatSvgNumber(baseY)}`;
    nodes.push(
      svgGroup(
        { 'data-layer': 'feint-dummy-group' },
        strokedPathWithHalo(feintPath, tokens, ampStroke, {
          'stroke-dasharray': FEINT_DASH_ARRAY,
          'data-layer': 'feint-dummy',
        }),
      ),
    );
    expandBBoxPoint(bbox, leftX, baseY);
    expandBBoxPoint(bbox, BASE_CENTER_X, apexY);
    expandBBoxPoint(bbox, rightX, baseY);
    topCursorY = apexY;
  }

  // 6. Headquarters staff line extending straight down from the left side of the frame (`isHeadquarters`).
  let hqTip: { readonly x: number; readonly y: number } | undefined;
  if (parsed.isHeadquarters) {
    const staffX = frame.hqAttachX;
    const staffStartY = frame.hqAttachY;
    const staffEndY = compactHqStaff
      ? Math.max(198, bottomCursorY + 18)
      : Math.max(228, bottomCursorY + 24);
    const staffNodes: SvgElementNode[] = [];
    if (tokens.haloWidth > 0) {
      staffNodes.push(
        svgLine(staffX, staffStartY, staffX, staffEndY, {
          stroke: tokens.haloColor,
          'stroke-width': Math.round((tokens.strokeWidth + tokens.haloWidth * 2) * 100) / 100,
          'stroke-linecap': 'round',
        }),
      );
    }
    staffNodes.push(
      svgLine(staffX, staffStartY, staffX, staffEndY, {
        stroke: tokens.amplifierColor,
        'stroke-width': tokens.strokeWidth,
        'stroke-linecap': 'round',
        'data-layer': 'hq-staff',
      }),
    );
    nodes.push(svgGroup({ 'data-layer': 'hq-staff-group' }, staffNodes));
    expandBBoxPoint(bbox, staffX, staffStartY);
    expandBBoxPoint(bbox, staffX, staffEndY);
    hqTip = { x: staffX, y: staffEndY };
  }

  // 7. Context badge (`X` Exercise, `J` Joker, `K` Faker, `S` Simulation).
  const badge = resolveContextBadge(parsed);
  if (badge !== undefined) {
    const badgeFontSize = resolveOpticalFontSize(24, tokens);
    const badgeFontWeight = resolveOpticalFontWeight(700, tokens);
    const badgeScale = badgeFontSize / 24;
    const badgeX = contentBox.maxX + 18;
    const badgeY = contentBox.minY + 20;
    const badgeNodes: SvgElementNode[] = [];
    if (tokens.haloWidth > 0) {
      badgeNodes.push(
        svgTextElement(badge, {
          x: badgeX,
          y: badgeY,
          'text-anchor': 'middle',
          'font-family': 'sans-serif',
          'font-size': badgeFontSize,
          'font-weight': badgeFontWeight,
          fill: 'none',
          stroke: tokens.haloColor,
          'stroke-width': Math.round(tokens.haloWidth * 2 * 100) / 100,
          'stroke-linejoin': 'round',
          'aria-hidden': true,
        }),
      );
    }
    badgeNodes.push(
      svgTextElement(badge, {
        x: badgeX,
        y: badgeY,
        'text-anchor': 'middle',
        'font-family': 'sans-serif',
        'font-size': badgeFontSize,
        'font-weight': badgeFontWeight,
        fill: tokens.badgeColor,
        'data-layer': 'context-badge',
        'data-badge': badge,
      }),
    );
    nodes.push(svgGroup({ 'data-layer': 'context-badge-group' }, badgeNodes));
    expandBBox(bbox, {
      minX: badgeX - Math.ceil(10 * badgeScale),
      minY: badgeY - Math.ceil(20 * badgeScale),
      maxX: badgeX + Math.ceil(12 * badgeScale),
      maxY: badgeY + Math.ceil(4 * badgeScale),
    });
  }

  return {
    nodes,
    hqTip,
    badge,
  };
}
