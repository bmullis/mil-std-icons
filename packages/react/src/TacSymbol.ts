import { renderSymbol } from '@mil-std-icons/core';
import { forwardRef, type ReactElement, type SVGProps } from 'react';
import { renderSvgDocumentToReact } from './ast-to-react.js';
import { splitSymbolComponentProps } from './split-props.js';
import type { TacSymbolProps } from './types.js';

/**
 * SSR-safe React component rendering a 20-digit MIL-STD-2525D/E & APP-6D/E **Tactical Symbol**
 * directly from the immutable `@mil-std-icons/core` SVG AST via React elements (no raw HTML injection).
 */
export const TacSymbol = forwardRef<SVGSVGElement, TacSymbolProps>(
  function TacSymbol(props, ref): ReactElement<SVGProps<SVGSVGElement>> {
    const { sidc, ...baseProps } = props;
    const { renderOptions, includeTitle, svgProps } = splitSymbolComponentProps(baseProps);

    const rendered = renderSymbol(sidc, renderOptions);

    return renderSvgDocumentToReact(rendered.ast, {
      includeTitle,
      svgProps,
      ref,
    });
  },
);

TacSymbol.displayName = 'TacSymbol';
