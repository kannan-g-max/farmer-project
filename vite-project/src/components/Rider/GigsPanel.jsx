import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  SlidersHorizontal,
  Weight,
  Radar,
  Zap,
  Truck,
  PackageSearch,
  Loader2,
} from 'lucide-react';
import GigCard from './GigCard';
import LocationTracker from './LocationTracker';
import './GigsPanel.css';

export default function GigsPanel() {
  const [maxWeight, setMaxWeight] = useState(36);
  const [maxDistance, setMaxDistance] = useState(50);
  const [availableGigs, setAvailableGigs] = useState([]);
  const [activeGigs, setActiveGigs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchGigs = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const availableResponse = await fetch('http://localhost:8080/api/rider/gigs', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (availableResponse.ok) {
        const data = await availableResponse.json();
        setAvailableGigs(data);
      }

      const activeResponse = await fetch('http://localhost:8080/api/rider/gigs/active', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (activeResponse.ok) {
        const data = await activeResponse.json();
        setActiveGigs(data);
      }
    } catch (error) {
      console.error('Failed to fetch gigs:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGigs();
    const interval = setInterval(fetchGigs, 4000);
    return () => clearInterval(interval);
  }, [fetchGigs]);

  const filteredGigs = useMemo(() => {
    return availableGigs.filter((gig) => {
      const withinWeight = gig.weight <= maxWeight;
      const distanceValue = Number(gig.distanceToRider);
      const withinDistance = !Number.isFinite(distanceValue) || distanceValue <= maxDistance;
      return withinWeight && withinDistance;
    });
  }, [availableGigs, maxWeight, maxDistance]);

  const weightSliderPercentage = Math.min(
    100,
    Math.max(0, ((maxWeight - 5) / (150 - 5)) * 100)
  );

  const distanceSliderPercentage = Math.min(
    100,
    Math.max(0, (maxDistance / 50) * 100)
  );

  return (
    <div className="gigs-container">
      <LocationTracker />

      {activeGigs.length > 0 && (
        <section className="active-gigs-section" aria-label="Active Deliveries">
          <div className="section-title-bar is-active-bar">
            <div className="section-title-left">
              <span className="section-title-icon is-mustard" aria-hidden="true">
                <Zap size={17} />
              </span>
              <h4>Active Deliveries</h4>
              <span className="section-count-pill is-mustard">{activeGigs.length}</span>
            </div>
            <span className="status-badge-live is-in-progress">
              <span className="status-live-dot is-mustard" aria-hidden="true" />
              <span>In Progress</span>
            </span>
          </div>

          <div className="gigs-grid">
            {activeGigs.map((gig) => (
              <GigCard key={gig.id} gig={gig} isActive={true} onRefresh={fetchGigs} />
            ))}
          </div>
        </section>
      )}

      <section className="filter-header-card professional-glass" aria-label="Smart Capacity and Distance Filter">
        <div className="filter-card-title-zone">
          <div className="filter-icon-badge" aria-hidden="true">
            <SlidersHorizontal size={20} />
          </div>
          <div>
            <h3>Smart Capacity &amp; Distance Filter</h3>
            <p>Set your load capacity and pickup radius to filter matching orders near you.</p>
          </div>
        </div>

        <div className="range-slider-wrapper">
          <div className="filter-control-block">
            <div className="slider-value-display-bar">
              <span className="control-label">
                <Weight size={15} aria-hidden="true" />
                <span>Carrying Capacity Limit</span>
              </span>
              <div className="weight-badge-glow">
                <span className="value-num">{maxWeight}</span>
                <span className="value-unit">KG</span>
              </div>
            </div>

            <div className="slider-interactive-track">
              <input
                type="range"
                min="5"
                max="150"
                value={maxWeight}
                onChange={(e) => setMaxWeight(Number(e.target.value))}
                className="weight-slider-premium"
                aria-label="Carrying Capacity Limit in KG"
                style={{
                  background: `linear-gradient(to right, #C0391B 0%, #C0391B ${weightSliderPercentage}%, #EADFD3 ${weightSliderPercentage}%, #EADFD3 100%)`
                }}
              />
            </div>

            <div className="slider-markers-professional">
              <div className="marker-tick active"><span>5 KG</span></div>
              <div className={`marker-tick ${maxWeight >= 50 ? 'active' : ''}`}><span>50 KG</span></div>
              <div className={`marker-tick ${maxWeight >= 100 ? 'active' : ''}`}><span>100 KG</span></div>
              <div className={`marker-tick ${maxWeight >= 150 ? 'active' : ''}`}><span>150 KG</span></div>
            </div>
          </div>

          <div className="filter-control-block distance-control-block">
            <div className="slider-value-display-bar">
              <span className="control-label">
                <Radar size={15} aria-hidden="true" />
                <span>Pickup Radius Limit</span>
              </span>
              <div className="weight-badge-glow distance-badge-glow">
                <span className="value-num">{maxDistance}</span>
                <span className="value-unit">KM</span>
              </div>
            </div>

            <div className="slider-interactive-track">
              <input
                type="range"
                min="1"
                max="50"
                value={maxDistance}
                onChange={(e) => setMaxDistance(Number(e.target.value))}
                className="weight-slider-premium distance-slider-premium"
                aria-label="Pickup Radius Limit in KM"
                style={{
                  background: `linear-gradient(to right, #D99B26 0%, #F2C14E ${distanceSliderPercentage}%, #EADFD3 ${distanceSliderPercentage}%, #EADFD3 100%)`
                }}
              />
            </div>

            <div className="slider-markers-professional">
              <div className={`marker-tick ${maxDistance >= 5 ? 'active' : ''}`}><span>5 KM</span></div>
              <div className={`marker-tick ${maxDistance >= 15 ? 'active' : ''}`}><span>15 KM</span></div>
              <div className={`marker-tick ${maxDistance >= 30 ? 'active' : ''}`}><span>30 KM</span></div>
              <div className={`marker-tick ${maxDistance >= 50 ? 'active' : ''}`}><span>50 KM</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="gigs-list-section" aria-label="Available Delivery Orders">
        <div className="section-title-bar">
          <div className="section-title-left">
            <span className="section-title-icon" aria-hidden="true">
              <Truck size={17} />
            </span>
            <h4>Available Delivery Orders</h4>
            <span className="section-count-pill">{filteredGigs.length}</span>
          </div>
          <span className="status-badge-live">
            <span className="status-live-dot" aria-hidden="true" />
            <span>Live Streams</span>
          </span>
        </div>

        {loading ? (
          <div className="no-gigs-fallback is-loading">
            <Loader2 size={28} className="gigs-spin-icon" aria-hidden="true" />
            <p>Loading available gigs near you...</p>
          </div>
        ) : filteredGigs.length === 0 ? (
          <div className="no-gigs-fallback">
            <div className="gigs-empty-icon" aria-hidden="true">
              <PackageSearch size={28} />
            </div>
            <h5>No Matching Delivery Orders</h5>
            <p>No orders found within your selected weight and pickup radius. Try increasing one of the limits.</p>
          </div>
        ) : (
          <div className="gigs-grid">
            {filteredGigs.map((gig) => (
              <GigCard key={gig.id} gig={gig} isActive={false} onRefresh={fetchGigs} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
