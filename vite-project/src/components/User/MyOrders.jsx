import React, { useState, useEffect } from 'react';
import {
  Package,
  Calendar,
  MapPin,
  Sprout,
  Truck,
  CheckCircle2,
  Clock,
  Navigation,
  Loader2,
  User,
} from 'lucide-react';
import { motion as Motion, MotionConfig } from 'motion/react';
import './MarketFeed.css';

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:8080/api/public/orders', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setOrders(data);
      }
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 4000);
    return () => clearInterval(interval);
  }, []);

  const getStatusDetails = (status) => {
    switch (status) {
      case 'PENDING':
        return {
          text: 'Searching for Rider',
          badgeClass: 'status-pending',
          Icon: Clock,
        };
      case 'ACCEPTED':
        return {
          text: 'Rider Assigned',
          badgeClass: 'status-accepted',
          Icon: Truck,
        };
      case 'PICKED_UP':
        return {
          text: 'Picked Up',
          badgeClass: 'status-picked-up',
          Icon: Navigation,
        };
      case 'DELIVERED':
        return {
          text: 'Successfully Delivered',
          badgeClass: 'status-delivered',
          Icon: CheckCircle2,
        };
      default:
        return {
          text: status,
          badgeClass: 'status-default',
          Icon: Package,
        };
    }
  };

  if (loading) {
    return (
      <div className="user-orders-page">
        <div className="user-market-state-card">
          <Loader2 size={28} className="user-market-spin" aria-hidden="true" />
          <p>Loading order history...</p>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="user-orders-page">
        <Motion.header
          className="user-orders-header"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          <div className="user-market-badge">
            <Package size={14} aria-hidden="true" />
            <span>Order Updates</span>
          </div>
          <h2>My Orders</h2>
          <p>Track your fresh harvest deliveries.</p>
        </Motion.header>

        {orders.length === 0 ? (
          <Motion.div
            className="user-market-state-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <div className="user-market-empty-icon" aria-hidden="true">
              <Sprout size={26} />
            </div>
            <p>No orders placed yet. Start by checking out crops!</p>
          </Motion.div>
        ) : (
          <div className="user-orders-list">
            {orders.map((order, idx) => {
              const statusInfo = getStatusDetails(order.status);
              const StatusIcon = statusInfo.Icon;
              const dateStr = order.createdAt
                ? new Date(order.createdAt).toLocaleDateString(undefined, {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
                : 'Today';

              return (
                <Motion.article
                  key={order.id}
                  className="user-order-card"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, delay: Math.min(idx * 0.04, 0.2), ease: 'easeOut' }}
                  whileHover={{ y: -2 }}
                >
                  <div className="user-order-top">
                    <div className="user-order-id-group">
                      <span className="user-order-id">ORD-{order.id}</span>
                      <span className="user-order-date">
                        <Calendar size={13} aria-hidden="true" />
                        <span>{dateStr}</span>
                      </span>
                    </div>

                    <span className={`user-order-status-badge ${statusInfo.badgeClass}`}>
                      <StatusIcon size={14} aria-hidden="true" />
                      <span>{statusInfo.text}</span>
                    </span>
                  </div>

                  <div className="user-order-body">
                    <div className="user-order-main">
                      <h4>{order.itemName}</h4>

                      <div className="user-order-meta-pills">
                        <span className="user-order-meta-pill">
                          <User size={13} aria-hidden="true" />
                          <span>Farmer: {order.farmerName}</span>
                        </span>
                        <span className="user-order-meta-pill">
                          <MapPin size={13} aria-hidden="true" />
                          <span>{order.farmerLocation}</span>
                        </span>
                      </div>

                      {order.riderName && (
                        <div className="user-order-rider-pill">
                          <Truck size={14} aria-hidden="true" />
                          <span>Rider Assigned: {order.riderName}</span>
                        </div>
                      )}
                    </div>

                    <div className="user-order-summary-side">
                      <div className="user-order-stat">
                        <span>Quantity</span>
                        <strong>{order.weight} Kg</strong>
                      </div>
                      <div className="user-order-stat is-total">
                        <span>Total Amount</span>
                        <strong>₹{order.totalAmount}</strong>
                      </div>
                    </div>
                  </div>
                </Motion.article>
              );
            })}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
