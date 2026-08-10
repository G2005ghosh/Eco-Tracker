import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for Leaflet default marker icons in React bundling
import markerIconPng from 'leaflet/dist/images/marker-icon.png';
import markerShadowPng from 'leaflet/dist/images/marker-shadow.png';

const customIcon = L.icon({
  iconUrl: markerIconPng,
  shadowUrl: markerShadowPng,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// Component to handle user click events on the map
function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng);
    },
  });
  return null;
}

const MapView = ({ issues, onMapClick, selectedLocation }) => {
  const defaultCenter = [17.3850, 78.4867]; // Default coordinates (e.g., Hyderabad)

  return (
    <MapContainer center={defaultCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      
      <MapClickHandler onMapClick={onMapClick} />

      {/* Render all reported issue pins */}
      {issues.map((issue) => (
        <Marker key={issue.id} position={[issue.latitude, issue.longitude]} icon={customIcon}>
          <Popup>
            <div style={{ padding: '0.2rem' }}>
              <h4 style={{ margin: '0 0 0.3rem 0' }}>{issue.title}</h4>
              <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.85rem' }}>{issue.description}</p>
              <span
                style={{
                  padding: '0.2rem 0.5rem',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '0.75rem',
                  backgroundColor: issue.status === 'Open' ? '#ef4444' : '#10b981',
                }}
              >
                {issue.status}
              </span>
            </div>
          </Popup>
        </Marker>
      ))}

      {/* Render temporary pin when clicking to report */}
      {selectedLocation && (
        <Marker position={[selectedLocation.lat, selectedLocation.lng]} icon={customIcon}>
          <Popup>New Issue Location</Popup>
        </Marker>
      )}
    </MapContainer>
  );
};

export default MapView;