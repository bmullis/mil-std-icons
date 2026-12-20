import { renderSymbol } from '@mil-std-icons/core';
import { forwardRef, type ReactElement, type SVGProps } from 'react';
import { renderSvgDocumentToReact } from './ast-to-react.js';
import type { TacSymbolProps } from './types.js';

/**
 * SSR-safe React component rendering a 20-digit MIL-STD-2525D/E & APP-6D/E **Tactical Symbol**
 * directly from the immutable `@mil-std-icons/core` SVG AST via React elements (no raw HTML injection).
 */
export const TacSymbol = forwardRef<SVGSVGElement, TacSymbolProps>(
  function TacSymbol(props, ref): ReactElement<SVGProps<SVGSVGElement>> {
    const {
      sidc,
      size,
      theme,
      themeMode,
      mode,
      ariaLabel,
      includeTitle = true,
      fill,
      frame,
      halo,
      strokeWidth,
      opticalSizing,
      detail,
      idPrefix,
      destroyedCrossOut,
      hqAnchor,
      registry,
      sets,
      'aria-label': ariaLabelAttr,
      ...svgProps
    } = props;

    const effectiveAriaLabel = ariaLabel ?? ariaLabelAttr;

    const rendered = renderSymbol(sidc, {
      size,
      theme,
      themeMode: themeMode ?? mode,
      ariaLabel: effectiveAriaLabel,
      fill,
      frame,
      halo,
      strokeWidth,
      opticalSizing,
      detail,
      idPrefix,
      destroyedCrossOut,
      hqAnchor,
      registry,
      sets,
    });

    return renderSvgDocumentToReact(rendered.ast, {
      includeTitle,
      svgProps,
      ref,
    });
  },
);

TacSymbol.displayName = 'TacSymbol';
