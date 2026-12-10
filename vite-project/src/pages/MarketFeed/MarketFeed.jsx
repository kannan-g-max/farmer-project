import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  MapPin,
  MessageCircle,
  Sprout,
  ArrowUpDown,
  Package,
  Loader2,
  X,
} from 'lucide-react';
import { motion as Motion, MotionConfig } from 'motion/react';
import './MarketFeed.css';
import { useProductImageFallback } from '../../shared/productImage';

const PRODUCT_UPDATE_KEY = 'products_last_updated';

const MarketFeed = () => {
  const [feedItems, setFeedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [categories, setCategories] = useState(['All', 'Vegetables', 'Fruits', 'Others']);

  const getProductName = (item) => item.product || item.name || item.title || 'Premium Crop';
  const getProductImage = (item) => item.image || item.imageUrl || item.photoUrl || 'https://images.unsplash.com/photo-1610348725531-843dff563e2c?q=80&w=600&auto=format&fit=crop';
  const getFarmerName = (item) => item.farmerName || 'Farmer';
  const getFarmerHandle = (item) => item.farmerHandle || `@farm_${item.id || '001'}`;
  const getDistance = (item) => item.distance || 'Madurai (Nearby)';
  const getPrice = (item) => item.price || item.amount || 0;
  const getDescription = (item) => item.description || item.caption || 'Fresh harvest directly from fields.';
  const getCategory = (item) => item.category || 'Vegetables';

  const fetchFeed = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8080/api/products/feed', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setFeedItems(data);
      }
    } catch (error) {
      console.error('Failed to fetch feed:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch('http://localhost:8080/api/categories')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setCategories(['All', ...data.map((category) => category.name), 'Others']);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchFeed();

    const interval = setInterval(fetchFeed, 6000);
    const onStorage = (event) => {
      if (event.key === PRODUCT_UPDATE_KEY) {
        fetchFeed();
      }
    };
    const onProductsUpdated = () => fetchFeed();

    window.addEventListener('storage', onStorage);
    window.addEventListener('products-updated', onProductsUpdated);

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('products-updated', onProductsUpdated);
    };
  }, [fetchFeed]);

  const filteredFeedItems = useMemo(() => {
    const filtered = feedItems.filter(item => {
      const matchesSearch =
        getProductName(item).toLowerCase().includes(searchTerm.toLowerCase()) ||
        getFarmerName(item).toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === 'All' ||
        getCategory(item).toLowerCase() === selectedCategory.toLowerCase();

      return matchesSearch && matchesCategory;
    });

    if (sortBy === 'lowPrice') {
      return filtered.sort((a, b) => Number(getPrice(a)) - Number(getPrice(b)));
    }
    if (sortBy === 'highPrice') {
      return filtered.sort((a, b) => Number(getPrice(b)) - Number(getPrice(a)));
    }
    return filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [feedItems, searchTerm, selectedCategory, sortBy]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="farmer-market-page">
        <Motion.header
          className="farmer-market-header"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          <div className="farmer-market-badge">
            <Sprout size={14} aria-hidden="true" />
            <span>Regional Farm Harvests</span>
          </div>
          <h2>Farmer Marketplace</h2>
          <p>Discover fresh harvests directly from farmers.</p>
        </Motion.header>

        <Motion.section
          className="farmer-market-toolbar"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05, ease: 'easeOut' }}
        >
          <div className="farmer-search-row">
            <div className="farmer-search-input-wrap">
              <Search size={18} className="farmer-search-icon" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search crops, products or farmers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search crops, products or farmers"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="farmer-search-clear"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="farmer-sort-wrap">
              <ArrowUpDown size={16} className="farmer-sort-icon" aria-hidden="true" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
              >
                <option value="newest">Newest</option>
                <option value="lowPrice">Price: Low to High</option>
                <option value="highPrice">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="farmer-category-chips" role="tablist" aria-label="Product categories">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`farmer-category-chip ${selectedCategory === cat ? 'active' : ''}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </Motion.section>

        {loading ? (
          <div className="farmer-market-state-card">
            <Loader2 size={28} className="farmer-market-spin" aria-hidden="true" />
            <p>Loading market updates...</p>
          </div>
        ) : (
          <div className="farmer-market-grid">
            {filteredFeedItems.length === 0 ? (
              <div className="farmer-market-state-card farmer-market-empty">
                <div className="farmer-market-empty-icon" aria-hidden="true">
                  <Sprout size={28} />
                </div>
                <p>No matching crops found or available today.</p>
                {selectedCategory !== 'All' || searchTerm ? (
                  <button
                    type="button"
                    className="farmer-reset-filter-btn"
                    onClick={() => {
                      setSearchTerm('');
                      setSelectedCategory('All');
                    }}
                  >
                    Reset Filters
                  </button>
                ) : null}
              </div>
            ) : (
              filteredFeedItems.map((item) => (
                <Motion.article
                  key={item.id}
                  className="farmer-market-card"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.22 }}
                >
                  <div className="farmer-card-seller">
                    <div className="farmer-seller-avatar" aria-hidden="true">
                      {getFarmerName(item).charAt(0).toUpperCase()}
                    </div>
                    <div className="farmer-seller-meta">
                      <span className="farmer-seller-name">{getFarmerName(item)}</span>
                      <span className="farmer-seller-handle">{getFarmerHandle(item)}</span>
                    </div>
                    <div className="farmer-seller-location">
                      <MapPin size={13} aria-hidden="true" />
                      <span>{getDistance(item)}</span>
                    </div>
                  </div>

                  {getProductImage(item) && (
                    <div className="farmer-card-media">
                      <img
                        src={getProductImage(item)}
                        alt={getProductName(item)}
                        onError={useProductImageFallback}
                      />
                      <span className="farmer-card-category-badge">{getCategory(item)}</span>
                    </div>
                  )}

                  <div className="farmer-card-body">
                    <div className="farmer-card-title-row">
                      <h3>{getProductName(item)}</h3>
                      <span className="farmer-card-price">
                        ₹{getPrice(item)} / {item.unit || 'kg'}
                      </span>
                    </div>

                    <p className="farmer-card-desc">
                      <strong>{getFarmerName(item)}</strong> {getDescription(item)}
                    </p>

                    <div className="farmer-card-stock-row">
                      <span className="farmer-stock-pill">
                        <Package size={14} aria-hidden="true" />
                        Available: {item.quantity} {item.unit || 'kg'}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="farmer-whatsapp-btn"
                      onClick={() =>
                        window.open(
                          `https://wa.me/#?text=Hi, I am interested in your ${getProductName(item)}`,
                          '_blank'
                        )
                      }
                    >
                      <MessageCircle size={17} aria-hidden="true" />
                      <span>Contact Farmer via WhatsApp</span>
                    </button>
                  </div>
                </Motion.article>
              ))
            )}
          </div>
        )}
      </div>
    </MotionConfig>
  );
};

export default MarketFeed;
