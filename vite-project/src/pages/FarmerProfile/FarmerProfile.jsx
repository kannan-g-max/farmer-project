import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Package,
  TrendingUp,
  Star,
  Sprout,
  PlusCircle,
  Loader2,
} from 'lucide-react';
import { motion as Motion, MotionConfig } from 'motion/react';
import './FarmerProfile.css';
import { useProductImageFallback } from '../../shared/productImage';

const FarmerProfile = () => {
  const [profile, setProfile] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const getProductName = (product) => product.name || product.product || product.title || 'Untitled product';
  const getProductImage = (product) => product.image || product.imageUrl || product.photoUrl || product.fileUrl || '';
  const getProductPrice = (product) => product.price ?? product.amount ?? '';

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('token');
        const user = JSON.parse(localStorage.getItem('user') || '{}');

        const response = await fetch(`http://localhost:8080/api/farmer/${user.id}/profile`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setProfile(data);
        }
      } catch (error) {
        console.error('Failed to fetch profile:', error);
      } finally {
        setLoading(false);
      }
    };

    const fetchProducts = async () => {
      try {
        const token = localStorage.getItem('token');
        const user = JSON.parse(localStorage.getItem('user') || '{}');

        const response = await fetch(`http://localhost:8080/api/farmer/${user.id}/products`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setProducts(data);
        }
      } catch (error) {
        console.error('Failed to fetch products:', error);
      }
    };

    fetchProfile();
    fetchProducts();
  }, []);

  if (loading) {
    return (
      <div className="farmer-profile-page">
        <div className="farmer-profile-loading glass-card">
          <Loader2 size={28} className="farmer-spin-icon" aria-hidden="true" />
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const displayName = profile?.name || user.farmerId;
  const avatarInitial = displayName ? String(displayName).trim().charAt(0).toUpperCase() : 'F';

  return (
    <MotionConfig reducedMotion="user">
      <div className="farmer-profile-page">
        <Motion.div
          className="farmer-profile-card"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
        >
          <header className="farmer-profile-hero">
            <div className="farmer-avatar-wrap">
              <div className="farmer-profile-avatar">
                {profile?.profileImage ? (
                  <img
                    src={profile.profileImage}
                    alt={displayName || 'Farmer profile'}
                    onError={useProductImageFallback}
                  />
                ) : (
                  <span className="farmer-avatar-initial" aria-hidden="true">
                    {avatarInitial}
                  </span>
                )}
              </div>
              <span className="farmer-avatar-badge" aria-hidden="true">
                <Sprout size={15} />
              </span>
            </div>

            <section className="farmer-profile-info">
              <div className="farmer-profile-title-row">
                <span className="farmer-role-pill">
                  <Sprout size={14} aria-hidden="true" />
                  Grower Profile
                </span>
              </div>

              <h2 className="farmer-profile-name">{displayName}</h2>

              <div className="farmer-location-row">
                <MapPin size={16} className="farmer-loc-icon" aria-hidden="true" />
                <span>{profile?.location || 'Location pending'}</span>
              </div>

              <p className="farmer-bio-text">{profile?.bio || 'Welcome to my farm!'}</p>

              <div className="farmer-stats-grid">
                <div className="farmer-stat-card">
                  <span className="farmer-stat-icon" aria-hidden="true">
                    <Package size={18} />
                  </span>
                  <div className="farmer-stat-meta">
                    <strong>{products.length}</strong>
                    <span>Products</span>
                  </div>
                </div>

                <div className="farmer-stat-card">
                  <span className="farmer-stat-icon" aria-hidden="true">
                    <TrendingUp size={18} />
                  </span>
                  <div className="farmer-stat-meta">
                    <strong>{profile?.totalSales || 0}</strong>
                    <span>Sales</span>
                  </div>
                </div>

                <div className="farmer-stat-card">
                  <span className="farmer-stat-icon accent" aria-hidden="true">
                    <Star size={18} />
                  </span>
                  <div className="farmer-stat-meta">
                    <strong>{profile?.rating || 0}</strong>
                    <span>Rating</span>
                  </div>
                </div>
              </div>
            </section>
          </header>

          <hr className="farmer-profile-divider" />

          <section className="farmer-products-section">
            <div className="farmer-products-header">
              <div>
                <h3>My Products</h3>
                <p>Active harvests listed from your farm</p>
              </div>
              <Link to="/create" className="farmer-add-product-btn">
                <PlusCircle size={17} aria-hidden="true" />
                <span>New Harvest Post</span>
              </Link>
            </div>

            {products.length === 0 ? (
              <div className="farmer-empty-products">
                <div className="farmer-empty-icon" aria-hidden="true">
                  <Package size={28} />
                </div>
                <p className="farmer-no-products-text">No products yet. Start by creating a post!</p>
                <Link to="/create" className="farmer-empty-cta">
                  <PlusCircle size={16} aria-hidden="true" />
                  <span>Create First Post</span>
                </Link>
              </div>
            ) : (
              <div className="farmer-products-grid">
                {products.map((product) => (
                  <Motion.article
                    key={product.id}
                    className="farmer-product-card"
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.2 }}
                  >
                    {getProductImage(product) && (
                      <div className="farmer-product-thumb">
                        <img
                          src={getProductImage(product)}
                          alt={getProductName(product)}
                          onError={useProductImageFallback}
                        />
                        {product.category && (
                          <span className="farmer-product-category">{product.category}</span>
                        )}
                      </div>
                    )}
                    <div className="farmer-product-body">
                      <p className="farmer-product-name">{getProductName(product)}</p>
                      <div className="farmer-product-footer">
                        <p className="farmer-product-price">
                          {getProductPrice(product) !== '' ? `₹${getProductPrice(product)}` : 'Price pending'}
                        </p>
                        {product.quantity !== undefined && product.quantity !== null && (
                          <span className="farmer-product-qty">
                            {product.quantity} {product.unit || 'kg'}
                          </span>
                        )}
                      </div>
                    </div>
                  </Motion.article>
                ))}
              </div>
            )}
          </section>
        </Motion.div>
      </div>
    </MotionConfig>
  );
};

export default FarmerProfile;
