import React, { useState, useEffect, useCallback } from 'react';
import {
  Navigation,
  RefreshCw,
  MapPin,
  Info,
  Radio,
} from 'lucide-react';
import './LocationTracker.css';

export default function LocationTracker() {
  const [coordinates, setCoordinates] = useState({ latitude: null, longitude: null });
  const [statusText, setStatusText] = useState('Initializing GPS tracking...');
  const [isTracking, setIsTracking] = useState(false);

  const updateBackendLocation = useCallback(async (lat, lon) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      await fetch(`http://localhost:8080/api/rider/location?latitude=${lat}&longitude=${lon}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
    } catch (err) {
      console.error("Failed to update telemetry location:", err);
    }
  }, []);

  // Function to capture live coordinates
  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setStatusText('Geolocation is not supported by your browser.');
      return;
    }

    setIsTracking(true);
    setStatusText('Fetching active satellite locks...');

    // watchPosition will dynamically update if rider moves on road
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lon = position.coords.longitude.toFixed(6);
        setCoordinates({
          latitude: lat,
          longitude: lon
        });
        setStatusText('Live Core Tracking Active');
        updateBackendLocation(lat, lon);
      },
      (error) => {
        setIsTracking(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setStatusText('Permission denied. Please enable GPS location.');
            break;
          case error.POSITION_UNAVAILABLE:
            setStatusText('Position network unavailable.');
            break;
          case error.TIMEOUT:
            setStatusText('Location request timed out.');
            break;
          default:
            setStatusText('Unknown tracking error occurred.');
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );

    return watchId;
  }, [updateBackendLocation]);

  useEffect(() => {
    const watchId = startTracking();

    // Cleanup tracing when switching components
    return () => {
      if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
    };
  }, [startTracking]);

  return (
    <section className="location-tracking-card" aria-label="Live GPS Tracking">
      <div className="tracker-mustard-accent" aria-hidden="true" />

      <div className="tracker-header">
        <div className="tracker-title-group">
          <span className="tracker-icon-badge" aria-hidden="true">
            <Navigation size={18} />
          </span>
          <div>
            <div className="tracker-title-row">
              <span className="tracker-heading-label">Live GPS Tracking</span>
              <span className={`tracker-status-pill ${isTracking ? 'is-online' : 'is-offline'}`}>
                <span className={`pulse-dot ${isTracking ? 'online' : 'offline'}`} aria-hidden="true" />
                <span>{isTracking ? 'Online' : 'Offline'}</span>
              </span>
            </div>
            <p className="status-label">{statusText}</p>
          </div>
        </div>

        <button type="button" className="refresh-gps-btn" onClick={startTracking}>
          <RefreshCw size={14} aria-hidden="true" />
          <span>Recalibrate GPS</span>
        </button>
      </div>

      <div className="coordinates-data-grid">
        <div className="coord-data-box">
          <div className="coord-label-row">
            <MapPin size={14} aria-hidden="true" />
            <small>Latitude</small>
          </div>
          <h4>{coordinates.latitude ? `${coordinates.latitude}° N` : '---'}</h4>
        </div>

        <div className="coord-data-box">
          <div className="coord-label-row">
            <Radio size={14} aria-hidden="true" />
            <small>Longitude</small>
          </div>
          <h4>{coordinates.longitude ? `${coordinates.longitude}° E` : '---'}</h4>
        </div>
      </div>

      <div className="geo-fence-meta">
        <Info size={15} aria-hidden="true" />
        <span>
          Real-time rider location tracking automatically syncs your coordinates to match nearby farm pickups within your selected radius.
        </span>
      </div>
    </section>
  );
}
