import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setSelectedImg(URL.createObjectURL(file));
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

  return (
    <div className="create-post-container">
      <div className="post-modal">
        <div className="modal-header">
          <h3>Create new post</h3>
          <button className="close-btn" onClick={() => navigate('/profile-feed')}>✕</button>
        </div>

        <div className="modal-content">
          {!selectedImg ? (
            <div className="upload-area">
              <div className="upload-icon">📁</div>
              <p>Select a product photo</p>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageChange}
                hidden
                accept="image/*"
              />
              <label onClick={() => fileInputRef.current?.click()} className="action-btn">
                Select from computer
              </label>
            </div>
          ) : (
            <div className="preview-area">
              <img src={selectedImg} alt="Preview" className="post-preview" />

              <div className="form-group">
                <label htmlFor="productCategorySelect" className="price-suggestion-label">Category</label>
                {categoryLoadError && (
                  <small style={{ display: 'block', color: '#fca5a5', marginBottom: '4px' }}>
                    Categories could not be loaded; showing the default list.
                  </small>
                )}
                <select
                  id="productCategorySelect"
                  className="product-input"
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
              </div>

              <div className="form-group">
                <label htmlFor="cropCatalogSelect" className="price-suggestion-label">Crop / Product for mandi benchmark</label>
                <select
                  id="cropCatalogSelect"
                  className="product-input"
                  value={cropId}
                  onChange={(event) => handleCropChange(event.target.value)}
                  disabled={loading}
                >
                  <option value="">No catalog crop selected (custom product)</option>
                  {visibleCrops.map((crop) => (
                    <option key={crop.id} value={crop.id}>
                      {crop.tamilName ? `${crop.name} (${crop.tamilName})` : crop.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <input
                  type="text"
                  placeholder="Product name*"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="product-input"
                  disabled={loading}
                />
              </div>

              {cropId && (
                <div className="form-group">
                  <div className="field-row">
                    <input
                      type="text"
                      placeholder="District for mandi price*"
                      value={farmerDistrict}
                      onChange={(e) => setFarmerDistrict(e.target.value)}
                      className="product-input"
                      disabled={loading}
                    />
                    <input
                      type="text"
                      placeholder="Market / APMC (optional)"
                      value={marketFilter}
                      onChange={(e) => setMarketFilter(e.target.value)}
                      className="product-input"
                      disabled={loading}
                    />
                  </div>
                </div>
              )}

              {cropId && (
                <section className="price-suggestion-card" aria-live="polite">
                  <div className="price-suggestion-heading">
                    <strong>Market price guidance</strong>
                    {suggestionLoading && <span>Updating…</span>}
                  </div>
                  {!farmerDistrict.trim() ? (
                    <>
                      <p className="suggestion-neutral">Enter your district above (or set it in your farmer profile) to load the local market benchmark. You can still enter your own price.</p>
                      <p className="suggestion-attribution">{DEFAULT_ATTRIBUTION}</p>
                    </>
                  ) : suggestionError ? (
                    <>
                      <p className="suggestion-neutral">{suggestionError} You can still enter your own price.</p>
                      <p className="suggestion-attribution">{DEFAULT_ATTRIBUTION}</p>
                    </>
                  ) : suggestionLoading && !priceSuggestion ? (
                    <p className="suggestion-neutral">Checking latest synchronized mandi prices…</p>
                  ) : priceSuggestion?.noData ? (
                    <>
                      <p className="suggestion-neutral">No mandi data is available for this crop and district. You can still enter your own price.</p>
                      {priceSuggestion.asOfDate && (
                        <p className="suggestion-market-line">Last available date: {priceSuggestion.asOfDate}</p>
                      )}
                      <p className="suggestion-attribution">{priceSuggestion.attribution || DEFAULT_ATTRIBUTION}</p>
                    </>
                  ) : priceSuggestion && (
                    <>
                      <p className="suggestion-market-line">
                        {priceSuggestion.market || 'Mandi benchmark'}
                        {priceSuggestion.asOfDate ? ` · Updated ${priceSuggestion.asOfDate}` : ''}
                      </p>
                      <div className="suggestion-price-grid four-col">
                        <div><span>Min / kg</span><strong>₹{Number(priceSuggestion.minPerKg).toFixed(2)}</strong></div>
                        <div><span>Modal / kg</span><strong>₹{Number(priceSuggestion.modalPerKg).toFixed(2)}</strong></div>
                        <div><span>Max / kg</span><strong>₹{Number(priceSuggestion.maxPerKg).toFixed(2)}</strong></div>
                        {priceSuggestion.suggestedPerKg != null && (
                          <div><span>Suggested / kg</span><strong className="suggestion-highlight">₹{Number(priceSuggestion.suggestedPerKg).toFixed(2)}</strong></div>
                        )}
                      </div>
                      <ul className="suggestion-reasons">{priceSuggestion.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
                      <p className="suggestion-attribution">{priceSuggestion.attribution || DEFAULT_ATTRIBUTION}</p>
                      {priceSuggestion.suggestedPerKg == null ? (
                        <p className="suggestion-neutral">Market data is available, but its range does not overlap your crop minimum. You can still enter any price manually.</p>
                      ) : unit === 'kg' ? (
                        <button type="button" className="use-suggestion-button" onClick={() => setPrice(String(Number(priceSuggestion.suggestedPerKg).toFixed(2)))}>
                          Use suggested price
                        </button>
                      ) : (
                        <p className="suggestion-neutral">The suggestion is per kg. Select kg as the listing unit to apply it directly.</p>
                      )}
                    </>
                  )}
                </section>
              )}

              <div className="form-group">
                <div className="field-row">
                  <input
                    type="number"
                    placeholder="Available quantity*"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="product-input"
                    disabled={loading}
                    min="0"
                    step="0.01"
                  />
                  <select
                    className="product-input"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    disabled={loading}
                  >
                    <option value="kg">kg</option>
                    <option value="piece">piece</option>
                    <option value="liter">liter</option>
                    <option value="pack">pack</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <input
                  type="number"
                  placeholder={`Price per ${unit} (₹)*`}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="product-input"
                  disabled={loading}
                  min="0"
                  step="0.01"
                />
                {unit === 'kg' && priceSuggestion && !priceSuggestion.noData && Number(price) > 0 && (
                  Number(price) < Number(priceSuggestion.floorPerKg) ? (
                    <small className="price-warning">Entered price is below the ₹{Number(priceSuggestion.floorPerKg).toFixed(2)}/kg floor. You can still post it.</small>
                  ) : Number(price) > Number(priceSuggestion.ceilingPerKg) ? (
                    <small className="price-warning">Entered price is above the ₹{Number(priceSuggestion.ceilingPerKg).toFixed(2)}/kg mandi ceiling. You can still post it.</small>
                  ) : null
                )}
              </div>

              <div className="form-group">
                <textarea
                  placeholder="Product description*"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="caption-input"
                  disabled={loading}
                ></textarea>
              </div>
            </div>
          )}
        </div>

        {selectedImg && (
          <div className="modal-footer">
            <button className="cancel-btn" onClick={handleReset} disabled={loading}>Change Image</button>
            <button className="share-btn" onClick={handleSubmit} disabled={loading}>
              {loading ? 'Uploading...' : 'Share'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreatePost;
