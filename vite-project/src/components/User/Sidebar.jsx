import React, { useState } from 'react';
import {
  Store,
  Package,
  ShoppingCart,
  User,
  LogOut,
  Sprout,
  Menu,
  X,
} from 'lucide-react';
import { motion as Motion, MotionConfig } from 'motion/react';
import './Sidebar.css';

const NAV_ITEMS = [
  { id: 'market', label: 'Browse Market', Icon: Store },
  { id: 'orders', label: 'My Orders', Icon: Package },
  { id: 'cart', label: 'Cart', Icon: ShoppingCart },
  { id: 'profile', label: 'My Profile', Icon: User },
];

const Sidebar = ({ activeTab, setActiveTab, onLogout, cartCount = 0 }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobileMenu = () => setMobileOpen(false);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    closeMobileMenu();
  };

  const handleLogoutClick = (e) => {
    if (e) e.preventDefault();
    console.log('Logout initiated from Sidebar');
    closeMobileMenu();
    if (onLogout) {
      onLogout();
    }
    localStorage.clear(); // Ensure complete localStorage wipe
    sessionStorage.clear(); // Clear session storage as well
    window.location.href = '/login'; // Force redirect to login page
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="user-mobile-topbar">
        <div className="user-mobile-brand">
          <span className="user-brand-badge" aria-hidden="true">
            <Sprout size={19} strokeWidth={2.2} />
          </span>
          <span className="user-brand-text">
            Farmer<span>AGRI</span>
          </span>
        </div>

        <button
          type="button"
          className="user-mobile-menu-btn"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      {mobileOpen && (
        <div
          className="user-sidebar-backdrop"
          onClick={closeMobileMenu}
          aria-hidden="true"
        />
      )}

      <aside
        className={`user-sidebar ${mobileOpen ? 'is-open' : ''}`}
        aria-label="Customer navigation"
      >
        <div className="user-sidebar-glow" aria-hidden="true" />

        <div className="user-sidebar-header">
          <div className="user-brand-lockup">
            <div className="user-brand-badge" aria-hidden="true">
              <Sprout size={24} strokeWidth={2.2} />
            </div>
            <div>
              <h2 className="user-brand-text">
                Farmer<span>AGRI</span>
              </h2>
              <div className="user-brand-sub">Fresh Harvest Market</div>
            </div>
          </div>
        </div>

        <nav className="user-sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`user-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Motion.span
                  className="user-nav-inner"
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                >
                  <span className="user-nav-icon-wrap" aria-hidden="true">
                    <item.Icon size={19} strokeWidth={isActive ? 2.4 : 2} />
                  </span>
                  <span className="user-nav-label">{item.label}</span>
                  {item.id === 'cart' && cartCount > 0 && (
                    <span className="user-nav-count">{cartCount}</span>
                  )}
                  {isActive && <span className="user-nav-dot" aria-hidden="true" />}
                </Motion.span>
              </button>
            );
          })}
        </nav>

        <div className="user-sidebar-footer">
          <div className="user-harvest-pill">
            <span className="user-pill-dot" aria-hidden="true" />
            <span>Direct Farm-to-Table</span>
          </div>

          <Motion.button
            type="button"
            className="user-logout-btn"
            onClick={handleLogoutClick}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
          >
            <LogOut size={18} strokeWidth={2.1} aria-hidden="true" />
            <span>Logout</span>
          </Motion.button>
        </div>
      </aside>
    </MotionConfig>
  );
};

export default Sidebar;
