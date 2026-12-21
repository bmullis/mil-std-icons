import {
  buildSidc,
  type DetailLevel,
  parseSidc,
  renderSymbol,
  type SidcAmplifier,
  type SidcContext,
  type SidcHqTaskForceDummy,
  type SidcStandardIdentity,
  type SidcStatus,
  type ThemeMode,
  type ThemeName,
} from '@mil-std-icons/core';
import { cotToSidc, parseCotType, renderCotSymbol, sidcToCot } from '@mil-std-icons/core/cot';
import { isSidc15, normalizeSidc, type Sidc15Diagnostic } from '@mil-std-icons/core/legacy';
import { CotSymbol, TacSymbol } from '@mil-std-icons/react';
import { type ReactElement, useEffect, useMemo, useState } from 'react';
import {
  AMPLIFIER_OPTION_GROUPS,
  allRegistry,
  CONTEXT_OPTIONS,
  COT_QUICK_EXAMPLES,
  type DisplaySurface,
  getEntitiesForSet,
  HQ_TF_DUMMY_OPTIONS,
  isPlaygroundSymbolSet,
  type PlaygroundSymbolSet,
  SIDC15_QUICK_EXAMPLES,
  SIDC20_QUICK_EXAMPLES,
  STANDARD_IDENTITY_OPTIONS,
  STATUS_OPTIONS,
  SYMBOL_SET_OPTIONS,
} from '../catalog-data.js';

export type ComposerInputMode = 'sidc' | 'cot';

export interface ComposerState {
  readonly mode: ComposerInputMode;
  readonly rawSidc: string;
  readonly cotType: string;
}

export interface SymbolComposerProps {
  readonly theme: ThemeName;
  readonly themeMode: ThemeMode;
  readonly surface: DisplaySurface;
  readonly value: ComposerState;
  readonly onChange: (next: ComposerState) => void;
}

interface StructuredFields {
  readonly context: SidcContext;
  readonly standardIdentity: SidcStandardIdentity;
  readonly symbolSet: PlaygroundSymbolSet;
  readonly status: SidcStatus;
  readonly hqTaskForceDummy: SidcHqTaskForceDummy;
  readonly amplifier: SidcAmplifier;
  readonly entityCode: string;
  readonly modifier1: string;
  readonly modifier2: string;
}

const DEFAULT_FIELDS: StructuredFields = {
  context: '0',
  standardIdentity: '3',
  symbolSet: '10',
  status: '0',
  hqTaskForceDummy: '0',
  amplifier: '00',
  entityCode: '121100',
  modifier1: '00',
  modifier2: '00',
};

function extractFields(sidc: string): StructuredFields {
  const parsed = parseSidc(sidc);
  if (!parsed.ok) {
    return DEFAULT_FIELDS;
  }
  const v = parsed.value;
  return {
    context: v.context,
    standardIdentity: v.standardIdentity,
    symbolSet: isPlaygroundSymbolSet(v.symbolSet) ? v.symbolSet : '10',
    status: v.status,
    hqTaskForceDummy: v.hqTaskForceDummy,
    amplifier: v.amplifier,
    entityCode: v.entityCode,
    modifier1: v.modifier1,
    modifier2: v.modifier2,
  };
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for restricted contexts
    }
  }
  if (typeof document === 'undefined') {
    return false;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}

const COMPOSER_SIZE_OPTIONS = [20, 24, 32, 48, 64, 112] as const;

