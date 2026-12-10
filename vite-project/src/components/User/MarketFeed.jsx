import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  MapPin,
  Sprout,
  ArrowUpDown,
  Package,
  Loader2,
  X,
  ShoppingCart,
  Eye,
  TrendingUp,
  Calendar,
  Info,
} from 'lucide-react';
import { motion as Motion, AnimatePresence, MotionConfig } from 'motion/react';
import Sidebar from './Sidebar.jsx';
import Cart from './Cart.jsx';
import MyOrders from './MyOrders.jsx';
import MyProfile from './MyProfile.jsx';
import './MarketFeed.css';
import { useProductImageFallback } from '../../shared/productImage';

const PRODUCT_UPDATE_KEY = 'products_last_updated';

const sorters = {
  newest: (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
  lowPrice: (a, b) => Number(a.price || 0) - Number(b.price || 0),
  highPrice: (a, b) => Number(b.price || 0) - Number(a.price || 0)
};

const MarketFeed = () => {
  const [activeTab, setActiveTab] = useState('market');
  const [feedItems, setFeedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [marketAverages, setMarketAverages] = useState({});
  const [categories, setCategories] = useState(['All', 'Vegetables', 'Fruits', 'Others']);

  const [cartItems, setCartItems] = useState(() => {
    const savedCart = localStorage.getItem('user_cart');
    return savedCart ? JSON.parse(savedCart) : [];
  });

  const getProductName = (item) => item.name || item.title || 'Premium Crop';
  const getProductImage = (item) => item.imageUrl || item.photoUrl || 'https://images.unsplash.com/photo-1610348725531-843dff563e2c?q=80&w=600&auto=format&fit=crop';
  const getFarmerName = (item) => item.farmerName || 'Farmer';
  const getFarmerHandle = (item) => item.farmerHandle || `@farm_${item.id || '001'}`;
  const getDistance = (item) => item.distance || 'Nearby';
  const getPrice = (item) => Number(item.price || 0);
  const getDescription = (item) => item.description || 'Fresh harvest directly from fields.';
  const getCategory = (item) => item.category || 'Others';
  const getUnit = (item) => item.unit || 'kg';
  const getBenchmark = (item) => marketAverages[`${item.cropId}:${item.farmerDistrict}`];

  const refreshFeed = useCallback(async () => {
    setError('');
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8080/api/products/feed', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await response.json().catch(() => []);
      if (!response.ok) {
        throw new Error(data.message || 'Unable to load products');
      }
      setFeedItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch feed:', err);
      setError(err.message || 'Unable to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch('http://localhost:8080/api/categories')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setCategories(['All', ...data.map((c) => c.name), 'Others']);
        }
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    if (activeTab !== 'market') {
      return;
    }

    setLoading(true);
    refreshFeed();

    const interval = setInterval(refreshFeed, 6000);
    const onStorage = (event) => {
      if (event.key === PRODUCT_UPDATE_KEY) {
        refreshFeed();
      }
    };
    const onProductsUpdated = () => refreshFeed();

    window.addEventListener('storage', onStorage);
    window.addEventListener('products-updated', onProductsUpdated);

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('products-updated', onProductsUpdated);
    };
  }, [activeTab, refreshFeed]);

  // The feed polls every few seconds. Derive a stable key so benchmarks are only
  // refetched when the set of crop/district pairs actually changes.
  const benchmarkKey = useMemo(() => feedItems
    .filter((item) => item.cropId && item.farmerDistrict)
    .map((item) => `${item.cropId}::${item.farmerDistrict.trim()}`)
    .filter((value, index, values) => values.indexOf(value) === index)
    .sort()
    .join('|'), [feedItems]);

  useEffect(() => {
    let cancelled = false;
    const pairs = benchmarkKey ? benchmarkKey.split('|').map((value) => {
      const [cropId, district] = value.split('::');
      return { cropId, district };
    }) : [];
    const token = localStorage.getItem('token');

    Promise.all(pairs.map(async ({ cropId, district }) => {
      const key = `${cropId}:${district}`;
      const params = new URLSearchParams({ cropId, district });
      try {
        const response = await fetch(`http://localhost:8080/api/price/benchmark?${params}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        const result = await response.json().catch(() => ({}));
        return [key, response.ok ? result : { noData: true }];
      } catch {
        return [key, { noData: true }];
      }
    })).then((entries) => {
      if (!cancelled) setMarketAverages(Object.fromEntries(entries));
    });

    return () => { cancelled = true; };
  }, [benchmarkKey]);

  const handleAddToCart = (product) => {
    const productId = product.id;
    const existingItem = cartItems.find((item) => item.id === productId);
    let updatedCart;

    if (existingItem) {
      updatedCart = cartItems.map((item) =>
        item.id === productId ? { ...item, quantity: item.quantity + 1 } : item
      );
    } else {
      const newItem = {
        id: productId,
        name: getProductName(product),
        farmer: getFarmerName(product),
        price: getPrice(product),
        quantity: 1,
        image: getProductImage(product),
        unit: getUnit(product),
        category: getCategory(product),
        availableQuantity: Number(product.quantity || 0)
      };
      updatedCart = [...cartItems, newItem];
    }

    setCartItems(updatedCart);
    localStorage.setItem('user_cart', JSON.stringify(updatedCart));
    alert(`${getProductName(product)} added to cart.`);
  };

  const filteredFeedItems = useMemo(() => {
    const data = feedItems.filter((item) => {
      const matchesSearch =
        getProductName(item).toLowerCase().includes(searchTerm.toLowerCase()) ||
        getFarmerName(item).toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === 'All' ||
        getCategory(item).toLowerCase() === selectedCategory.toLowerCase();

      return matchesSearch && matchesCategory;
    });

    return data.sort(sorters[sortBy]);
  }, [feedItems, searchTerm, selectedCategory, sortBy]);

  const selectedBenchmark = selectedProduct ? getBenchmark(selectedProduct) : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="user-dashboard-layout">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          cartCount={cartItems.length}
        />

        <div className="feed-content-area">
          {activeTab === 'market' && (
            <div className="user-market-page">
              <Motion.header
                className="user-market-header"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                <div className="user-market-badge">
                  <Sprout size={14} aria-hidden="true" />
                  <span>Direct Farm Harvests</span>
                </div>
                <h2>Farmer Marketplace</h2>
                <p>Discover fresh harvests directly from local farmers.</p>
              </Motion.header>

              <Motion.section
                className="user-market-toolbar"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.05, ease: 'easeOut' }}
              >
                <div className="user-search-row">
                  <div className="user-search-input-wrap">
                    <Search size={18} className="user-search-icon" aria-hidden="true" />
                    <input
                      type="text"
                      placeholder="Search by product or farmer..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      aria-label="Search by product or farmer"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        className="user-search-clear"
                        onClick={() => setSearchTerm('')}
                        aria-label="Clear search"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>

                  <div className="user-sort-wrap">
                    <ArrowUpDown size={16} className="user-sort-icon" aria-hidden="true" />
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

                <div className="user-category-chips" role="tablist" aria-label="Product categories">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`user-category-chip ${selectedCategory === cat ? 'active' : ''}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </Motion.section>

              {loading ? (
                <div className="user-market-state-card">
                  <Loader2 size={28} className="user-market-spin" aria-hidden="true" />
                  <p>Loading fresh market harvests...</p>
                </div>
              ) : error ? (
                <div className="user-market-state-card is-error">
                  <div className="user-market-empty-icon is-error" aria-hidden="true">
                    <Info size={24} />
                  </div>
                  <p>{error}</p>
                  <button
                    type="button"
                    className="user-reset-filter-btn"
                    onClick={refreshFeed}
                  >
                    Retry
                  </button>
                </div>
              ) : filteredFeedItems.length === 0 ? (
                <div className="user-market-state-card">
                  <div className="user-market-empty-icon" aria-hidden="true">
                    <Sprout size={26} />
                  </div>
                  <p>No matching products found.</p>
                  {(searchTerm || selectedCategory !== 'All') && (
                    <button
                      type="button"
                      className="user-reset-filter-btn"
                      onClick={() => {
                        setSearchTerm('');
                        setSelectedCategory('All');
                      }}
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="user-market-grid">
                  {filteredFeedItems.map((item, idx) => {
                    const benchmark = getBenchmark(item);
                    const farmerName = getFarmerName(item);
                    return (
                      <Motion.article
                        key={item.id}
                        className="user-market-card"
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, delay: Math.min(idx * 0.04, 0.24), ease: 'easeOut' }}
                        whileHover={{ y: -3 }}
                      >
                        <div className="user-card-seller">
                          <div className="user-seller-avatar" aria-hidden="true">
                            {farmerName.charAt(0).toUpperCase()}
                          </div>
                          <div className="user-seller-meta">
                            <span className="user-seller-name">{farmerName}</span>
                            <span className="user-seller-handle">{getFarmerHandle(item)}</span>
                          </div>
                          <span className="user-seller-location">
                            <MapPin size={12} aria-hidden="true" />
                            <span>{getDistance(item)}</span>
                          </span>
                        </div>

                        {getProductImage(item) && (
                          <div className="user-card-media">
                            <img
                              src={getProductImage(item)}
                              alt={getProductName(item)}
                              onError={useProductImageFallback}
                            />
                            <span className="user-card-category-badge">{getCategory(item)}</span>
                          </div>
                        )}

                        <div className="user-card-body">
                          <div className="user-card-title-row">
                            <h3>{getProductName(item)}</h3>
                            <span className="user-card-price">
                              ₹{getPrice(item)} / {getUnit(item)}
                            </span>
                          </div>

                          <div className="user-card-stock-row">
                            <span className="user-stock-pill">
                              <Package size={13} aria-hidden="true" />
                              <span>Available: {item.quantity} {getUnit(item)}</span>
                            </span>
                          </div>

                          <p className="user-card-desc">
                            <strong>{farmerName}</strong> {getDescription(item)}
                          </p>

                          {benchmark && !benchmark.noData && (
                            <div className="user-benchmark-card">
                              <div className="user-benchmark-head">
                                <span className="user-benchmark-title">
                                  <TrendingUp size={13} aria-hidden="true" />
                                  Mandi Benchmark
                                </span>
                                <span className="user-benchmark-date">
                                  <Calendar size={11} aria-hidden="true" />
                                  As of {new Date(benchmark.asOfDate).toLocaleDateString('en-IN')}
                                </span>
                              </div>
                              <div className="user-benchmark-grid">
                                <div className="user-benchmark-cell">
                                  <span>Min</span>
                                  <strong>₹{Number(benchmark.minPerKg).toFixed(2)}/kg</strong>
                                </div>
                                <div className="user-benchmark-cell is-modal">
                                  <span>Modal</span>
                                  <strong>₹{Number(benchmark.modalPerKg).toFixed(2)}/kg</strong>
                                </div>
                                <div className="user-benchmark-cell">
                                  <span>Max</span>
                                  <strong>₹{Number(benchmark.maxPerKg).toFixed(2)}/kg</strong>
                                </div>
                              </div>
                              {benchmark.attribution && (
                                <small className="user-benchmark-attr">{benchmark.attribution}</small>
                              )}
                            </div>
                          )}

                          {benchmark?.noData && (
                            <div className="user-benchmark-empty">
                              <Info size={13} aria-hidden="true" />
                              <span>
                                No mandi benchmark available for this crop and district yet. Farmers can still set their own price.
                              </span>
                            </div>
                          )}

                          <div className="user-card-actions">
                            <Motion.button
                              type="button"
                              className="user-add-cart-btn"
                              onClick={() => handleAddToCart(item)}
                              whileHover={{ y: -1 }}
                              whileTap={{ scale: 0.98 }}
                            >
                              <ShoppingCart size={16} aria-hidden="true" />
                              <span>Add to Cart</span>
                            </Motion.button>
                            <Motion.button
                              type="button"
                              className="user-details-btn"
                              onClick={() => setSelectedProduct(item)}
                              whileHover={{ y: -1 }}
                              whileTap={{ scale: 0.98 }}
                            >
                              <Eye size={16} aria-hidden="true" />
                              <span>View Details</span>
                            </Motion.button>
                          </div>
                        </div>
                      </Motion.article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'cart' && <Cart cartItems={cartItems} setCartItems={setCartItems} feedItems={feedItems} />}
          {activeTab === 'orders' && <MyOrders />}
          {activeTab === 'profile' && <MyProfile />}
        </div>

        <AnimatePresence>
          {selectedProduct && (
            <Motion.div
              className="user-modal-overlay"
              onClick={() => setSelectedProduct(null)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Motion.div
                className="user-modal-card user-product-modal"
                onClick={(event) => event.stopPropagation()}
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="product-modal-title"
              >
                <div className="user-modal-header">
                  <div>
                    <span className="user-modal-category-pill">{getCategory(selectedProduct)}</span>
                    <h3 id="product-modal-title">{getProductName(selectedProduct)}</h3>
                  </div>
                  <button
                    type="button"
                    className="user-modal-close-btn"
                    onClick={() => setSelectedProduct(null)}
                    aria-label="Close product details"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="user-modal-body">
                  <div className="user-modal-image-wrap">
                    <img
                      src={getProductImage(selectedProduct)}
                      alt={getProductName(selectedProduct)}
                      onError={useProductImageFallback}
                    />
                  </div>

                  <div className="user-modal-farmer-bar">
                    <div className="user-seller-avatar" aria-hidden="true">
                      {getFarmerName(selectedProduct).charAt(0).toUpperCase()}
                    </div>
                    <div className="user-seller-meta">
                      <span className="user-seller-name">{getFarmerName(selectedProduct)}</span>
                      <span className="user-seller-handle">{getFarmerHandle(selectedProduct)}</span>
                    </div>
                    <span className="user-seller-location">
                      <MapPin size={12} aria-hidden="true" />
                      <span>{getDistance(selectedProduct)}</span>
                    </span>
                  </div>

                  <div className="user-modal-metrics-row">
                    <div className="user-modal-metric">
                      <span>Price</span>
                      <strong>₹{getPrice(selectedProduct)} / {getUnit(selectedProduct)}</strong>
                    </div>
                    <div className="user-modal-metric">
                      <span>Available Quantity</span>
                      <strong>{selectedProduct.quantity} {getUnit(selectedProduct)}</strong>
                    </div>
                  </div>

                  <div className="user-modal-desc-box">
                    <span className="user-modal-section-label">Harvest Description</span>
                    <p>{getDescription(selectedProduct)}</p>
                  </div>

                  {selectedBenchmark && !selectedBenchmark.noData && (
                    <div className="user-benchmark-card">
                      <div className="user-benchmark-head">
                        <span className="user-benchmark-title">
                          <TrendingUp size={13} aria-hidden="true" />
                          Mandi Benchmark
                        </span>
                        <span className="user-benchmark-date">
                          As of {new Date(selectedBenchmark.asOfDate).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <div className="user-benchmark-grid">
                        <div className="user-benchmark-cell">
                          <span>Min</span>
                          <strong>₹{Number(selectedBenchmark.minPerKg).toFixed(2)}/kg</strong>
                        </div>
                        <div className="user-benchmark-cell is-modal">
                          <span>Modal</span>
                          <strong>₹{Number(selectedBenchmark.modalPerKg).toFixed(2)}/kg</strong>
                        </div>
                        <div className="user-benchmark-cell">
                          <span>Max</span>
                          <strong>₹{Number(selectedBenchmark.maxPerKg).toFixed(2)}/kg</strong>
                        </div>
                      </div>
                      {selectedBenchmark.attribution && (
                        <small className="user-benchmark-attr">{selectedBenchmark.attribution}</small>
                      )}
                    </div>
                  )}
                </div>

                <div className="user-modal-footer">
                  <button
                    type="button"
                    className="user-modal-cancel-btn"
                    onClick={() => setSelectedProduct(null)}
                  >
                    Close
                  </button>
                  <Motion.button
                    type="button"
                    className="user-modal-primary-btn"
                    onClick={() => {
                      handleAddToCart(selectedProduct);
                      setSelectedProduct(null);
                    }}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <ShoppingCart size={16} aria-hidden="true" />
                    <span>Add to Cart</span>
                  </Motion.button>
                </div>
              </Motion.div>
            </Motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};

export default MarketFeed;
