import { renderCotSymbol } from '@mil-std-icons/core/cot';
import { forwardRef, type ReactElement, type SVGProps } from 'react';
import { renderSvgDocumentToReact } from './ast-to-react.js';
import { splitSymbolComponentProps } from './split-props.js';
import type { CotSymbolProps } from './types.js';

/**
 * SSR-safe React component rendering any Cursor on Target (**CoT Type**) string — both military
 * Atom entities (`a-*`) and non-atom **Tactical Markers** (`b-*`, `t-*`, etc.) — directly from
 * the immutable `@mil-std-icons/core/cot` SVG AST via React elements (no raw HTML injection).
 */
export const CotSymbol = forwardRef<SVGSVGElement, CotSymbolProps>(
  function CotSymbol(props, ref): ReactElement<SVGProps<SVGSVGElement>> {
    const { cotType, sidcOptions, ...baseProps } = props;
    const { renderOptions, includeTitle, svgProps } = splitSymbolComponentProps(baseProps);

    const rendered = renderCotSymbol(cotType, {
      ...renderOptions,
      sidcOptions,
    });

    return renderSvgDocumentToReact(rendered.ast, {
      includeTitle,
      svgProps,
      ref,
    });
  },
);

CotSymbol.displayName = 'CotSymbol';
