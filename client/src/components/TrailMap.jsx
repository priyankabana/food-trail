import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

const INDIA_CENTER = [20.6, 78.9];

// Round numbered pins (1, 2, 3...) drawn with HTML instead of image files
function numberedPin(number, visited) {
  return L.divIcon({
    className: '',
    html: `<div class="map-pin ${visited ? 'map-pin-visited' : ''}">${number}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}
const newPlacePin = L.divIcon({
  className: '',
  html: '<div class="map-pin map-pin-new">+</div>',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

// Zooms the map so every stop is visible. Runs only when the places really change.
function FitToStops({ points }) {
  const map = useMap();
  const pointsText = JSON.stringify(points);

  useEffect(() => {
    const list = JSON.parse(pointsText);
    if (list.length === 1) map.setView(list[0], 15);
    if (list.length > 1) map.fitBounds(list, { padding: [50, 50] });
  }, [map, pointsText]);
  return null;
}

// If the new place is outside the visible area, move the map to it
function ShowNewPlace({ location }) {
  const map = useMap();
  useEffect(() => {
    if (location && !map.getBounds().contains([location.lat, location.lng])) {
      map.setView([location.lat, location.lng], 15);
    }
  }, [map, location]);
  return null;
}

function TapToPick({ onPick }) {
  useMapEvents({
    click(event) {
      if (onPick) onPick({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
}

export default function TrailMap({ stops, previousRoute, newLocation, onPick }) {
  const route = stops.map((stop) => [stop.lat, stop.lng]);

  return (
    <div className="map-wrapper">
      {onPick && <p className="map-hint">Tap the map to set the place’s location</p>}
      <MapContainer center={INDIA_CENTER} zoom={5} className={`map ${onPick ? 'map-picking' : ''}`}>
        {/* OpenStreetMap's rules ask websites to say who they are, so map images send our site's
            address (only the domain, never the page) */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          referrerPolicy="strict-origin-when-cross-origin"
        />
        {/* The order before "Plan best route", as a grey dashed line */}
        {previousRoute && (
          <Polyline
            positions={previousRoute}
            pathOptions={{ color: '#9c8f84', weight: 3, dashArray: '6 8' }}
          />
        )}
        <Polyline positions={route} pathOptions={{ color: '#e4572e', weight: 4 }} />

        {stops.map((stop, index) => (
          <Marker key={stop._id} position={[stop.lat, stop.lng]} icon={numberedPin(index + 1, stop.visited)}>
            <Tooltip>
              {index + 1}. {stop.name}
            </Tooltip>
          </Marker>
        ))}
        {newLocation && <Marker position={[newLocation.lat, newLocation.lng]} icon={newPlacePin} />}

        <FitToStops points={route} />
        <ShowNewPlace location={newLocation} />
        <TapToPick onPick={onPick} />
      </MapContainer>
    </div>
  );
}
