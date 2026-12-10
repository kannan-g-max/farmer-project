import React from 'react';
import {
  Package,
  MapPin,
  Navigation,
  ArrowRight,
  CheckCircle2,
  Scale,
  Route,
  Store,
  UserCheck,
} from 'lucide-react';
import './GigCart.css';

export default function GigCard({ gig, isActive, onRefresh }) {

  const handleAccept = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`http://localhost:8080/api/orders/${gig.id}/accept`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        alert(`Gig ORD-${gig.id} accepted successfully! Moving to active track.`);
        if (onRefresh) onRefresh();
      } else {
        const err = await response.json().catch(() => ({}));
        alert(err.message || 'Failed to accept gig');
      }
    } catch (error) {
      console.error(error);
      alert('Network error while accepting gig');
    }
  };

  const handleDeliver = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`http://localhost:8080/api/orders/${gig.id}/deliver`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        alert(`Order ORD-${gig.id} marked as delivered successfully!`);
        if (onRefresh) onRefresh();
      } else {
        const err = await response.json().catch(() => ({}));
        alert(err.message || 'Failed to deliver order');
      }
    } catch (error) {
      console.error(error);
      alert('Network error while delivering order');
    }
  };

  const handlePickUp = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`http://localhost:8080/api/orders/${gig.id}/pickup`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        alert(`Order ORD-${gig.id} marked as picked up successfully!`);
        if (onRefresh) onRefresh();
      } else {
        const err = await response.json().catch(() => ({}));
        alert(err.message || 'Failed to mark picked up');
      }
    } catch (error) {
      console.error(error);
      alert('Network error while marking picked up');
    }
  };

  const openGoogleMaps = (lat, lon) => {
    if (lat === null || lat === undefined || lat === '' || lon === null || lon === undefined || lon === '') {
      alert("Coordinates not available for this location.");
      return;
    }

    const latitude = Number(lat);
    const longitude = Number(lon);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      alert("Coordinates not available for this location.");
      return;
    }

    const destination = `${latitude},${longitude}`;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const getTagColor = () => {
    if (!isActive) return '#C0391B';
    if (gig.status === 'ACCEPTED') return '#F2C14E';
    if (gig.status === 'PICKED_UP') return '#3F6E31';
    return '#C0391B';
  };

  const tagColor = getTagColor();
  const isMustardTag = tagColor === '#F2C14E';

  return (
    <article className={`gig-professional-card ${isActive ? 'is-active-gig' : ''}`}>
      {/* LEFT SECTION – Order Information */}
      <div className="gig-card-left">
        <div className="gig-left-top">
          <div
            className="gig-id-tag"
            style={{
              background: tagColor,
              color: isMustardTag ? '#2B1A12' : '#FFF8F0'
            }}
          >
            ORD-{gig.id}
          </div>

          {isActive && (
            <span className={`gig-active-status-pill ${gig.status === 'ACCEPTED' ? 'is-accepted' : 'is-picked-up'}`}>
              {gig.status === 'ACCEPTED' ? 'Accepted' : 'Picked Up'}
            </span>
          )}
        </div>

        <div className="gig-weight-indicator">
          <span className="gig-meta-eyebrow">
            <Scale size={12} aria-hidden="true" />
            <span>Payload Weight</span>
          </span>
          <strong>{gig.weight} KG</strong>
        </div>

        {gig.distanceToRider !== undefined && gig.distanceToRider !== null && (
          <div className="gig-distance-chip">
            <Route size={13} aria-hidden="true" />
            <span>
              <strong>{Number(gig.distanceToRider).toFixed(1)} km</strong> away
            </span>
          </div>
        )}
      </div>

      {/* CENTER SECTION – Vertical Delivery Timeline */}
      <div className="gig-card-center-route">
        <div className="route-node pickup">
          <div className="route-marker-col">
            <span className="dot dot-pickup" aria-hidden="true">
              <Store size={12} />
            </span>
            <span className="route-line-connector" aria-hidden="true" />
          </div>
          <div className="node-details">
            <small>PICKUP FROM FARMER</small>
            <h5>
              {gig.farmerName}
              <span> ({gig.farmerLocation || 'Location pending'})</span>
            </h5>
            {isActive && (
              <button
                type="button"
                className="gig-nav-btn"
                onClick={() => openGoogleMaps(gig.farmerLatitude, gig.farmerLongitude)}
              >
                <Navigation size={12} aria-hidden="true" />
                <span>Navigate to Pickup</span>
              </button>
            )}
          </div>
        </div>

        <div className="route-node drop">
          <div className="route-marker-col">
            <span className="dot dot-drop" aria-hidden="true">
              <MapPin size={12} />
            </span>
          </div>
          <div className="node-details">
            <small>DROP TO BUYER</small>
            <h5>
              {gig.buyerName}
              <span> ({gig.buyerLocation || 'Location pending'})</span>
            </h5>
            {isActive && (
              <button
                type="button"
                className="gig-nav-btn is-drop"
                onClick={() => openGoogleMaps(gig.buyerLatitude, gig.buyerLongitude)}
              >
                <Navigation size={12} aria-hidden="true" />
                <span>Navigate to Drop</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT SECTION – Payment & Actions */}
      <div className="gig-card-right-actions">
        <div className="payout-block">
          <span className="payout-caption">Delivery Payout</span>
          <div className="payout-value-row">
            <span className="currency-label">+ ₹</span>
            <span className="payout-amount">{Math.round(gig.deliveryPayout || 50)}</span>
          </div>
        </div>

        <div className="item-badge">
          <Package size={14} aria-hidden="true" />
          <span>{gig.itemName}</span>
        </div>

        {isActive ? (
          gig.status === 'ACCEPTED' ? (
            <button
              type="button"
              className="accept-gig-btn is-pickup"
              onClick={handlePickUp}
            >
              <Package size={16} aria-hidden="true" />
              <span>Mark Picked Up</span>
            </button>
          ) : (
            <button
              type="button"
              className="accept-gig-btn is-deliver"
              onClick={handleDeliver}
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>Mark Delivered</span>
            </button>
          )
        ) : (
          <button
            type="button"
            className="accept-gig-btn is-accept"
            onClick={handleAccept}
          >
            <UserCheck size={16} aria-hidden="true" />
            <span>Accept Job</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  );
}
