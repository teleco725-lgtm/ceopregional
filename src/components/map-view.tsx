'use client';

import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import type { Alert } from '@/components/alert-context';
import { SOURCE_META, CATEGORY_LABELS } from '@/lib/alert-types';
import { DISASTER_TYPES } from '@/lib/alert-types';
import type { AlertCategory } from '@/lib/alert-types';
import { MapPin } from 'lucide-react';

// Viña del Mar centro
const VINA_CENTER: [number, number] = [-33.024, -71.555];
const VINA_ZOOM = 13;

// Crear iconos div con pin shape y color por tipo de catástrofe
// Las falsas se muestran en gris atenuado para distinguirlas
function makeIcon(color: string, isHigh: boolean, isFalse: boolean) {
  const pinColor = isFalse ? '#9ca3af' : color; // gris para falsas
  const opacity = isFalse ? '0.5' : '1';
  return L.divIcon({
    className: '',
    html: `
      <div class="${isHigh && !isFalse ? 'pulse-critical' : ''}" style="position:relative; opacity:${opacity};">
        <div class="disaster-pin" style="background:${pinColor}; ${isFalse ? 'filter: grayscale(0.8);' : ''}">
          <span style="display:block;">${isFalse ? '✕' : '●'}</span>
        </div>
      </div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
  });
}

// Helper para el flyTo - componente interno que usa useMap
function FlyToController({
  trigger,
  mapRef,
}: {
  trigger: [number, number] | null;
  mapRef: React.MutableRefObject<L.Map | null>;
}) {
  const map = mapRef.current;
  if (map && trigger) {
    // flyTo es imperativo - lo invocamos directamente
    map.flyTo(trigger, 15, { duration: 1.2 });
  }
  return null;
}

export function MapView({
  alerts,
  selectedId,
  onSelect,
  flyTo,
  mapRef,
}: {
  alerts: Alert[];
  selectedId?: string | null;
  onSelect?: (a: Alert) => void;
  flyTo?: [number, number] | null;
  mapRef: React.MutableRefObject<L.Map | null>;
}) {
  const typeColor = (cat: AlertCategory): string =>
    DISASTER_TYPES.find((t) => t.id === cat)?.color ?? '#475569';

  return (
    <MapContainer
      center={VINA_CENTER}
      zoom={VINA_ZOOM}
      scrollWheelZoom
      style={{ height: '100%', width: '100%' }}
      ref={(m) => {
        if (m) mapRef.current = m;
      }}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FlyToController trigger={flyTo ?? null} mapRef={mapRef} />

      {alerts.map((a, i) => {
        const isHigh = a.severity === 'EMERGENCIA' || a.severity === 'CATASTROFE';
        const isFalse = a.verificationStatus === 'false';
        const color = typeColor(a.category);
        return (
          <Marker
            key={a.externalId + a.source + i}
            position={[a.latitude, a.longitude]}
            icon={makeIcon(color, isHigh, isFalse)}
            eventHandlers={{
              click: () => onSelect?.(a),
            }}
          >
            <Popup>
              <div className="min-w-[200px] max-w-[260px]">
                <p className="text-xs font-semibold text-teal-700">
                  {SOURCE_META[a.source as keyof typeof SOURCE_META]?.label ?? a.source}
                </p>
                <p className="text-sm font-bold text-slate-900">{a.title}</p>
                <p className="mt-1 text-[11px] text-slate-600">{a.description}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  <span className="rounded-full px-1.5 py-0.5 text-[10px] text-white" style={{ background: color }}>
                    {CATEGORY_LABELS[a.category]}
                  </span>
                  {a.sector && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700">
                      <MapPin className="h-2.5 w-2.5" /> {a.sector}
                    </span>
                  )}
                  {a.tideLevel && (
                    <span className="rounded-full bg-cyan-600 px-1.5 py-0.5 text-[10px] text-white">
                      Marea {a.tideLevel.toLowerCase()}
                    </span>
                  )}
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}

      {alerts
        .filter((a) => a.severity === 'EMERGENCIA' || a.severity === 'CATASTROFE')
        .map((a, i) => (
          <Circle
            key={`c-${a.externalId}-${i}`}
            center={[a.latitude, a.longitude]}
            radius={800}
            pathOptions={{
              color: typeColor(a.category),
              fillColor: typeColor(a.category),
              fillOpacity: 0.12,
              weight: 1.5,
              dashArray: '6 4',
            }}
          />
        ))}
    </MapContainer>
  );
}
