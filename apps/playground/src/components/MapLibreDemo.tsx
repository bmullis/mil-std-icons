import type { ThemeMode, ThemeName } from '@mil-std-icons/core';
import { renderCotSymbol } from '@mil-std-icons/core/cot';
import {
  addMilStdImage,
  computeMapLibreIconOffset,
  type MapLibreIconOffset,
} from '@mil-std-icons/core/maplibre';
import { CotSymbol, TacSymbol } from '@mil-std-icons/react';
import {
  type ErrorEvent,
  type GeoJSONSource,
  Map as MapLibreMap,
  type StyleSpecification,
  setWorkerUrl,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { type ReactElement, useEffect, useRef, useState } from 'react';
import {
  allRegistry,
  type DisplaySurface,
  SURFACE_BY_ID,
  type SurfaceConfig,
} from '../catalog-data.js';

setWorkerUrl(maplibreWorkerUrl);

export interface MapLibreDemoProps {
  readonly theme: ThemeName;
  readonly themeMode: ThemeMode;
  readonly surface: DisplaySurface;
  readonly onSelectMilStd: (sidc: string, label: string) => void;
  readonly onSelectCot: (cotType: string, label: string) => void;
}

interface CotDemoMarkerSpec {
  readonly kind: 'cot';
  readonly imageId: string;
  readonly cotType: string;
  readonly label: string;
  readonly role: string;
  readonly anchorMode: 'center' | 'bottom-tip';
  readonly coordinates: readonly [number, number];
}

interface SidcDemoMarkerSpec {
  readonly kind: 'sidc';
  readonly imageId: string;
  readonly sidc: string;
  readonly label: string;
  readonly role: string;
  readonly anchorMode: 'center' | 'bottom-tip';
  readonly coordinates: readonly [number, number];
}

type DemoMarkerSpec = CotDemoMarkerSpec | SidcDemoMarkerSpec;

const DEMO_MARKERS: readonly DemoMarkerSpec[] = [
  // ─── Core Tactical Pack & CoT Markers ───────────────────────────────────────
  {
    kind: 'cot',
    imageId: 'msi-friend-infantry',
    cotType: 'a-f-G-U-C-I',
    label: 'Friendly Infantry',
    role: 'Atom · Friend (10)',
    anchorMode: 'center',
    coordinates: [-105.08, 39.77],
  },
  {
    kind: 'cot',
    imageId: 'msi-hostile-uav',
    cotType: 'a-h-A-M-F-Q',
    label: 'Hostile UAV / Drone',
    role: 'Atom · Hostile (01)',
    anchorMode: 'center',
    coordinates: [-104.92, 39.78],
  },
  {
    kind: 'cot',
    imageId: 'msi-neutral-sea',
    cotType: 'a-n-S',
    label: 'Neutral Sea Surface',
    role: 'Atom · Neutral (30)',
    anchorMode: 'center',
    coordinates: [-104.94, 39.71],
  },
  {
    kind: 'cot',
    imageId: 'msi-unknown-ground',
    cotType: 'a-u-G',
    label: 'Unknown Ground',
    role: 'Atom · Unknown (10)',
    anchorMode: 'center',
    coordinates: [-105.07, 39.7],
  },
  {
    kind: 'cot',
    imageId: 'msi-cot-alert',
    cotType: 'b-a-o-tbl',
    label: '911 / Emergency Alert',
    role: 'CoT Marker · Alert',
    anchorMode: 'center',
    coordinates: [-104.99, 39.75],
  },
  {
    kind: 'cot',
    imageId: 'msi-cot-waypoint',
    cotType: 'b-m-p-w',
    label: 'Waypoint',
    role: 'CoT Marker · Waypoint',
    anchorMode: 'bottom-tip',
    coordinates: [-105.03, 39.73],
  },

  // ─── v0.2 Unframed Point Control Measures (Set 25) ──────────────────────────
  {
    kind: 'sidc',
    imageId: 'msi-cm-checkpoint',
    sidc: '10032500001303000000',
    label: 'Checkpoint (CKP)',
    role: 'Control Measure · 25',
    anchorMode: 'bottom-tip',
    coordinates: [-105.04, 39.79],
  },
  {
    kind: 'sidc',
    imageId: 'msi-cm-landing-zone',
    sidc: '10032500002003000000',
    label: 'Landing Zone (LZ)',
    role: 'Control Measure · 25',
    anchorMode: 'bottom-tip',
    coordinates: [-104.95, 39.755],
  },
  {
    kind: 'sidc',
    imageId: 'msi-cm-trp',
    sidc: '10062500002406020000',
    label: 'Target Reference Point (TRP)',
    role: 'Control Measure · 25',
    anchorMode: 'center',
    coordinates: [-104.89, 39.74],
  },
  {
    kind: 'sidc',
    imageId: 'msi-cm-medevac-ccp',
    sidc: '10032500003203000000',
    label: 'Medevac / Casualty Collection Point',
    role: 'Control Measure · 25',
    anchorMode: 'bottom-tip',
    coordinates: [-105.01, 39.685],
  },

  // ─── v0.2 Extended Sets: Space (05), Activities (40), Cyberspace (60) ──────
  {
    kind: 'sidc',
    imageId: 'msi-space-satellite',
    sidc: '10030500001102000000',
    label: 'Satellite (Space)',
    role: 'Space · 05',
    anchorMode: 'center',
    coordinates: [-105.11, 39.8],
  },
  {
    kind: 'sidc',
    imageId: 'msi-activity-ied',
    sidc: '10064000001102000000',
    label: 'Bombing / IED Explosion',
    role: 'Activities · 40',
    anchorMode: 'center',
    coordinates: [-104.96, 39.675],
  },
  {
    kind: 'sidc',
    imageId: 'msi-cyber-dco',
    sidc: '10036000001101000000',
    label: 'Defensive Cyber Operations',
    role: 'Cyberspace · 60',
    anchorMode: 'center',
    coordinates: [-105.11, 39.735],
  },
] as const;

interface LineStringFeature {
  readonly type: 'Feature';
  readonly properties: { readonly axis: 'lon' | 'lat' };
  readonly geometry: {
    readonly type: 'LineString';
    readonly coordinates: [number, number][];
  };
}

interface PolygonFeature {
  readonly type: 'Feature';
  readonly properties: { readonly name: string };
  readonly geometry: {
    readonly type: 'Polygon';
    readonly coordinates: [number, number][][];
  };
}

interface PointFeature {
  readonly type: 'Feature';
  readonly properties: {
    readonly imageId: string;
    readonly code: string;
    readonly label: string;
    readonly iconOffset: [number, number];
  };
  readonly geometry: {
    readonly type: 'Point';
    readonly coordinates: [number, number];
  };
}

function buildSyntheticGridGeoJson(): {
  readonly type: 'FeatureCollection';
  readonly features: LineStringFeature[];
} {
  const features: LineStringFeature[] = [];
  const minLon = -105.3;
  const maxLon = -104.7;
  const minLat = 39.55;
  const maxLat = 39.95;

  for (let lon = minLon; lon <= maxLon + 0.001; lon += 0.04) {
    const rounded = Math.round(lon * 1000) / 1000;
    features.push({
      type: 'Feature',
      properties: { axis: 'lon' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [rounded, minLat],
          [rounded, maxLat],
        ],
      },
    });
  }

  for (let lat = minLat; lat <= maxLat + 0.001; lat += 0.03) {
    const rounded = Math.round(lat * 1000) / 1000;
    features.push({
      type: 'Feature',
      properties: { axis: 'lat' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [minLon, rounded],
          [maxLon, rounded],
        ],
      },
    });
  }

  return { type: 'FeatureCollection', features };
}

