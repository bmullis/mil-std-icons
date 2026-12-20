import type { ThemeMode, ThemeName } from '@mil-std-icons/core';
import { addMilStdImage } from '@mil-std-icons/core/maplibre';
import { CotSymbol } from '@mil-std-icons/react';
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
  coreRegistry,
  type DisplaySurface,
  SURFACE_BY_ID,
  type SurfaceConfig,
} from '../catalog-data.js';

setWorkerUrl(maplibreWorkerUrl);

export interface MapLibreDemoProps {
  readonly theme: ThemeName;
  readonly themeMode: ThemeMode;
  readonly surface: DisplaySurface;
  readonly onSelectCot: (cotType: string, label: string) => void;
}

interface DemoMarkerSpec {
  readonly imageId: string;
  readonly cotType: string;
  readonly label: string;
  readonly role: string;
  readonly coordinates: readonly [number, number];
}

const DEMO_MARKERS: readonly DemoMarkerSpec[] = [
  {
    imageId: 'msi-friend-infantry',
    cotType: 'a-f-G-U-C-I',
    label: 'Friendly Infantry',
    role: 'Atom · Friend',
    coordinates: [-105.08, 39.77],
  },
  {
    imageId: 'msi-hostile-uav',
    cotType: 'a-h-A-M-F-Q',
    label: 'Hostile UAV / Drone',
    role: 'Atom · Hostile',
    coordinates: [-104.92, 39.78],
  },
  {
    imageId: 'msi-neutral-sea',
    cotType: 'a-n-S',
    label: 'Neutral Sea Surface',
    role: 'Atom · Neutral',
    coordinates: [-104.94, 39.71],
  },
  {
    imageId: 'msi-unknown-ground',
    cotType: 'a-u-G',
    label: 'Unknown Ground',
    role: 'Atom · Unknown',
    coordinates: [-105.07, 39.7],
  },
  {
    imageId: 'msi-cot-alert',
    cotType: 'b-a-o-tbl',
    label: '911 / Emergency Alert',
    role: 'CoT Marker · Alert',
    coordinates: [-104.99, 39.75],
  },
  {
    imageId: 'msi-cot-waypoint',
    cotType: 'b-m-p-w',
    label: 'Waypoint',
    role: 'CoT Marker · Waypoint',
    coordinates: [-105.03, 39.73],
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
    readonly cotType: string;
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
        zoom: 10.6,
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

  // Register or update all 6 tactical symbols via addMilStdImage whenever the map loads or theme changes.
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
      let count = 0;

      for (const marker of DEMO_MARKERS) {
        const result = await addMilStdImage(
          activeMap,
          marker.imageId,
          { cotType: marker.cotType },
          {
            theme,
            size: 48,
            registry: coreRegistry,
            overwrite: true,
          },
        );
        if (cancelled) {
          return;
        }
        count += 1;
        features.push({
          type: 'Feature',
          properties: {
            imageId: marker.imageId,
            cotType: marker.cotType,
            label: marker.label,
            iconOffset: [result.iconOffset[0], result.iconOffset[1]],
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
            grid (zero external tiles or API keys). All 6 markers are rasterized and registered via{' '}
            <code>addMilStdImage</code> from <code>@mil-std-icons/core/maplibre</code> with live
            theme re-registration (<code>overwrite: true</code>).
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
          <h3>Registered Map Symbols</h3>
          <p className="legend-hint">
            Rasterized in resolved mode for WebGL textures. Click any item to load into Composer.
          </p>
          <ul className="legend-list">
            {DEMO_MARKERS.map((marker) => (
              <li key={marker.imageId}>
                <button
                  type="button"
                  className="legend-item"
                  data-surface={surface}
                  onClick={() => onSelectCot(marker.cotType, marker.label)}
                >
                  <span className="legend-item__icon" data-surface={surface}>
                    <CotSymbol
                      cotType={marker.cotType}
                      size={36}
                      theme={theme}
                      themeMode={themeMode}
                      registry={coreRegistry}
                    />
                  </span>
                  <span className="legend-item__text">
                    <span className="legend-item__name">{marker.label}</span>
                    <span className="legend-item__meta">
                      <code>{marker.cotType}</code> · {marker.role}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
