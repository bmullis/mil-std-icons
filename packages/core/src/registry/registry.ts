import type { SidcSymbolSet } from '../sidc/index.js';
import type {
  EntityIconDefinition,
  IconRegistry,
  ModifierIconDefinition,
  SymbolSetDefinition,
} from './types.js';

function mergeRecords<T>(
  base: Readonly<Record<string, T>> | undefined,
  extra: Readonly<Record<string, T>> | undefined,
): Readonly<Record<string, T>> | undefined {
  if (base === undefined) return extra;
  if (extra === undefined) return base;
  return { ...base, ...extra };
}

/**
 * Builds an immutable, side-effect-free `IconRegistry` from one or more `SymbolSetDefinition` modules.
 * Passing only the symbol sets your application uses keeps unused sets completely tree-shakeable.
 */
export function createSymbolRegistry(sets: readonly SymbolSetDefinition[] = []): IconRegistry {
  const byCode = new Map<SidcSymbolSet, SymbolSetDefinition>();

  for (const set of sets) {
    const existing = byCode.get(set.code);
    if (existing === undefined) {
      byCode.set(set.code, set);
    } else {
      byCode.set(set.code, {
        code: set.code,
        id: set.id,
        name: set.name,
        entities: mergeRecords(existing.entities, set.entities),
        modifiers1: mergeRecords(existing.modifiers1, set.modifiers1),
        modifiers2: mergeRecords(existing.modifiers2, set.modifiers2),
      });
    }
  }

  return {
    getSymbolSet(code: SidcSymbolSet): SymbolSetDefinition | undefined {
      return byCode.get(code);
    },
    getEntity(symbolSet: SidcSymbolSet, entityCode: string): EntityIconDefinition | undefined {
      return byCode.get(symbolSet)?.entities?.[entityCode];
    },
    getModifier1(symbolSet: SidcSymbolSet, code: string): ModifierIconDefinition | undefined {
      return byCode.get(symbolSet)?.modifiers1?.[code];
    },
    getModifier2(symbolSet: SidcSymbolSet, code: string): ModifierIconDefinition | undefined {
      return byCode.get(symbolSet)?.modifiers2?.[code];
    },
    getEntityName(symbolSet: SidcSymbolSet, entityCode: string): string | undefined {
      return byCode.get(symbolSet)?.entities?.[entityCode]?.name;
    },
  };
}

/** Composes an optional base registry with ad-hoc symbol sets without mutating either input. */
export function composeIconRegistry(
  base: IconRegistry | undefined,
  sets: readonly SymbolSetDefinition[] | undefined,
): IconRegistry | undefined {
  if (sets === undefined || sets.length === 0) {
    return base;
  }
  const overlay = createSymbolRegistry(sets);
  if (base === undefined) {
    return overlay;
  }
  return {
    getSymbolSet(code: SidcSymbolSet) {
      return overlay.getSymbolSet(code) ?? base.getSymbolSet(code);
    },
    getEntity(symbolSet: SidcSymbolSet, entityCode: string) {
      return overlay.getEntity(symbolSet, entityCode) ?? base.getEntity(symbolSet, entityCode);
    },
    getModifier1(symbolSet: SidcSymbolSet, code: string) {
      return overlay.getModifier1(symbolSet, code) ?? base.getModifier1(symbolSet, code);
    },
    getModifier2(symbolSet: SidcSymbolSet, code: string) {
      return overlay.getModifier2(symbolSet, code) ?? base.getModifier2(symbolSet, code);
    },
    getEntityName(symbolSet: SidcSymbolSet, entityCode: string) {
      return (
        overlay.getEntityName(symbolSet, entityCode) ?? base.getEntityName(symbolSet, entityCode)
      );
    },
  };
}
