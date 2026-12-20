import { PACKAGE_NAME as CORE_PACKAGE_NAME } from '@mil-std-icons/core';
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';
import { CotSymbol, PACKAGE_NAME as REACT_PACKAGE_NAME, TacSymbol } from '@mil-std-icons/react';
import type { ReactElement } from 'react';

export function App(): ReactElement {
  return (
    <main>
      <h1>MIL-STD Icons Playground</h1>
      <p>
        Workspace connected: <code>{CORE_PACKAGE_NAME}</code> + <code>{REACT_PACKAGE_NAME}</code>
      </p>
      <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
        <TacSymbol sidc="10031000001211000000" size={64} sets={[landUnitSymbolSet]} />
        <CotSymbol cotType="b-a-o-tbl" size={64} />
      </div>
    </main>
  );
}
