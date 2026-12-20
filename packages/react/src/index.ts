import { PACKAGE_NAME as CORE_PACKAGE_NAME } from '@mil-std-icons/core';
import { createElement, type ReactElement } from 'react';

export const PACKAGE_NAME = '@mil-std-icons/react' as const;
export { CORE_PACKAGE_NAME };

export interface PlaceholderSymbolProps {
  readonly label: string;
}

/**
 * Minimal SSR-safe placeholder component for workspace verification.
 * Replaced by `<TacSymbol />` and `<CotSymbol />` in Ticket 006.
 */
export function PlaceholderSymbol({ label }: PlaceholderSymbolProps): ReactElement {
  return createElement('span', { role: 'img', 'aria-label': label }, label);
}
