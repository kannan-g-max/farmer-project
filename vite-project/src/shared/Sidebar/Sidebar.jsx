import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  Search,
  PlusCircle,
  User,
  LogOut,
  Sprout,
  Menu,
  X,
} from 'lucide-react';
import { motion as Motion, MotionConfig } from 'motion/react';
import './Sidebar.css';

const NAV_ITEMS = [
  { to: '/profile-feed', label: 'Profile Feed', Icon: Home },
  { to: '/market', label: 'Market', Icon: Search },
  { to: '/create', label: 'New Post', Icon: PlusCircle },
  { to: '/farmer-profile', label: 'Profile', Icon: User },
];

const Sidebar = ({ onLogout }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobileMenu = () => setMobileOpen(false);

  return (
    <MotionConfig reducedMotion="user">
      <div className="farmer-mobile-topbar">
        <div className="farmer-mobile-brand">
          <span className="farmer-brand-badge" aria-hidden="true">
            <Sprout size={19} strokeWidth={2.2} />
          </span>
          <span className="farmer-brand-text">FarmerAGRI</span>
        </div>

        <button
          type="button"
          className="farmer-mobile-menu-btn"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      {mobileOpen && (
        <div
          className="farmer-sidebar-backdrop"
          onClick={closeMobileMenu}
          aria-hidden="true"
        />
      )}

      <aside
        className={`farmer-sidebar ${mobileOpen ? 'is-open' : ''}`}
        aria-label="Farmer navigation"
      >
        <div className="farmer-sidebar-glow" aria-hidden="true" />

        <div className="farmer-sidebar-header">
          <div className="farmer-brand-lockup">
            <div className="farmer-brand-badge" aria-hidden="true">
              <Sprout size={24} strokeWidth={2.2} />
            </div>
            <div>
              <div className="farmer-brand-text">FarmerAGRI</div>
              <div className="farmer-brand-sub">Farmer Workspace</div>
            </div>
          </div>
        </div>

        <nav className="farmer-sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={closeMobileMenu}
              className={({ isActive }) =>
                `farmer-nav-item ${isActive ? 'active' : ''}`
              }
            >
              {({ isActive }) => (
                <Motion.span
                  className="farmer-nav-inner"
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                >
                  <span className="farmer-nav-icon-wrap" aria-hidden="true">
                    <item.Icon size={19} strokeWidth={isActive ? 2.4 : 2} />
                  </span>
                  <span className="farmer-nav-label">{item.label}</span>
                  {isActive && <span className="farmer-nav-dot" aria-hidden="true" />}
                </Motion.span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="farmer-sidebar-footer">
          <div className="farmer-harvest-pill">
            <span className="farmer-pill-dot" aria-hidden="true" />
            <span>Direct Farm Marketplace</span>
          </div>

          <Motion.button
            type="button"
            className="farmer-logout-btn"
            onClick={() => {
              closeMobileMenu();
              onLogout();
            }}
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
