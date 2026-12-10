import React, { useState } from 'react';
import { Search, Sprout } from 'lucide-react';
import { motion as Motion, MotionConfig } from 'motion/react';
import './Market.css';

const Market = () => {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <MotionConfig reducedMotion="user">
      <div className="farmer-explore-page">
        <Motion.div
          className="farmer-explore-card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          <div className="farmer-explore-header">
            <span className="farmer-explore-badge">
              <Sprout size={14} aria-hidden="true" />
              Grower Lookup
            </span>
            <h2>Explore Market</h2>
            <p>Search by Farmer ID to browse harvest listings across nearby regions.</p>

            <div className="farmer-explore-search">
              <div className="farmer-explore-input-wrap">
                <Search size={18} className="farmer-explore-icon" aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Search by Farmer ID (e.g., TN58-123)..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Search by Farmer ID"
                />
              </div>
              <button type="button" className="farmer-explore-btn">
                <Search size={16} aria-hidden="true" />
                <span>Search</span>
              </button>
            </div>
          </div>

          <div className="farmer-explore-placeholder">
            <div className="farmer-explore-empty-icon" aria-hidden="true">
              <Sprout size={28} />
            </div>
            <p>Enter a Farmer ID to see their live harvest and products.</p>
          </div>
        </Motion.div>
      </div>
    </MotionConfig>
  );
};

export default Market;
