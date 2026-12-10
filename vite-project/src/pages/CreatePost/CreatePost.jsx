import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  ImagePlus,
  ArrowLeft,
  Sprout,
  TrendingUp,
  MapPin,
  AlertTriangle,
  RotateCcw,
  Send,
  Loader2,
  Sparkles,
  CheckCircle2,
  Package,
  Tag,
  ChevronDown,
  Eye,
} from 'lucide-react';
import { motion as Motion, MotionConfig } from 'motion/react';
import './CreatePost.css';

const DEFAULT_ATTRIBUTION = 'Source: Agmarknet, Directorate of Marketing and Inspection, Ministry of Agriculture and Farmers Welfare, via data.gov.in (GODL-India)';

const CreatePost = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedImg, setSelectedImg] = useState(null);
  const [productName, setProductName] = useState('');
  const [autoFilledName, setAutoFilledName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Vegetables');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [categoryLoadError, setCategoryLoadError] = useState(false);
  const [crops, setCrops] = useState([]);
  const [cropId, setCropId] = useState('');
  const [farmerDistrict, setFarmerDistrict] = useState('');
  const [farmerState, setFarmerState] = useState('');
  const [marketFilter, setMarketFilter] = useState('');
  const [priceSuggestion, setPriceSuggestion] = useState(null);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [suggestionError, setSuggestionError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const navigate = useNavigate();
  const fileInputRef = React.useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    const loadFormData = async () => {
      try {
        const [categoryResponse, cropResponse, profileResponse] = await Promise.all([
          fetch('http://localhost:8080/api/categories', { headers, signal: controller.signal }),
          fetch('http://localhost:8080/api/crops', { headers, signal: controller.signal }),
          user.id ? fetch(`http://localhost:8080/api/farmer/${user.id}/profile`, { headers, signal: controller.signal }) : Promise.resolve(null)
        ]);
        if (categoryResponse.ok) {
          const loadedCategories = await categoryResponse.json();
          setCategories(loadedCategories);
          setCategoryLoadError(false);
          setCategory((current) => loadedCategories.length > 0 && !loadedCategories.some((c) => c.name === current)
            ? loadedCategories[0].name
            : current);
        } else {
          setCategoryLoadError(true);
        }
        if (cropResponse.ok) setCrops(await cropResponse.json());
        if (profileResponse?.ok) {
          const profile = await profileResponse.json();
          const district = profile.district || profile.location?.split(',')[0]?.trim() || '';
          setFarmerDistrict(district);
          setFarmerState(profile.state || '');
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          setCategoryLoadError(true);
          console.error('Unable to load price suggestion form data:', error);
        }
      }
    };

    loadFormData();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    if (!cropId || !farmerDistrict.trim()) {
      setPriceSuggestion(null);
      setSuggestionError('');
      return () => controller.abort();
    }

    // Debounce typing so the guidance endpoint is not called on every keystroke.
    const timer = setTimeout(async () => {
      setSuggestionLoading(true);
      setSuggestionError('');
      const quantityKg = unit === 'kg' && Number(quantity) > 0 ? Number(quantity) : 1;
      const params = new URLSearchParams({
        cropId,
        district: farmerDistrict.trim(),
        quantityKg: String(quantityKg)
      });
      if (farmerState.trim()) {
        params.set('state', farmerState.trim());
      }
      if (marketFilter.trim()) {
        params.set('market', marketFilter.trim());
      }
      const token = localStorage.getItem('token');
      try {
        const response = await fetch(`http://localhost:8080/api/price/suggestion?${params}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          signal: controller.signal
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || 'Price suggestion is unavailable.');
        setPriceSuggestion(body);
      } catch (error) {
        if (error.name !== 'AbortError') {
          setPriceSuggestion(null);
          setSuggestionError(error.message || 'Price suggestion is unavailable.');
        }
      } finally {
        if (!controller.signal.aborted) setSuggestionLoading(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cropId, farmerDistrict, farmerState, marketFilter, quantity, unit]);

  const filteredCrops = crops.filter((crop) => {
    if (!category || category === 'Others') return true;
    return !crop.categoryName || crop.categoryName.toLowerCase() === category.toLowerCase();
  });

  const visibleCrops = filteredCrops.length > 0 ? filteredCrops : crops;

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    if (cropId) {
      const selected = crops.find((c) => String(c.id) === String(cropId));
      if (selected && selected.categoryName && nextCategory !== 'Others'
          && selected.categoryName.toLowerCase() !== nextCategory.toLowerCase()) {
        setCropId('');
        setPriceSuggestion(null);
      }
    }
  };

  const handleCropChange = (nextCropId) => {
    setCropId(nextCropId);
    const selected = crops.find((c) => String(c.id) === String(nextCropId));
    if (selected) {
      if (!productName.trim() || productName === autoFilledName) {
        setProductName(selected.name);
        setAutoFilledName(selected.name);
      }
      if (selected.categoryName) {
        setCategory(selected.categoryName);
      }
      if (selected.defaultUnit) {
        setUnit(selected.defaultUnit);
      }
    }
  };

  const applySelectedFile = (file) => {
    if (!file) return;
    setSelectedFile(file);
    setSelectedImg(URL.createObjectURL(file));
  };

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      applySelectedFile(e.target.files[0]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      applySelectedFile(file);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile) {
      alert('Please select an image');
      return;
    }
    if (!productName.trim()) {
      alert('Please enter product name');
      return;
    }
    if (!price.trim() || isNaN(price) || Number(price) <= 0) {
      alert('Please enter valid price (greater than 0)');
      return;
    }
    if (!quantity.trim() || isNaN(quantity) || Number(quantity) <= 0) {
      alert('Please enter valid quantity');
      return;
    }
    if (!description.trim()) {
      alert('Please add description');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('name', productName);
      formData.append('quantity', parseFloat(quantity));
      formData.append('unit', unit);
      formData.append('price', parseFloat(price));
      formData.append('category', category);
      formData.append('description', description);
      if (cropId) formData.append('cropId', cropId);
      if (priceSuggestion?.suggestionId) formData.append('suggestionId', priceSuggestion.suggestionId);
      if (farmerState.trim()) formData.append('state', farmerState.trim());
      if (marketFilter.trim()) formData.append('market', marketFilter.trim());

      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8080/api/products/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const ts = String(Date.now());
        localStorage.setItem('products_last_updated', ts);
        window.dispatchEvent(new Event('products-updated'));
        alert('Product posted successfully!');
        navigate('/profile-feed');
      } else {
        alert(data.message || 'Failed to upload product');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Upload failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setSelectedImg(null);
    setProductName('');
    setAutoFilledName('');
    setQuantity('');
    setUnit('kg');
    setPrice('');
    setCategory(categories[0]?.name || 'Vegetables');
    setDescription('');
    setCropId('');
    setMarketFilter('');
    setPriceSuggestion(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const hasPhoto = Boolean(selectedImg);
  const hasDetails = Boolean(productName.trim() && Number(quantity) > 0 && description.trim());
  const hasValidPrice = Boolean(price.trim() && !isNaN(price) && Number(price) > 0);

  const modalMarkerPercent = (() => {
    if (!priceSuggestion || priceSuggestion.noData) return 50;
    const min = Number(priceSuggestion.minPerKg);
    const max = Number(priceSuggestion.maxPerKg);
    const target = Number(priceSuggestion.suggestedPerKg ?? priceSuggestion.modalPerKg);
    if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min || !Number.isFinite(target)) {
      return 50;
    }
    return Math.min(95, Math.max(5, ((target - min) / (max - min)) * 100));
  })();

  return (
    <MotionConfig reducedMotion="user">
      <div className="farmer-create-page">
        <Motion.div
          className="farmer-create-shell"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          {/* Studio Header */}
          <header className="farmer-create-header">
            <div className="farmer-create-heading-group">
              <div className="farmer-create-badge">
                <Sprout size={14} aria-hidden="true" />
                <span>Harvest Listing Studio</span>
              </div>
              <h2>Create New Product</h2>
              <p>Share your fresh harvest directly with local buyers and vendors.</p>
            </div>

            <div className="farmer-create-header-actions">
              <div className="farmer-readiness-pills" aria-label="Listing readiness">
                <span className={`farmer-readiness-pill ${hasPhoto ? 'is-ready' : ''}`}>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Photo
                </span>
                <span className={`farmer-readiness-pill ${hasDetails ? 'is-ready' : ''}`}>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Details
                </span>
                <span className={`farmer-readiness-pill ${hasValidPrice ? 'is-ready' : ''}`}>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Price
                </span>
              </div>

              <button
                type="button"
                className="farmer-create-back-btn"
                onClick={() => navigate('/profile-feed')}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Back to Feed</span>
              </button>
            </div>
          </header>

          {/* Main Split Studio */}
          <div className="farmer-create-grid">
            {/* Left Column: Photo Uploader + Live Card Preview */}
            <aside className="farmer-create-media-col">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageChange}
                hidden
                accept="image/*"
              />

              <div className="farmer-studio-panel">
                <div className="farmer-panel-label">
                  <ImagePlus size={15} aria-hidden="true" />
                  <span>Harvest Photo</span>
                </div>

                {!selectedImg ? (
                  <div
                    className={`farmer-upload-dropzone ${isDragging ? 'is-dragging' : ''}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                  >
                    <div className="farmer-upload-icon-ring" aria-hidden="true">
                      <UploadCloud size={30} />
                    </div>
                    <h3>Upload harvest photo</h3>
                    <p>Drag & drop a clear crop image here, or browse from your device.</p>
                    <button
                      type="button"
                      className="farmer-upload-select-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      <ImagePlus size={16} aria-hidden="true" />
                      <span>Select from computer</span>
                    </button>
                    <span className="farmer-upload-tip">Natural daylight photos attract more buyers</span>
                  </div>
                ) : (
                  <div className="farmer-preview-frame-wrap">
                    <div className="farmer-preview-frame">
                      <img src={selectedImg} alt="Harvest preview" className="farmer-preview-img" />
                      <span className="farmer-preview-chip">{category}</span>
                      <button
                        type="button"
                        className="farmer-preview-change-btn"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={loading}
                      >
                        <ImagePlus size={14} aria-hidden="true" />
                        <span>Change Photo</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Marketplace Preview */}
              <div className="farmer-live-preview-card">
                <div className="farmer-live-preview-top">
                  <Eye size={14} aria-hidden="true" />
                  <span>Live Marketplace Preview</span>
                </div>

                <div className="farmer-live-preview-body">
                  <div className="farmer-live-title-row">
                    <h4>{productName.trim() || 'Your Harvest Name'}</h4>
                    <span className="farmer-live-price">
                      {hasValidPrice ? `₹${Number(price).toFixed(0)} / ${unit}` : `₹— / ${unit}`}
                    </span>
                  </div>

                  <p className="farmer-live-desc">
                    {description.trim() || 'Your fresh harvest description will appear here once entered.'}
                  </p>

                  <div className="farmer-live-meta-row">
                    <span className="farmer-live-pill">
                      <Package size={13} aria-hidden="true" />
                      {quantity ? `${quantity} ${unit}` : `0 ${unit}`}
                    </span>
                    <span className="farmer-live-pill muted">
                      <Tag size={13} aria-hidden="true" />
                      {category}
                    </span>
                    {farmerDistrict.trim() && (
                      <span className="farmer-live-pill muted">
                        <MapPin size={13} aria-hidden="true" />
                        {farmerDistrict.trim()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </aside>

            {/* Right Column: Structured Eco & Organic Form */}
            <section className="farmer-create-form-col">
              {/* Section 1: Classification */}
              <div className="farmer-form-section-card">
                <div className="farmer-section-heading">
                  <span className="farmer-step-num">01</span>
                  <div>
                    <h3>Classification &amp; Benchmark Crop</h3>
                    <p>Select your harvest category and catalog crop for live mandi insights.</p>
                  </div>
                </div>

                <div className="farmer-form-row-2">
                  <div className="farmer-form-field">
                    <label htmlFor="productCategorySelect">Category</label>
                    {categoryLoadError && (
                      <small className="farmer-field-notice">
                        Categories could not be loaded; showing the default list.
                      </small>
                    )}
                    <div className="farmer-select-wrap">
                      <select
                        id="productCategorySelect"
                        className="farmer-input farmer-select"
                        value={category}
                        onChange={(e) => handleCategoryChange(e.target.value)}
                        disabled={loading}
                      >
                        {categories.length > 0 ? (
                          <>
                            {categories.map((cat) => (
                              <option key={cat.id} value={cat.name}>
                                {cat.tamilName ? `${cat.name} (${cat.tamilName})` : cat.name}
                              </option>
                            ))}
                            <option value="Others">Others</option>
                          </>
                        ) : (
                          <>
                            <option value="Vegetables">Vegetables</option>
                            <option value="Fruits">Fruits</option>
                            <option value="Others">Others</option>
                          </>
                        )}
                      </select>
                      <ChevronDown size={16} className="farmer-select-chevron" aria-hidden="true" />
                    </div>
                  </div>

                  <div className="farmer-form-field">
                    <label htmlFor="cropCatalogSelect">Crop / Product for mandi benchmark</label>
                    <div className="farmer-select-wrap">
                      <select
                        id="cropCatalogSelect"
                        className="farmer-input farmer-select"
                        value={cropId}
                        onChange={(event) => handleCropChange(event.target.value)}
                        disabled={loading}
                      >
                        <option value="">No catalog crop selected (custom)</option>
                        {visibleCrops.map((crop) => (
                          <option key={crop.id} value={crop.id}>
                            {crop.tamilName ? `${crop.name} (${crop.tamilName})` : crop.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={16} className="farmer-select-chevron" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Harvest Details */}
              <div className="farmer-form-section-card">
                <div className="farmer-section-heading">
                  <span className="farmer-step-num">02</span>
                  <div>
                    <h3>Harvest Details</h3>
                    <p>Name your produce, available stock, and quality notes.</p>
                  </div>
                </div>

                <div className="farmer-form-field">
                  <label htmlFor="productNameInput">Product name*</label>
                  <input
                    id="productNameInput"
                    type="text"
                    placeholder="e.g., Fresh Country Tomatoes"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="farmer-input"
                    disabled={loading}
                  />
                </div>

                <div className="farmer-form-row-2">
                  <div className="farmer-form-field">
                    <label htmlFor="productQtyInput">Available quantity*</label>
                    <input
                      id="productQtyInput"
                      type="number"
                      placeholder="e.g., 50"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="farmer-input"
                      disabled={loading}
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div className="farmer-form-field">
                    <label htmlFor="productUnitSelect">Unit</label>
                    <div className="farmer-select-wrap">
                      <select
                        id="productUnitSelect"
                        className="farmer-input farmer-select"
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        disabled={loading}
                      >
                        <option value="kg">kg</option>
                        <option value="piece">piece</option>
                        <option value="liter">liter</option>
                        <option value="pack">pack</option>
                      </select>
                      <ChevronDown size={16} className="farmer-select-chevron" aria-hidden="true" />
                    </div>
                  </div>
                </div>

                <div className="farmer-form-field">
                  <div className="farmer-label-row">
                    <label htmlFor="productDescriptionInput">Product description*</label>
                    <span className="farmer-char-count">{description.length} chars</span>
                  </div>
                  <textarea
                    id="productDescriptionInput"
                    placeholder="Describe harvest freshness, variety, farm origin, or packaging details..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="farmer-textarea"
                    disabled={loading}
                  ></textarea>
                </div>
              </div>

              {/* Section 3: Pricing & Mandi Guidance */}
              <div className="farmer-form-section-card">
                <div className="farmer-section-heading">
                  <span className="farmer-step-num">03</span>
                  <div>
                    <h3>Pricing &amp; Mandi Guidance</h3>
                    <p>Set a fair harvest price using local Agmarknet mandi benchmarks.</p>
                  </div>
                </div>

                {cropId && (
                  <div className="farmer-form-row-2">
                    <div className="farmer-form-field">
                      <label htmlFor="farmerDistrictInput">
                        <MapPin size={13} aria-hidden="true" /> District for mandi price*
                      </label>
                      <input
                        id="farmerDistrictInput"
                        type="text"
                        placeholder="District for mandi price*"
                        value={farmerDistrict}
                        onChange={(e) => setFarmerDistrict(e.target.value)}
                        className="farmer-input"
                        disabled={loading}
                      />
                    </div>
                    <div className="farmer-form-field">
                      <label htmlFor="marketFilterInput">Market / APMC (optional)</label>
                      <input
                        id="marketFilterInput"
                        type="text"
                        placeholder="Market / APMC (optional)"
                        value={marketFilter}
                        onChange={(e) => setMarketFilter(e.target.value)}
                        className="farmer-input"
                        disabled={loading}
                      />
                    </div>
                  </div>
                )}

                {cropId && (
                  <section className="farmer-guidance-card" aria-live="polite">
                    <div className="farmer-guidance-head">
                      <div className="farmer-guidance-title">
                        <TrendingUp size={17} aria-hidden="true" />
                        <strong>Market Price Guidance</strong>
                      </div>
                      {suggestionLoading && (
                        <span className="farmer-guidance-updating">
                          <Loader2 size={13} className="farmer-create-spin" aria-hidden="true" />
                          Updating…
                        </span>
                      )}
                    </div>

                    {!farmerDistrict.trim() ? (
                      <>
                        <p className="farmer-guidance-note">
                          Enter your district above (or set it in your farmer profile) to load the local market benchmark. You can still enter your own price.
                        </p>
                        <p className="farmer-guidance-attr">{DEFAULT_ATTRIBUTION}</p>
                      </>
                    ) : suggestionError ? (
                      <>
                        <p className="farmer-guidance-note">{suggestionError} You can still enter your own price.</p>
                        <p className="farmer-guidance-attr">{DEFAULT_ATTRIBUTION}</p>
                      </>
                    ) : suggestionLoading && !priceSuggestion ? (
                      <p className="farmer-guidance-note">Checking latest synchronized mandi prices…</p>
                    ) : priceSuggestion?.noData ? (
                      <>
                        <p className="farmer-guidance-note">
                          No mandi data is available for this crop and district. You can still enter your own price.
                        </p>
                        {priceSuggestion.asOfDate && (
                          <p className="farmer-guidance-market">Last available date: {priceSuggestion.asOfDate}</p>
                        )}
                        <p className="farmer-guidance-attr">{priceSuggestion.attribution || DEFAULT_ATTRIBUTION}</p>
                      </>
                    ) : priceSuggestion && (
                      <>
                        <p className="farmer-guidance-market">
                          {priceSuggestion.market || 'Mandi benchmark'}
                          {priceSuggestion.asOfDate ? ` · Updated ${priceSuggestion.asOfDate}` : ''}
                        </p>

                        <div className="farmer-guidance-metrics">
                          <div className="farmer-metric-box">
                            <span>Min / kg</span>
                            <strong>₹{Number(priceSuggestion.minPerKg).toFixed(2)}</strong>
                          </div>
                          <div className="farmer-metric-box">
                            <span>Modal / kg</span>
                            <strong>₹{Number(priceSuggestion.modalPerKg).toFixed(2)}</strong>
                          </div>
                          <div className="farmer-metric-box">
                            <span>Max / kg</span>
                            <strong>₹{Number(priceSuggestion.maxPerKg).toFixed(2)}</strong>
                          </div>
                          {priceSuggestion.suggestedPerKg != null && (
                            <div className="farmer-metric-box is-suggested">
                              <span>Suggested / kg</span>
                              <strong>₹{Number(priceSuggestion.suggestedPerKg).toFixed(2)}</strong>
                            </div>
                          )}
                        </div>

                        <div className="farmer-range-bar" aria-hidden="true">
                          <div className="farmer-range-track" />
                          <div
                            className="farmer-range-marker"
                            style={{ left: `${modalMarkerPercent}%` }}
                          />
                        </div>

                        {Array.isArray(priceSuggestion.reasons) && priceSuggestion.reasons.length > 0 && (
                          <ul className="farmer-guidance-reasons">
                            {priceSuggestion.reasons.map((reason) => (
                              <li key={reason}>{reason}</li>
                            ))}
                          </ul>
                        )}

                        <p className="farmer-guidance-attr">{priceSuggestion.attribution || DEFAULT_ATTRIBUTION}</p>

                        {priceSuggestion.suggestedPerKg == null ? (
                          <p className="farmer-guidance-note">
                            Market data is available, but its range does not overlap your crop minimum. You can still enter any price manually.
                          </p>
                        ) : unit === 'kg' ? (
                          <button
                            type="button"
                            className="farmer-use-suggestion-btn"
                            onClick={() => setPrice(String(Number(priceSuggestion.suggestedPerKg).toFixed(2)))}
                          >
                            <Sparkles size={15} aria-hidden="true" />
                            <span>Use suggested price</span>
                          </button>
                        ) : (
                          <p className="farmer-guidance-note">
                            The suggestion is per kg. Select kg as the listing unit to apply it directly.
                          </p>
                        )}
                      </>
                    )}
                  </section>
                )}

                <div className="farmer-form-field">
                  <label htmlFor="productPriceInput">{`Price per ${unit} (₹)*`}</label>
                  <div className="farmer-price-input-group">
                    <span className="farmer-currency-prefix" aria-hidden="true">₹</span>
                    <input
                      id="productPriceInput"
                      type="number"
                      placeholder={`Enter price per ${unit}`}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="farmer-input farmer-price-input"
                      disabled={loading}
                      min="0"
                      step="0.01"
                    />
                    <span className="farmer-unit-suffix">/ {unit}</span>
                  </div>

                  {unit === 'kg' && priceSuggestion && !priceSuggestion.noData && Number(price) > 0 && (
                    Number(price) < Number(priceSuggestion.floorPerKg) ? (
                      <small className="farmer-price-warning">
                        <AlertTriangle size={14} aria-hidden="true" />
                        Entered price is below the ₹{Number(priceSuggestion.floorPerKg).toFixed(2)}/kg floor. You can still post it.
                      </small>
                    ) : Number(price) > Number(priceSuggestion.ceilingPerKg) ? (
                      <small className="farmer-price-warning">
                        <AlertTriangle size={14} aria-hidden="true" />
                        Entered price is above the ₹{Number(priceSuggestion.ceilingPerKg).toFixed(2)}/kg mandi ceiling. You can still post it.
                      </small>
                    ) : null
                  )}
                </div>
              </div>

              {/* Action Footer */}
              <div className="farmer-create-actions">
                <button
                  type="button"
                  className="farmer-reset-btn"
                  onClick={handleReset}
                  disabled={loading}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>Reset Form</span>
                </button>
                <Motion.button
                  type="button"
                  className="farmer-submit-btn"
                  onClick={handleSubmit}
                  disabled={loading}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.99 }}
                >
                  {loading ? (
                    <>
                      <Loader2 size={17} className="farmer-create-spin" aria-hidden="true" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Send size={16} aria-hidden="true" />
                      <span>Share Product</span>
                    </>
                  )}
                </Motion.button>
              </div>
            </section>
          </div>
        </Motion.div>
      </div>
    </MotionConfig>
  );
};

export default CreatePost;