export function SymbolComposer({
  theme,
  themeMode,
  surface,
  value,
  onChange,
}: SymbolComposerProps): ReactElement {
  const [copyFeedback, setCopyFeedback] = useState<string>('');
  const [previewSize, setPreviewSize] = useState<number>(112);
  const [opticalSizing, setOpticalSizing] = useState<boolean>(true);
  const [detail, setDetail] = useState<DetailLevel>('full');
  const [lastValidFields, setLastValidFields] = useState<StructuredFields>(() =>
    extractFields(value.rawSidc),
  );

  useEffect(() => {
    const parsed = parseSidc(value.rawSidc);
    if (parsed.ok) {
      setLastValidFields(extractFields(value.rawSidc));
    }
  }, [value.rawSidc]);

  const fields = useMemo(() => {
    const parsed = parseSidc(value.rawSidc);
    return parsed.ok ? extractFields(value.rawSidc) : lastValidFields;
  }, [value.rawSidc, lastValidFields]);

  const curatedEntities = useMemo(() => getEntitiesForSet(fields.symbolSet), [fields.symbolSet]);

  const isCuratedEntity = curatedEntities.some((entity) => entity.code === fields.entityCode);

  const updateField = (patch: Partial<StructuredFields>): void => {
    const nextFields: StructuredFields = { ...fields, ...patch };
    const nextSidc = buildSidc({
      context: nextFields.context,
      standardIdentity: nextFields.standardIdentity,
      symbolSet: nextFields.symbolSet,
      status: nextFields.status,
      hqTaskForceDummy: nextFields.hqTaskForceDummy,
      amplifier: nextFields.amplifier,
      entityCode: nextFields.entityCode,
      modifier1: nextFields.modifier1,
      modifier2: nextFields.modifier2,
    });
    const canonicalCot = sidcToCot(nextSidc);
    onChange({
      mode: 'sidc',
      rawSidc: nextSidc,
      cotType: canonicalCot.ok ? canonicalCot.cotType : value.cotType,
    });
  };

  const handleSymbolSetChange = (nextSet: PlaygroundSymbolSet): void => {
    const nextEntities = getEntitiesForSet(nextSet);
    const firstCode = nextEntities[0]?.code ?? '000000';
    updateField({ symbolSet: nextSet, entityCode: firstCode });
  };

  const handleCustomEntityChange = (rawEntity: string): void => {
    const digitsOnly = rawEntity.replace(/[^0-9]/g, '').slice(0, 6);
    if (digitsOnly.length === 6) {
      updateField({ entityCode: digitsOnly });
    } else {
      // Reflect partial custom entity directly in raw SIDC so validation feedback updates live
      const prefix = value.rawSidc.length >= 10 ? value.rawSidc.slice(0, 10) : '1003100000';
      const suffix = value.rawSidc.length >= 20 ? value.rawSidc.slice(16, 20) : '0000';
      onChange({
        mode: 'sidc',
        rawSidc: `${prefix}${digitsOnly}${suffix}`,
        cotType: value.cotType,
      });
    }
  };

  const handleRawSidcChange = (nextRaw: string): void => {
    const trimmed = nextRaw.trim();
    const normalized = normalizeSidc(trimmed);
    const cotRes = normalized.ok ? sidcToCot(normalized.sidc) : undefined;
    onChange({
      mode: 'sidc',
      rawSidc: trimmed,
      cotType: cotRes?.ok ? cotRes.cotType : value.cotType,
    });
  };

  const normalizedSidc = useMemo(() => normalizeSidc(value.rawSidc), [value.rawSidc]);
  const detectedLegacy15 = useMemo(() => isSidc15(value.rawSidc), [value.rawSidc]);
  const legacyBanner = useMemo<{
    readonly sourceSidc15: string;
    readonly normalizedSidc20: string;
    readonly exact: boolean;
    readonly diagnostics: readonly Sidc15Diagnostic[];
  } | null>(() => {
    if (value.mode !== 'sidc' || !detectedLegacy15 || !normalizedSidc.ok) {
      return null;
    }
    if (normalizedSidc.sourceFormat !== '15-char') {
      return null;
    }
    return {
      sourceSidc15: value.rawSidc.toUpperCase(),
      normalizedSidc20: normalizedSidc.sidc,
      exact: normalizedSidc.exact,
      diagnostics: normalizedSidc.diagnostics,
    };
  }, [value.mode, value.rawSidc, detectedLegacy15, normalizedSidc]);

  const handleApplyNormalizedSidc = (): void => {
    if (!legacyBanner) return;
    const cotRes = sidcToCot(legacyBanner.normalizedSidc20);
    onChange({
      mode: 'sidc',
      rawSidc: legacyBanner.normalizedSidc20,
      cotType: cotRes.ok ? cotRes.cotType : value.cotType,
    });
  };

  const cotParse = useMemo(() => parseCotType(value.cotType), [value.cotType]);

  const renderedPreview = useMemo(() => {
    if (value.mode === 'sidc') {
      if (!normalizedSidc.ok) {
        return {
          ok: false as const,
          fallback: true,
          ariaLabel: 'Invalid SIDC input — fix validation errors to render symbol',
          svg: '',
          canonicalSidc: undefined as string | undefined,
          canonicalCot: undefined as string | undefined,
          dimensions: undefined as { width: number; height: number; viewBox: string } | undefined,
          diagnostics: normalizedSidc.errors.map((err) => `${err.field}: ${err.message}`),
          isLegacyAutoNormalized: false,
        };
      }
      const result = renderSymbol(normalizedSidc.sidc, {
        size: previewSize,
        theme,
        themeMode,
        opticalSizing,
        detail,
        idPrefix: 'composer-preview',
        registry: allRegistry,
      });
      const cotRes = sidcToCot(result.parsed.raw);
      return {
        ok: true as const,
        fallback: result.fallback,
        ariaLabel: result.ariaLabel,
        svg: result.svg,
        canonicalSidc: result.parsed.raw,
        canonicalCot: cotRes.ok ? cotRes.cotType : undefined,
        dimensions: {
          width: result.width,
          height: result.height,
          viewBox: `${result.viewBox.minX} ${result.viewBox.minY} ${result.viewBox.width} ${result.viewBox.height}`,
        },
        diagnostics: [] as string[],
        isLegacyAutoNormalized: normalizedSidc.sourceFormat === '15-char',
      };
    }

    const result = renderCotSymbol(value.cotType, {
      size: previewSize,
      theme,
      themeMode,
      opticalSizing,
      detail,
      idPrefix: 'composer-preview',
      registry: allRegistry,
    });
    const diagnostics: string[] = [];
    if (!cotParse.ok) {
      diagnostics.push(cotParse.reason);
    } else if (cotParse.value.kind === 'atom') {
      const bridge = cotToSidc(value.cotType);
      if (!bridge.ok) {
        diagnostics.push(bridge.reason);
      }
    }
    return {
      ok: cotParse.ok,
      fallback: result.fallback,
      ariaLabel: result.ariaLabel,
      svg: result.svg,
      canonicalSidc: result.sidc,
      canonicalCot: result.parsedCot?.normalized ?? value.cotType,
      dimensions: {
        width: result.width,
        height: result.height,
        viewBox: `${result.viewBox.minX} ${result.viewBox.minY} ${result.viewBox.width} ${result.viewBox.height}`,
      },
      diagnostics,
      isLegacyAutoNormalized: false,
    };
  }, [
    value.mode,
    value.cotType,
    normalizedSidc,
    cotParse,
    previewSize,
    theme,
    themeMode,
    opticalSizing,
    detail,
  ]);

  const handleCopy = async (kind: 'sidc' | 'svg'): Promise<void> => {
    const payload = kind === 'sidc' ? renderedPreview.canonicalSidc : renderedPreview.svg;
    if (!payload) {
      setCopyFeedback(kind === 'sidc' ? 'No valid SIDC to copy.' : 'No rendered SVG to copy.');
      return;
    }
    const ok = await copyTextToClipboard(payload);
    setCopyFeedback(
      ok
        ? kind === 'sidc'
          ? `Copied SIDC ${payload}`
          : `Copied SVG (${payload.length} chars)`
        : 'Clipboard unavailable in this environment.',
    );
  };

  return (
    <section id="composer" className="panel" aria-labelledby="composer-heading">
      <div className="panel-header">
        <div>
          <h2 id="composer-heading">Interactive SIDC &amp; CoT Composer</h2>
          <p className="panel-subtitle">
            Compose 20-digit MIL-STD-2525D/E &amp; APP-6D/E SIDCs across all 11 symbol sets, paste
            legacy 15-character MIL-STD-2525C codes for instant auto-normalization, or inspect
            Cursor on Target (CoT Type) inputs with live ARIA labels and fallback detection.
          </p>
        </div>

        <fieldset className="segmented" aria-label="Composer source mode">
          <button
            type="button"
            className={`seg-btn${value.mode === 'sidc' ? ' seg-btn--active' : ''}`}
            aria-pressed={value.mode === 'sidc'}
            data-testid="composer-mode-sidc"
            onClick={() => onChange({ ...value, mode: 'sidc' })}
          >
            SIDC Mode
          </button>
          <button
            type="button"
            className={`seg-btn${value.mode === 'cot' ? ' seg-btn--active' : ''}`}
            aria-pressed={value.mode === 'cot'}
            data-testid="composer-mode-cot"
            onClick={() => onChange({ ...value, mode: 'cot' })}
          >
            CoT Mode
          </button>
        </fieldset>
      </div>

      <div className="composer-layout">
        <div className="composer-controls">
          <div className="composer-grid">
            <div className="control-field">
              <label htmlFor="composer-context">Context</label>
              <select
                id="composer-context"
                data-testid="composer-context"
                value={fields.context}
                onChange={(event) => updateField({ context: event.target.value as SidcContext })}
              >
                {CONTEXT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-field">
              <label htmlFor="composer-identity">Standard Identity</label>
              <select
                id="composer-identity"
                data-testid="composer-identity"
                value={fields.standardIdentity}
                onChange={(event) =>
                  updateField({ standardIdentity: event.target.value as SidcStandardIdentity })
                }
              >
                {STANDARD_IDENTITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-field">
              <label htmlFor="composer-symbol-set">Symbol Set</label>
              <select
                id="composer-symbol-set"
                data-testid="composer-symbol-set"
                value={fields.symbolSet}
                onChange={(event) =>
                  handleSymbolSetChange(event.target.value as PlaygroundSymbolSet)
                }
              >
                {SYMBOL_SET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-field">
              <label htmlFor="composer-status">Status</label>
              <select
                id="composer-status"
                data-testid="composer-status"
                value={fields.status}
                onChange={(event) => updateField({ status: event.target.value as SidcStatus })}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-field">
              <label htmlFor="composer-hq">HQ / Task Force / Dummy</label>
              <select
                id="composer-hq"
                data-testid="composer-hq"
                value={fields.hqTaskForceDummy}
                onChange={(event) =>
                  updateField({
                    hqTaskForceDummy: event.target.value as SidcHqTaskForceDummy,
                  })
                }
              >
                {HQ_TF_DUMMY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-field">
              <label htmlFor="composer-amplifier">Amplifier</label>
              <select
                id="composer-amplifier"
                data-testid="composer-amplifier"
                value={fields.amplifier}
                onChange={(event) =>
                  updateField({ amplifier: event.target.value as SidcAmplifier })
                }
              >
                {AMPLIFIER_OPTION_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div className="control-field">
              <label htmlFor="composer-entity-select">Entity Code (Curated)</label>
              <select
                id="composer-entity-select"
                data-testid="composer-entity-select"
                value={isCuratedEntity ? fields.entityCode : '__custom__'}
                onChange={(event) => {
                  if (event.target.value !== '__custom__') {
                    updateField({ entityCode: event.target.value });
                  }
                }}
              >
                {!isCuratedEntity ? (
                  <option value="__custom__">Custom ({fields.entityCode})</option>
                ) : null}
                {curatedEntities.map((entity) => (
                  <option key={entity.code} value={entity.code}>
                    {entity.code} — {entity.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-field">
              <label htmlFor="composer-entity-custom">Entity Code (Custom 6-digit)</label>
              <input
                id="composer-entity-custom"
                data-testid="composer-entity-custom"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={fields.entityCode}
                onChange={(event) => handleCustomEntityChange(event.target.value)}
                placeholder="e.g. 999999 for fallback"
                autoComplete="off"
              />
            </div>

            <div className="control-field">
              <label htmlFor="composer-size">Preview Size</label>
              <select
                id="composer-size"
                data-testid="composer-size"
                value={String(previewSize)}
                onChange={(event) => setPreviewSize(Number(event.target.value))}
              >
                {COMPOSER_SIZE_OPTIONS.map((sz) => (
                  <option key={sz} value={String(sz)}>
                    {sz}px{sz === 112 ? ' (Default)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-field">
              <label htmlFor="composer-optical">Optical Sizing</label>
              <select
                id="composer-optical"
                data-testid="composer-optical"
                value={opticalSizing ? 'on' : 'off'}
                onChange={(event) => setOpticalSizing(event.target.value === 'on')}
              >
                <option value="on">On (Default)</option>
                <option value="off">Off (Raw Linear)</option>
              </select>
            </div>

            <div className="control-field">
              <label htmlFor="composer-detail">Detail LOD</label>
              <select
                id="composer-detail"
                data-testid="composer-detail"
                value={detail}
                onChange={(event) => setDetail(event.target.value as DetailLevel)}
              >
                <option value="full">Full (Default)</option>
                <option value="auto">Auto (Size-Triggered)</option>
                <option value="compact">Compact (Simplified)</option>
              </select>
            </div>
          </div>

          <div className="composer-raw-inputs">
            <div className="control-field">
              <label htmlFor="composer-raw-sidc">
                SIDC Input (20-digit 2525D/E or 15-char 2525C)
              </label>
              <input
                id="composer-raw-sidc"
                data-testid="composer-raw-sidc"
                type="text"
                className="mono-input"
                value={value.rawSidc}
                aria-invalid={value.mode === 'sidc' && !normalizedSidc.ok ? true : undefined}
                aria-describedby="composer-validation-panel"
                onChange={(event) => handleRawSidcChange(event.target.value)}
                placeholder="10031000001211000000 or SFGPUCI---E-USG"
                autoComplete="off"
              />
            </div>

            {legacyBanner ? (
              <div
                className={`legacy-banner${legacyBanner.exact ? ' legacy-banner--exact' : ' legacy-banner--lossy'}`}
                data-testid="legacy-normalization-banner"
                data-legacy-exact={String(legacyBanner.exact)}
                data-diagnostic-count={String(legacyBanner.diagnostics.length)}
              >
                <div className="legacy-banner__header">
                  <div className="legacy-banner__summary" role="status" aria-live="polite">
                    <strong>Legacy 15-char MIL-STD-2525C Auto-Normalized</strong>
                    <div className="legacy-banner__codes">
                      <code data-testid="legacy-source-code">{legacyBanner.sourceSidc15}</code>
                      <span aria-hidden="true">→</span>
                      <code data-testid="legacy-normalized-code">
                        {legacyBanner.normalizedSidc20}
                      </code>
                      <span
                        className={`status-badge${legacyBanner.exact ? ' status-badge--ok' : ' status-badge--warn'}`}
                      >
                        {legacyBanner.exact
                          ? 'Exact mapping'
                          : `${legacyBanner.diagnostics.length} lossy-field ${legacyBanner.diagnostics.length === 1 ? 'diagnostic' : 'diagnostics'}`}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    data-testid="apply-normalized-sidc-btn"
                    onClick={handleApplyNormalizedSidc}
                  >
                    Apply 20-digit SIDC
                  </button>
                </div>

                {legacyBanner.diagnostics.length > 0 ? (
                  <ul className="legacy-banner__diagnostics" data-testid="legacy-diagnostics-list">
                    {legacyBanner.diagnostics.map((diag) => (
                      <li
                        key={`${diag.code}-${diag.field}-${diag.legacyValue}`}
                        data-testid="legacy-diagnostic-item"
                        data-diagnostic-code={diag.code}
                      >
                        <code>{diag.code}</code>{' '}
                        <span className="legacy-diag-field">({diag.field})</span>: {diag.message}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="legacy-banner__exact-note">
                    All legacy 2525C fields mapped cleanly to 20-digit MIL-STD-2525D/E with zero
                    data loss.
                  </p>
                )}
              </div>
            ) : null}

            <div className="preset-group">
              <span className="preset-group__label" id="sidc15-presets-label">
                15-char MIL-STD-2525C Presets
              </span>
              <fieldset className="cot-presets" aria-labelledby="sidc15-presets-label">
                {SIDC15_QUICK_EXAMPLES.map((example) => (
                  <button
                    key={example.code}
                    type="button"
                    className="chip-btn chip-btn--legacy"
                    data-testid={`legacy-preset-${example.code}`}
                    onClick={() => handleRawSidcChange(example.code)}
                  >
                    <code>{example.code}</code>
                    <span>{example.label}</span>
                  </button>
                ))}
              </fieldset>
            </div>

            <div className="preset-group">
              <span className="preset-group__label" id="sidc20-presets-label">
                20-digit MIL-STD-2525D/E Presets
              </span>
              <fieldset className="cot-presets" aria-labelledby="sidc20-presets-label">
                {SIDC20_QUICK_EXAMPLES.map((example) => (
                  <button
                    key={example.code}
                    type="button"
                    className="chip-btn"
                    data-testid={`sidc20-preset-${example.code}`}
                    onClick={() => handleRawSidcChange(example.code)}
                  >
                    <code>{example.code}</code>
                    <span>{example.label}</span>
                  </button>
                ))}
              </fieldset>
            </div>

            <div className="control-field">
              <label htmlFor="composer-cot-input">CoT Type Input</label>
              <input
                id="composer-cot-input"
                data-testid="composer-cot-input"
                type="text"
                className="mono-input"
                value={value.cotType}
                aria-invalid={value.mode === 'cot' && !cotParse.ok ? true : undefined}
                aria-describedby="composer-validation-panel"
                onChange={(event) => {
                  const nextCot = event.target.value.trim();
                  const bridge = cotToSidc(nextCot);
                  onChange({
                    mode: 'cot',
                    cotType: nextCot,
                    rawSidc: bridge.ok ? bridge.sidc : value.rawSidc,
                  });
                }}
                placeholder="a-h-A-M-F-Q, a-f-G-G-G-P-L-Z, or b-a-o-tbl"
                autoComplete="off"
              />
            </div>

            <div className="preset-group">
              <span className="preset-group__label" id="cot-presets-label">
                CoT Type Presets
              </span>
              <fieldset className="cot-presets" aria-labelledby="cot-presets-label">
                {COT_QUICK_EXAMPLES.map((example) => (
                  <button
                    key={example.code}
                    type="button"
                    className="chip-btn"
                    data-testid={`cot-preset-${example.code}`}
                    onClick={() => {
                      const bridge = cotToSidc(example.code);
                      onChange({
                        mode: 'cot',
                        cotType: example.code,
                        rawSidc: bridge.ok ? bridge.sidc : value.rawSidc,
                      });
                    }}
                  >
                    <code>{example.code}</code>
                    <span>{example.label}</span>
                  </button>
                ))}
              </fieldset>
            </div>
          </div>

          <div
            id="composer-validation-panel"
            className={`validation-box${renderedPreview.ok ? ' validation-box--ok' : ' validation-box--error'}`}
            data-testid="composer-validation"
            data-valid={String(renderedPreview.ok)}
            role={renderedPreview.ok ? 'status' : 'alert'}
          >
            <strong>
              {renderedPreview.ok
                ? value.mode === 'sidc'
                  ? renderedPreview.isLegacyAutoNormalized
                    ? 'Valid 15-char MIL-STD-2525C (Auto-Normalized to 20-digit SIDC)'
                    : 'Valid 20-digit SIDC'
                  : `Valid CoT Type (${cotParse.ok ? cotParse.value.kind : 'unknown'})`
                : value.mode === 'sidc'
                  ? 'Invalid SIDC'
                  : 'Invalid CoT Type'}
            </strong>
            {renderedPreview.diagnostics.length > 0 ? (
              <ul>
                {renderedPreview.diagnostics.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            ) : (
              <p>
                {renderedPreview.fallback
                  ? 'Graceful Fallback Symbol active — frame, status, and amplifiers render accurately without a curated Main Icon.'
                  : 'Matched curated symbol graphic across the 11-set v0.2 catalog.'}
              </p>
            )}
          </div>
        </div>

        <div className="composer-preview" data-testid="composer-preview">
          <div className="preview-stage" data-surface={surface} data-testid="composer-stage">
            {value.mode === 'sidc' ? (
              normalizedSidc.ok ? (
                <TacSymbol
                  sidc={normalizedSidc.sidc}
                  size={previewSize}
                  theme={theme}
                  themeMode={themeMode}
                  opticalSizing={opticalSizing}
                  detail={detail}
                  idPrefix="composer-preview"
                  registry={allRegistry}
                />
              ) : (
                <div className="preview-invalid" data-testid="composer-invalid-placeholder">
                  <span>Malformed SIDC</span>
                  <small>Enter a valid 20-digit 2525D/E or 15-character 2525C code</small>
                </div>
              )
            ) : (
              <CotSymbol
                cotType={value.cotType}
                size={previewSize}
                theme={theme}
                themeMode={themeMode}
                opticalSizing={opticalSizing}
                detail={detail}
                idPrefix="composer-preview"
                registry={allRegistry}
              />
            )}
          </div>

          <div className="preview-badges">
            <span className="status-badge">
              Source:{' '}
              <strong>
                {value.mode === 'sidc'
                  ? renderedPreview.isLegacyAutoNormalized
                    ? '15-char 2525C → SIDC'
                    : 'SIDC'
                  : 'CoT Type'}
              </strong>
            </span>
            <span
              className={`status-badge${renderedPreview.fallback ? ' status-badge--warn' : ' status-badge--ok'}`}
              data-testid="composer-fallback-badge"
              data-fallback={String(renderedPreview.fallback)}
            >
              {renderedPreview.fallback ? 'Fallback' : 'Curated'}
            </span>
            <span className="status-badge">
              Optical: <strong>{opticalSizing ? 'On' : 'Off'}</strong>
            </span>
            <span className="status-badge">
              Detail: <strong>{detail}</strong>
            </span>
            {renderedPreview.dimensions ? (
              <span className="status-badge">
                {renderedPreview.dimensions.width}×{renderedPreview.dimensions.height}px
              </span>
            ) : null}
          </div>

          <dl className="preview-details">
            <div>
              <dt>ARIA Label</dt>
              <dd data-testid="composer-aria-label">{renderedPreview.ariaLabel}</dd>
            </div>
            <div>
              <dt>SIDC</dt>
              <dd>
                <code data-testid="composer-resolved-sidc">
                  {renderedPreview.canonicalSidc ?? '— (Non-atom CoT Marker)'}
                </code>
              </dd>
            </div>
            <div>
              <dt>CoT Type</dt>
              <dd>
                <code data-testid="composer-resolved-cot">
                  {renderedPreview.canonicalCot ?? '—'}
                </code>
              </dd>
            </div>
          </dl>

          <div className="preview-actions">
            <button
              type="button"
              className="btn-primary"
              data-testid="copy-sidc-btn"
              onClick={() => void handleCopy('sidc')}
            >
              Copy SIDC
            </button>
            <button
              type="button"
              className="btn-secondary"
              data-testid="copy-svg-btn"
              onClick={() => void handleCopy('svg')}
            >
              Copy SVG
            </button>
            <span className="copy-feedback" data-testid="copy-status" aria-live="polite">
              {copyFeedback}
            </span>
          </div>

          <details className="svg-inspector">
            <summary>Inspect serialized SVG ({renderedPreview.svg.length} chars)</summary>
            <pre data-testid="composer-svg-output">
              <code>{renderedPreview.svg || 'No valid SVG rendered.'}</code>
            </pre>
          </details>
        </div>
      </div>
    </section>
  );
}
