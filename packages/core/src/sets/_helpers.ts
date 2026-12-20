import type {
  EntityIconDefinition,
  IconGraphic,
  ModifierIconDefinition,
} from '../registry/types.js';
import { svgTextElement } from '../svg/builders.js';
import type { SvgAttributes, SvgElementNode } from '../svg/types.js';
import type { ResolvedThemeTokens } from '../themes/types.js';

function roundStroke(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Standard interior stroke attributes scaled from the active theme's base `strokeWidth`. */
export function mainStroke(tokens: ResolvedThemeTokens, scale = 0.75): SvgAttributes {
  return {
    fill: 'none',
    stroke: tokens.iconColor,
    'stroke-width': roundStroke(tokens.strokeWidth * scale),
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
}

/** Fine interior stroke attributes for detailed glyphs and Sector 1/2 modifiers. */
export function fineStroke(tokens: ResolvedThemeTokens, scale = 0.58): SvgAttributes {
  return {
    fill: 'none',
    stroke: tokens.iconColor,
    'stroke-width': roundStroke(tokens.strokeWidth * scale),
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
}

/** Solid fill attributes using the active theme's contrast-verified `iconColor`. */
export function solidFill(tokens: ResolvedThemeTokens): SvgAttributes {
  return {
    fill: tokens.iconColor,
    stroke: 'none',
  };
}

/** Solid fill with matching rounded stroke for crisp silhouettes at small sizes. */
export function solidStroked(tokens: ResolvedThemeTokens, scale = 0.45): SvgAttributes {
  return {
    fill: tokens.iconColor,
    stroke: tokens.iconColor,
    'stroke-width': roundStroke(tokens.strokeWidth * scale),
    'stroke-linejoin': 'round',
  };
}

/** Centered uppercase military lettering strictly inside `FRAME_SAFE_ZONE.mainIcon`. */
export function mainText(
  text: string,
  tokens: ResolvedThemeTokens,
  y = 100,
  fontSize = 15,
): SvgElementNode {
  return svgTextElement(text, {
    x: 100,
    y,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    'font-family': 'sans-serif',
    'font-size': fontSize,
    'font-weight': 700,
    fill: tokens.iconColor,
  });
}

/** Centered Sector 1 Modifier text strictly inside `FRAME_SAFE_ZONE.modifier1` (`[86,114] x [58,70]`). */
export function mod1Text(
  text: string,
  tokens: ResolvedThemeTokens,
  fontSize = 9.5,
): SvgElementNode {
  return svgTextElement(text, {
    x: 100,
    y: 64,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    'font-family': 'sans-serif',
    'font-size': fontSize,
    'font-weight': 700,
    fill: tokens.iconColor,
  });
}

/** Centered Sector 2 Modifier text strictly inside `FRAME_SAFE_ZONE.modifier2` (`[86,114] x [130,142]`). */
export function mod2Text(
  text: string,
  tokens: ResolvedThemeTokens,
  fontSize = 9.5,
): SvgElementNode {
  return svgTextElement(text, {
    x: 100,
    y: 136,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    'font-family': 'sans-serif',
    'font-size': fontSize,
    'font-weight': 700,
    fill: tokens.iconColor,
  });
}

/** Defines an immutable `EntityIconDefinition` entry. */
export function entity(code: string, name: string, render: IconGraphic): EntityIconDefinition {
  return { code, name, render };
}

/** Defines an immutable `ModifierIconDefinition` entry. */
export function modifier(code: string, name: string, render: IconGraphic): ModifierIconDefinition {
  return { code, name, render };
}

/** Shorthand for a Sector 1 text Modifier strictly inside `FRAME_SAFE_ZONE.modifier1`. */
export function mod1Label(
  code: string,
  name: string,
  label: string,
  fontSize = 9.5,
): ModifierIconDefinition {
  return {
    code,
    name,
    render: ({ tokens }) => [mod1Text(label, tokens, fontSize)],
  };
}

/** Shorthand for a Sector 2 text Modifier strictly inside `FRAME_SAFE_ZONE.modifier2`. */
export function mod2Label(
  code: string,
  name: string,
  label: string,
  fontSize = 9.5,
): ModifierIconDefinition {
  return {
    code,
    name,
    render: ({ tokens }) => [mod2Text(label, tokens, fontSize)],
  };
}
