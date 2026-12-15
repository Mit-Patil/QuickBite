import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MAP_CONFIG } from '../config/map';
import useAnimatedPosition from '../hooks/useAnimatedPosition';
import useRoadRoute from '../hooks/useRoadRoute';
import { remainingPath } from '../utils/geo';

const emojiIcon = (emoji) =>
  L.divIcon({
    html: `<span style="display:grid;place-items:center;width:34px;height:34px;font-size:19px;line-height:1;background:#fff;border:2px solid var(--color-accent, #f97316);border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.4)">${emoji}</span>`,
    className: '',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

const ICONS = {
  restaurant: emojiIcon('🍽️'),
  home: emojiIcon('🏠'),
  rider: emojiIcon('🏍️'),
};


function FitBounds({ points, fitKey }) {
  const map = useMap();
  const pointsRef = useRef(points);

  useEffect(() => {
    pointsRef.current = points;
  });

  useEffect(() => {
    if (pointsRef.current.length === 0) return;
    map.fitBounds(L.latLngBounds(pointsRef.current), { padding: [40, 40], maxZoom: 16 });
  }, [fitKey, map]);

  return null;
}

export default function TrackingMap({ restaurant, destination, rider, phase, height = '320px', className = '' }) {
  const animatedRider = useAnimatedPosition(rider);
  const target = phase === 'TO_RESTAURANT' ? restaurant : destination;

  const points = [restaurant, destination, rider]
    .filter(Boolean)
    .map((place) => [place.lat, place.lng]);
  const fitKey = `${phase ?? 'none'}:${rider ? 'rider' : 'no-rider'}`;

  const route = useRoadRoute(rider, target, fitKey);
  const roadPath = route
  ? remainingPath(route.path, animatedRider).map((point) => [point.lat, point.lng])
  : null;

  return (
    <MapContainer
      center={points[0] ?? MAP_CONFIG.defaultCenter}
      zoom={MAP_CONFIG.defaultZoom}
      style={{ height, width: '100%' }}
      className={className}
    >
      <TileLayer attribution={MAP_CONFIG.attribution} url={MAP_CONFIG.tileUrl} />
      <FitBounds points={points} fitKey={fitKey} />

      {restaurant && (
        <Marker position={[restaurant.lat, restaurant.lng]} icon={ICONS.restaurant}>
          <Tooltip>Restaurant</Tooltip>
        </Marker>
      )}
      {destination && (
        <Marker position={[destination.lat, destination.lng]} icon={ICONS.home}>
          <Tooltip>Delivery address</Tooltip>
        </Marker>
      )}
      {animatedRider && (
        <>
          <Marker position={[animatedRider.lat, animatedRider.lng]} icon={ICONS.rider}>
            <Tooltip>Delivery partner</Tooltip>
          </Marker>
          {target && (
            <Polyline
              key={roadPath ? 'road' : 'straight'}
              positions={roadPath ?? [[animatedRider.lat, animatedRider.lng], [target.lat, target.lng]]}
              pathOptions={roadPath ? { weight: 5 } : { dashArray: '6 8' }}
            />
          )}
        </>
      )}
    </MapContainer>
  );
}