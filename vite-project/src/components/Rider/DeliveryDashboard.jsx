import React, { useState } from 'react';
import {
  ClipboardList,
  Wallet,
  LogOut,
  Bike,
  Menu,
  X,
  IndianRupee,
  ShieldCheck,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import GigsPanel from './GigsPanel';
import './DeliverDashboard.css';

export default function DeliveryDashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState('available');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    if (onLogout) onLogout();
  };

  return (
    <div className="rider-dashboard-layout">
      {/* MOBILE TOPBAR */}
      <header className="rider-mobile-topbar">
        <div className="rider-mobile-brand">
          <span className="rider-brand-badge" aria-hidden="true">
            <Bike size={19} strokeWidth={2.2} />
          </span>
          <span className="rider-brand-wordmark">
            Farmer<span>AGRI</span>
          </span>
          <span className="role-pill">RIDER</span>
        </div>

        <button
          type="button"
          className="rider-mobile-menu-btn"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      {mobileMenuOpen && (
        <div
          className="rider-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* LEFT SIDEBAR SECTION */}
      <aside
        className={`rider-sidebar ${mobileMenuOpen ? 'is-open' : ''}`}
        aria-label="Rider navigation"
      >
        <div className="rider-sidebar-glow" aria-hidden="true" />

        <div className="sidebar-brand-zone">
          <div className="rider-brand-lockup">
            <span className="rider-brand-badge" aria-hidden="true">
              <Bike size={23} strokeWidth={2.2} />
            </span>
            <div>
              <h2>
                Farmer<span>AGRI</span>
              </h2>
              <span className="role-pill">RIDER</span>
            </div>
          </div>
          <p className="rider-brand-tagline">Harvest Delivery Dispatch</p>
        </div>

        <nav className="sidebar-menu-links">
          <button
            type="button"
            className={`menu-item-btn ${activeTab === 'available' ? 'active-tab' : ''}`}
            onClick={() => handleSelectTab('available')}
            aria-current={activeTab === 'available' ? 'page' : undefined}
          >
            <span className="menu-icon-wrap" aria-hidden="true">
              <ClipboardList size={19} />
            </span>
            <span className="menu-item-label">Available Orders</span>
            {activeTab === 'available' && <span className="menu-active-dot" aria-hidden="true" />}
          </button>

          <button
            type="button"
            className={`menu-item-btn ${activeTab === 'earnings' ? 'active-tab' : ''}`}
            onClick={() => handleSelectTab('earnings')}
            aria-current={activeTab === 'earnings' ? 'page' : undefined}
          >
            <span className="menu-icon-wrap" aria-hidden="true">
              <Wallet size={19} />
            </span>
            <span className="menu-item-label">My Earnings</span>
            {activeTab === 'earnings' && <span className="menu-active-dot" aria-hidden="true" />}
          </button>
        </nav>

        <div className="sidebar-footer-zone">
          <div className="rider-dispatch-pill">
            <span className="rider-dispatch-dot" aria-hidden="true" />
            <span>Farm-to-Door Courier</span>
          </div>

          <button type="button" className="logout-btn-action" onClick={handleLogout}>
            <LogOut size={18} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* RIGHT MAIN DYNAMIC VIEW PANEL */}
      <main className="rider-main-viewport">
        <div className="rider-viewport-inner">
          <header className="rider-welcome-banner">
            <div className="rider-welcome-copy">
              <span className="rider-welcome-eyebrow">
                <Sparkles size={13} aria-hidden="true" />
                <span>Rider Dispatch Console</span>
              </span>
              <h1>
                {activeTab === 'available' ? 'Welcome back, Courier' : 'Earnings Overview'}
              </h1>
              <p>
                {activeTab === 'available'
                  ? 'Monitor your live GPS lock, accept nearby farm pickups, and manage active drops.'
                  : 'Review your completed payout summary and withdrawal status.'}
              </p>
            </div>
          </header>

          {activeTab === 'available' && (
            <div className="view-fade-in">
              <GigsPanel />
            </div>
          )}

          {activeTab === 'earnings' && (
            <section className="view-fade-in earnings-portal-card" aria-label="My Earnings">
              <div className="earnings-portal-header">
                <div className="earnings-title-icon" aria-hidden="true">
                  <Wallet size={24} />
                </div>
                <div>
                  <h2>My Earnings Portal</h2>
                  <p>Track your delivery payouts and real-time wallet balance metrics.</p>
                </div>
              </div>

              <div className="earnings-stats-grid">
                <article className="stat-box-warm">
                  <div className="stat-box-top">
                    <span className="stat-label-pill">Total Amount Withdrawn</span>
                    <span className="stat-mustard-badge">
                      <ShieldCheck size={14} aria-hidden="true" />
                      <span>Verified Payouts</span>
                    </span>
                  </div>

                  <div className="stat-amount-row">
                    <span className="stat-rupee-icon" aria-hidden="true">
                      <IndianRupee size={26} />
                    </span>
                    <h3>₹450</h3>
                  </div>

                  <div className="stat-footer-note">
                    <ArrowUpRight size={15} aria-hidden="true" />
                    <span className="payout-subtext">
                      Payout transfers instantly to verified bank account
                    </span>
                  </div>
                </article>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