function buildAreaOfOperationsGeoJson(): {
  readonly type: 'FeatureCollection';
  readonly features: PolygonFeature[];
} {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { name: 'AO ALPHA' },
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [-105.13, 39.66],
              [-104.87, 39.66],
              [-104.87, 39.82],
              [-105.13, 39.82],
              [-105.13, 39.66],
            ],
          ],
        },
      },
    ],
  };
}

function buildOfflineStyle(surfaceConfig: SurfaceConfig): StyleSpecification {
  return {
    version: 8,
    sources: {
      'tactical-grid': {
        type: 'geojson',
        data: buildSyntheticGridGeoJson(),
      },
      'tactical-ao': {
        type: 'geojson',
        data: buildAreaOfOperationsGeoJson(),
      },
      'tactical-units': {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
    },
    layers: [
      {
        id: 'tactical-bg',
        type: 'background',
        paint: {
          'background-color': surfaceConfig.background,
        },
      },
      {
        id: 'tactical-grid-lines',
        type: 'line',
        source: 'tactical-grid',
        paint: {
          'line-color': surfaceConfig.gridColor,
          'line-width': 1,
          'line-opacity': 0.85,
        },
      },
      {
        id: 'tactical-ao-fill',
        type: 'fill',
        source: 'tactical-ao',
        paint: {
          'fill-color': surfaceConfig.aoFill,
        },
      },
      {
        id: 'tactical-ao-outline',
        type: 'line',
        source: 'tactical-ao',
        paint: {
          'line-color': surfaceConfig.aoStroke,
          'line-width': 1.5,
          'line-dasharray': [4, 3],
        },
      },
      {
        id: 'tactical-unit-anchors',
        type: 'circle',
        source: 'tactical-units',
        paint: {
          'circle-radius': 3,
          'circle-color': '#38bdf8',
          'circle-stroke-color': surfaceConfig.background,
          'circle-stroke-width': 1.5,
          'circle-opacity': 0.9,
        },
      },
      {
        id: 'tactical-unit-symbols',
        type: 'symbol',
        source: 'tactical-units',
        layout: {
          'icon-image': ['get', 'imageId'],
          'icon-anchor': 'center',
          'icon-offset': ['get', 'iconOffset'],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      },
    ],
  };
}

export function MapLibreDemo({
  theme,
  themeMode,
  surface,
  onSelectMilStd,
  onSelectCot,
}: MapLibreDemoProps): ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const loadedRef = useRef(false);
  const initialSurfaceRef = useRef<DisplaySurface>(surface);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [mapLoaded, setMapLoaded] = useState(false);
  const [registeredCount, setRegisteredCount] = useState(0);
  const [registeredTheme, setRegisteredTheme] = useState<ThemeName>(theme);
  const [registeredOffsets, setRegisteredOffsets] = useState<
    Readonly<Record<string, MapLibreIconOffset>>
  >({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Mount MapLibre GL once with an inline 100% offline vector style.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    let disposed = false;
    loadedRef.current = false;
    setMapLoaded(false);
    setStatus('loading');
    setErrorMessage(null);

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: buildOfflineStyle(SURFACE_BY_ID[initialSurfaceRef.current]),
        center: [-105.0, 39.74],
        zoom: 10.4,
        attributionControl: false,
      });
    } catch (error) {
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : String(error));
      return;
    }

    mapRef.current = map;

    map.on('load', () => {
      if (disposed) return;
      loadedRef.current = true;
      setMapLoaded(true);
    });

    map.on('error', (event: ErrorEvent) => {
      if (disposed) return;
      const err = event.error;
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'MapLibre GL error');
    });

    return () => {
      disposed = true;
      loadedRef.current = false;
      mapRef.current = null;
      map.remove();
    };
  }, []);

  // Register or update all 13 tactical symbols via addMilStdImage & computeMapLibreIconOffset whenever map loads or theme changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !loadedRef.current) {
      return;
    }

    let cancelled = false;

    async function syncImages(): Promise<void> {
      const activeMap = mapRef.current;
      if (!activeMap || !loadedRef.current) {
        return;
      }

      const features: PointFeature[] = [];
      const nextOffsets: Record<string, MapLibreIconOffset> = {};
      let count = 0;

      for (const marker of DEMO_MARKERS) {
        const symbolInput =
          marker.kind === 'cot'
            ? renderCotSymbol(marker.cotType, {
                theme,
                themeMode: 'resolved',
                size: 48,
                registry: allRegistry,
              })
            : marker.sidc;
        const result = await addMilStdImage(activeMap, marker.imageId, symbolInput, {
          theme,
          size: 48,
          registry: allRegistry,
          overwrite: true,
        });
        if (cancelled) {
          return;
        }
        const computedOffset = computeMapLibreIconOffset(
          result.rendered.width,
          result.rendered.height,
          result.rendered.anchor,
        );
        nextOffsets[marker.imageId] = computedOffset;
        count += 1;
        features.push({
          type: 'Feature',
          properties: {
            imageId: marker.imageId,
            code: marker.kind === 'cot' ? marker.cotType : marker.sidc,
            label: marker.label,
            iconOffset: [computedOffset[0], computedOffset[1]],
          },
          geometry: {
            type: 'Point',
            coordinates: [marker.coordinates[0], marker.coordinates[1]],
          },
        });
      }

      if (cancelled) {
        return;
      }

      const source = activeMap.getSource('tactical-units') as GeoJSONSource | undefined;
      source?.setData({
        type: 'FeatureCollection',
        features,
      });
      activeMap.triggerRepaint();

      setRegisteredCount(count);
      setRegisteredOffsets(nextOffsets);
      setRegisteredTheme(theme);
      setStatus('ready');
    }

    void syncImages().catch((error) => {
      if (cancelled) return;
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : String(error));
    });

    return () => {
      cancelled = true;
    };
  }, [mapLoaded, theme]);

  // Synchronize the offline map's background & grid paint properties with the active DisplaySurface.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !loadedRef.current) {
      return;
    }

    const config = SURFACE_BY_ID[surface];
    if (map.getLayer('tactical-bg')) {
      map.setPaintProperty('tactical-bg', 'background-color', config.background);
    }
    if (map.getLayer('tactical-grid-lines')) {
      map.setPaintProperty('tactical-grid-lines', 'line-color', config.gridColor);
    }
    if (map.getLayer('tactical-ao-fill')) {
      map.setPaintProperty('tactical-ao-fill', 'fill-color', config.aoFill);
    }
    if (map.getLayer('tactical-ao-outline')) {
      map.setPaintProperty('tactical-ao-outline', 'line-color', config.aoStroke);
    }
    if (map.getLayer('tactical-unit-anchors')) {
      map.setPaintProperty('tactical-unit-anchors', 'circle-stroke-color', config.background);
    }
    map.triggerRepaint();
  }, [mapLoaded, surface]);

  return (
    <section
      id="maplibre-demo"
      className="panel"
      aria-labelledby="maplibre-heading"
      data-testid="maplibre-demo"
      data-maplibre-status={status}
      data-registered-images={String(registeredCount)}
      data-maplibre-theme={registeredTheme}
    >
      <div className="panel-header">
        <div>
          <h2 id="maplibre-heading">Offline-Safe MapLibre GL Smoke Demo</h2>
          <p className="panel-subtitle">
            Real <code>maplibre-gl</code> canvas running on an inline synthetic GeoJSON tactical
            grid (zero external tiles or API keys). All {DEMO_MARKERS.length} markers — including
            unframed Point Control Measures (<code>25</code>) plus Space (<code>05</code>),
            Activities (<code>40</code>), and Cyberspace (<code>60</code>) — are rasterized via{' '}
            <code>addMilStdImage</code> and anchored via <code>computeMapLibreIconOffset()</code>{' '}
            (cyan dots mark exact coordinates for <code>bottom-tip</code> vs <code>center</code>{' '}
            alignment).
          </p>
        </div>

        <div className="maplibre-badges">
          <span
            className={`status-badge${status === 'ready' ? ' status-badge--ok' : status === 'error' ? ' status-badge--error' : ''}`}
            data-testid="maplibre-status-badge"
          >
            MapLibre: <strong>{status}</strong>
          </span>
          <span className="status-badge" data-testid="maplibre-registered-badge">
            Images: <strong>{registeredCount}</strong> / {DEMO_MARKERS.length}
          </span>
          <span className="status-badge">
            Theme: <strong>{registeredTheme}</strong>
          </span>
        </div>
      </div>

      {errorMessage ? (
        <div className="validation-box validation-box--error" role="alert">
          <strong>MapLibre GL Error:</strong> {errorMessage}
        </div>
      ) : null}

      <div className="maplibre-layout">
        <div
          ref={containerRef}
          className="maplibre-canvas-host"
          data-testid="maplibre-canvas-host"
          data-surface={surface}
        />

        <div className="maplibre-legend">
          <h3>Registered Map Symbols ({DEMO_MARKERS.length})</h3>
          <p className="legend-hint">
            Rasterized in resolved mode for WebGL textures with dark-map halos. Click any item to
            load into Composer.
          </p>
          <ul className="legend-list" data-testid="maplibre-legend-list">
            {DEMO_MARKERS.map((marker) => {
              const offset = registeredOffsets[marker.imageId];
              const code = marker.kind === 'cot' ? marker.cotType : marker.sidc;
              return (
                <li key={marker.imageId}>
                  <button
                    type="button"
                    className="legend-item"
                    data-surface={surface}
                    data-testid={`maplibre-legend-${marker.imageId}`}
                    data-anchor-mode={marker.anchorMode}
                    data-icon-offset-x={offset !== undefined ? String(offset[0]) : undefined}
                    data-icon-offset-y={offset !== undefined ? String(offset[1]) : undefined}
                    onClick={() => {
                      if (marker.kind === 'cot') {
                        onSelectCot(marker.cotType, marker.label);
                      } else {
                        onSelectMilStd(marker.sidc, marker.label);
                      }
                    }}
                  >
                    <span className="legend-item__icon" data-surface={surface}>
                      {marker.kind === 'cot' ? (
                        <CotSymbol
                          cotType={marker.cotType}
                          size={36}
                          theme={theme}
                          themeMode={themeMode}
                          idPrefix={`map-${marker.imageId}`}
                          registry={allRegistry}
                        />
                      ) : (
                        <TacSymbol
                          sidc={marker.sidc}
                          size={36}
                          theme={theme}
                          themeMode={themeMode}
                          idPrefix={`map-${marker.imageId}`}
                          registry={allRegistry}
                        />
                      )}
                    </span>
                    <span className="legend-item__text">
                      <span className="legend-item__name">{marker.label}</span>
                      <span className="legend-item__meta">
                        <code>{code}</code> · {marker.role}
                      </span>
                      <span className="legend-item__anchor">
                        Anchor: <code>{marker.anchorMode}</code>
                        {offset !== undefined ? ` · offset [${offset[0]}, ${offset[1]}]` : ''}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
