import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER: [number, number] = [41.0082, 28.9784];

interface LocationPickerMapProps {
  latitude: string;
  longitude: string;
  onChange: (latitude: number, longitude: number) => void;
}

function parseCoordinate(value: string): number | null {
  if (value.trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onPick(
        Number(event.latlng.lat.toFixed(6)),
        Number(event.latlng.lng.toFixed(6)),
      );
    },
  });

  return null;
}

function Recenter({ position }: { position: [number, number] | null }) {
  const map = useMap();

  useEffect(() => {
    if (position) map.setView(position, map.getZoom(), { animate: true });
  }, [map, position]);

  return null;
}

export function LocationPickerMap({ latitude, longitude, onChange }: LocationPickerMapProps) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  const position = useMemo<[number, number] | null>(() => {
    if (lat === null || lng === null) return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    return [lat, lng];
  }, [lat, lng]);

  const markerIcon = useMemo(
    () =>
      L.divIcon({
        className: '',
        html: '<div style="width:22px;height:22px;border-radius:9999px;background:#dc2626;border:3px solid #fff;box-shadow:0 2px 8px rgba(15,23,42,0.35);transform:translate(-50%,-50%)"></div>',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    [],
  );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <MapContainer
        center={position ?? DEFAULT_CENTER}
        zoom={13}
        style={{ height: 300, width: '100%' }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={onChange} />
        {position && <Marker position={position} icon={markerIcon} />}
        <Recenter position={position} />
      </MapContainer>
    </div>
  );
}
