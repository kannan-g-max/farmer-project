import React, { useEffect, useEffectEvent, useMemo, useState } from 'react';
import './AdminDashboard.css';

const apiBase = 'http://localhost:8080/api/admin';

const formatDate = (value) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
};

const emptyDashboard = {
  totalApplications: 0,
  pendingApplications: 0,
  approvedApplications: 0,
  rejectedApplications: 0,
  totalFarmers: 0,
  activeFarmers: 0,
  totalRiders: 0,
  activeRiders: 0,
  totalUsers: 0,
  activeUsers: 0,
  totalAdmins: 0,
  activeAdmins: 0,
  totalOrders: 0,
  totalProducts: 0
};

export default function AdminDashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(emptyDashboard);
  const [applications, setApplications] = useState([]);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [farmers, setFarmers] = useState([]);
  const [riders, setRiders] = useState([]);
  const [users, setUsers] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [selectedRegistration, setSelectedRegistration] = useState(null);
  const [registrationDetail, setRegistrationDetail] = useState(null);
  const [registrationRole, setRegistrationRole] = useState('');
  const [reviewChecklist, setReviewChecklist] = useState({
    nameMatches: false,
    documentValid: false,
    licenceNotExpired: false,
    vehicleNumberMatches: false
  });
  const [rejectionReason, setRejectionReason] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [priceSync, setPriceSync] = useState(null);
  const [priceRefreshing, setPriceRefreshing] = useState(false);
  const [scheduleMode, setScheduleMode] = useState('DAILY');
  const [scheduleTime, setScheduleTime] = useState('06:00');
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [categories, setCategories] = useState([]);
  const [crops, setCrops] = useState([]);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', tamilName: '', description: '' });
  const [editingCropId, setEditingCropId] = useState(null);
  const [savingCatalog, setSavingCatalog] = useState(false);
  const [cropForm, setCropForm] = useState({
    name: '',
    tamilName: '',
    categoryId: '',
    agmarknetCommodity: '',
    commodityAliases: '',
    minPricePerKg: '15.00',
    shelfLifeHours: '72',
    defaultUnit: 'kg'
  });

  const headers = useMemo(() => {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const fetchJson = async (path, options = {}) => {
    const response = await fetch(`${apiBase}${path}`, {
      ...options,
      headers: {
        ...headers,
        ...(options.headers || {})
      }
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }
    return data;
  };

  const loadOverview = async () => {
    const data = await fetchJson('/dashboard');
    setDashboard(data);
  };

  const loadApplications = async () => {
    const data = await fetchJson('/farmer-applications');
    setApplications(data);
    if (!selectedApplication && data.length > 0) {
      setSelectedApplication(data[0]);
    }
  };

  const loadAccounts = async () => {
    const [farmerData, riderData, userData, adminData] = await Promise.all([
      fetchJson('/farmers'),
      fetchJson('/riders'),
      fetchJson('/users'),
      fetchJson('/admins')
    ]);
    setFarmers(farmerData);
    setRiders(riderData);
    setUsers(userData);
    setAdmins(adminData);
  };

  const loadRegistrations = async () => {
    const query = registrationRole ? `?role=${encodeURIComponent(registrationRole)}` : '';
    const data = await fetchJson(`/registrations${query}`);
    setRegistrations(data);
  };

  const loadPriceSyncStatus = async () => {
    const data = await fetchJson('/price/status');
    setPriceSync(data);
    setScheduleMode(data.refreshMode || 'DAILY');
    setScheduleTime(data.dailyTime || '06:00');
  };

  const loadCatalog = async () => {
    const [catData, cropData] = await Promise.all([
      fetchJson('/categories'),
      fetchJson('/crops')
    ]);
    setCategories(catData);
    setCrops(cropData);
  };

  const loadRegistrationDetail = async (registration) => {
    setSelectedRegistration(registration);
    setRegistrationDetail(null);
    setRejectionReason('');
    setReviewChecklist({ nameMatches: false, documentValid: false, licenceNotExpired: false, vehicleNumberMatches: false });
    const data = await fetchJson(`/registrations/${registration.role}/${registration.id}`);
    setRegistrationDetail(data);
  };

  const refreshAll = async () => {
    setLoading(true);
    try {
      await Promise.all([loadOverview(), loadApplications(), loadAccounts()]);
    } catch (error) {
      setNotice(error.message || 'Unable to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const refreshAllEvent = useEffectEvent(refreshAll);
  const loadRegistrationsEvent = useEffectEvent(loadRegistrations);
  const loadPriceSyncEvent = useEffectEvent(loadPriceSyncStatus);
  const loadCatalogEvent = useEffectEvent(loadCatalog);

  useEffect(() => {
    refreshAllEvent();
  }, []);

  useEffect(() => {
    if (activeTab === 'registrations') {
      loadRegistrationsEvent().catch((error) => setNotice(error.message || 'Unable to load registrations'));
    } else if (activeTab === 'prices') {
      loadPriceSyncEvent().catch((error) => setNotice(error.message || 'Unable to load market price status'));
    } else if (activeTab === 'catalog') {
      loadCatalogEvent().catch((error) => setNotice(error.message || 'Unable to load catalog'));
    }
  }, [activeTab, registrationRole]);

  const showMessage = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 4500);
  };

  const approveApplication = async (applicationId) => {
    try {
      const result = await fetchJson(`/farmer-applications/${applicationId}/approve`, { method: 'POST' });
      showMessage(`${result.message}${result.generatedFarmerId ? ` | ID: ${result.generatedFarmerId}` : ''}`);
      await refreshAll();
    } catch (error) {
      showMessage(error.message);
    }
  };

  const rejectApplication = async (applicationId) => {
    try {
      const result = await fetchJson(`/farmer-applications/${applicationId}/reject`, { method: 'POST' });
      showMessage(result.message);
      await refreshAll();
    } catch (error) {
      showMessage(error.message);
    }
  };

  const toggleAccount = async (kind, account) => {
    try {
      const result = await fetchJson(`/${kind}/${account.id}/status?active=${!account.active}`, { method: 'PUT' });
      showMessage(result.message);
      await refreshAll();
    } catch (error) {
      showMessage(error.message);
    }
  };

  const reviewRegistration = async (decision) => {
    if (!selectedRegistration) return;
    const base = `/registrations/${selectedRegistration.role}/${selectedRegistration.id}`;
    try {
      if (decision === 'approve') {
        const detail = await fetchJson(`${base}/approve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(reviewChecklist)
        });
        setRegistrationDetail(detail);
        showMessage('Registration approved');
      } else {
        const detail = await fetchJson(`${base}/reject`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: rejectionReason })
        });
        setRegistrationDetail(detail);
        showMessage('Registration rejected');
      }
      await loadRegistrations();
    } catch (error) {
      showMessage(error.message || 'Review could not be saved');
    }
  };

  const downloadDocument = async (document) => {
    try {
      const response = await fetch(`http://localhost:8080${document.downloadUrl}`, { headers });
      if (!response.ok) throw new Error('Document download failed');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = window.document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = document.originalName;
      anchor.click();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      showMessage(error.message || 'Document download failed');
    }
  };

  const setChecklistItem = (key, checked) => {
    setReviewChecklist((current) => ({ ...current, [key]: checked }));
  };

  const triggerPriceRefresh = async () => {
    setPriceRefreshing(true);
    try {
      const result = await fetchJson('/price/refresh', { method: 'POST' });
      showMessage(
        `${result.message || 'Market prices refreshed'} (Fetched ${result.fetched}, Inserted ${result.inserted}, Updated ${result.updated}, Deleted ${result.deleted})`
      );
      await loadPriceSyncStatus();
    } catch (error) {
      showMessage(error.message || 'Market price refresh failed');
      await loadPriceSyncStatus().catch(() => {});
    } finally {
      setPriceRefreshing(false);
    }
  };

  const savePriceSchedule = async (event) => {
    event.preventDefault();
    setSavingSchedule(true);
    try {
      const updated = await fetchJson('/price/schedule', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshMode: scheduleMode, dailyTime: scheduleTime })
      });
      setPriceSync(updated);
      showMessage(`Schedule saved (${updated.refreshMode}${updated.refreshMode === 'DAILY' ? ` at ${updated.dailyTime} IST` : ''})`);
    } catch (error) {
      showMessage(error.message || 'Unable to save refresh schedule');
    } finally {
      setSavingSchedule(false);
    }
  };

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCategoryForm({ name: '', tamilName: '', description: '' });
  };

  const saveCategory = async (event) => {
    event.preventDefault();
    if (savingCatalog) return;
    setSavingCatalog(true);
    try {
      const path = editingCategoryId ? `/categories/${editingCategoryId}` : '/categories';
      const method = editingCategoryId ? 'PUT' : 'POST';
      await fetchJson(path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(categoryForm)
      });
      showMessage(editingCategoryId ? 'Category updated' : 'Category created');
      resetCategoryForm();
      try {
        await loadCatalog();
      } catch {
        showMessage('Saved, but the catalog could not be refreshed. Reload the page to see it.');
      }
    } catch (error) {
      showMessage(error.message || 'Unable to save category');
    } finally {
      setSavingCatalog(false);
    }
  };

  const toggleCategoryStatus = async (categoryItem) => {
    if (savingCatalog) return;
    setSavingCatalog(true);
    try {
      await fetchJson(`/categories/${categoryItem.id}/status?active=${!categoryItem.active}`, { method: 'PUT' });
      showMessage(`Category ${categoryItem.active ? 'deactivated' : 'activated'}`);
      try {
        await loadCatalog();
      } catch {
        showMessage('Status updated, but the catalog could not be refreshed.');
      }
    } catch (error) {
      showMessage(error.message || 'Unable to update category status');
    } finally {
      setSavingCatalog(false);
    }
  };

  const startEditCategory = (categoryItem) => {
    setEditingCategoryId(categoryItem.id);
    setCategoryForm({
      name: categoryItem.name || '',
      tamilName: categoryItem.tamilName || '',
      description: categoryItem.description || ''
    });
  };

  const resetCropForm = () => {
    setEditingCropId(null);
    setCropForm({
      name: '',
      tamilName: '',
      categoryId: categories[0]?.id ? String(categories[0].id) : '',
      agmarknetCommodity: '',
      commodityAliases: '',
      minPricePerKg: '15.00',
      shelfLifeHours: '72',
      defaultUnit: 'kg'
    });
  };

  const saveCrop = async (event) => {
    event.preventDefault();
    if (savingCatalog) return;
    setSavingCatalog(true);
    try {
      const path = editingCropId ? `/crops/${editingCropId}` : '/crops';
      const method = editingCropId ? 'PUT' : 'POST';
      await fetchJson(path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...cropForm,
          categoryId: cropForm.categoryId ? Number(cropForm.categoryId) : null,
          minPricePerKg: Number(cropForm.minPricePerKg),
          shelfLifeHours: Number(cropForm.shelfLifeHours)
        })
      });
      showMessage(editingCropId ? 'Crop updated' : 'Crop created');
      resetCropForm();
      try {
        await loadCatalog();
      } catch {
        showMessage('Saved, but the catalog could not be refreshed. Reload the page to see it.');
      }
    } catch (error) {
      showMessage(error.message || 'Unable to save crop');
    } finally {
      setSavingCatalog(false);
    }
  };

  const toggleCropStatus = async (cropItem) => {
    if (savingCatalog) return;
    setSavingCatalog(true);
    try {
      await fetchJson(`/crops/${cropItem.id}/status?active=${!cropItem.active}`, { method: 'PUT' });
      showMessage(`Crop ${cropItem.active ? 'deactivated' : 'activated'}`);
      try {
        await loadCatalog();
      } catch {
        showMessage('Status updated, but the catalog could not be refreshed.');
      }
    } catch (error) {
      showMessage(error.message || 'Unable to update crop status');
    } finally {
      setSavingCatalog(false);
    }
  };

  const startEditCrop = (cropItem) => {
    setEditingCropId(cropItem.id);
    setCropForm({
      name: cropItem.name || '',
      tamilName: cropItem.tamilName || '',
      categoryId: cropItem.categoryId ? String(cropItem.categoryId) : '',
      agmarknetCommodity: cropItem.agmarknetCommodity || '',
      commodityAliases: cropItem.commodityAliases || '',
      minPricePerKg: cropItem.minPricePerKg != null ? String(cropItem.minPricePerKg) : '15.00',
      shelfLifeHours: cropItem.shelfLifeHours != null ? String(cropItem.shelfLifeHours) : '72',
      defaultUnit: cropItem.defaultUnit || 'kg'
    });
  };

  const filteredCatalogCrops = crops.filter((crop) => {
    const matchesCategory = !catalogCategoryFilter || String(crop.categoryId || '') === catalogCategoryFilter;
    const term = catalogSearch.trim().toLowerCase();
    const matchesSearch = !term
      || crop.name?.toLowerCase().includes(term)
      || crop.tamilName?.toLowerCase().includes(term)
      || crop.agmarknetCommodity?.toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  });

  const canApprove = reviewChecklist.nameMatches && reviewChecklist.documentValid
    && (selectedRegistration?.role !== 'RIDER'
      || (reviewChecklist.licenceNotExpired && reviewChecklist.vehicleNumberMatches));

  const accountSections = {
    farmers,
    riders,
    users,
    admins
  };

  return (
    <div className="admin-dashboard-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand-zone">
          <h2>Farmer<span>AGRI</span></h2>
          <span className="role-pill admin">ADMIN</span>
        </div>

        <nav className="admin-sidebar-nav">
          {[
            ['overview', '📊', 'Overview'],
            ['prices', '📈', 'Market Prices'],
            ['catalog', '🌾', 'Categories & Crops'],
            ['registrations', '🗂️', 'Registrations'],
            ['applications', '📄', 'Applications'],
            ['farmers', '🚜', 'Farmers'],
            ['riders', '🚚', 'Riders'],
            ['users', '🧑‍💼', 'Users'],
            ['admins', '🛡️', 'Admins']
          ].map(([tab, icon, label]) => (
            <button
              key={tab}
              type="button"
              className={`admin-nav-item ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {icon}
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <button type="button" className="admin-logout-btn" onClick={onLogout}>
            🚪 Logout
          </button>
        </div>
      </aside>

      <main className="admin-main-viewport">
        <header className="admin-top-strip">
          <div>
            <p className="section-kicker">Platform control center</p>
            <h1>Admin Dashboard</h1>
            <p className="section-summary">Approve farmers, manage roles, and monitor the platform from one place.</p>
          </div>
          {notice && <div className="admin-notice">{notice}</div>}
        </header>

        {loading ? (
          <div className="admin-loading-card">Loading admin data...</div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <section className="admin-overview-grid">
                {[
                  ['Applications', dashboard.totalApplications],
                  ['Pending', dashboard.pendingApplications],
                  ['Farmers', dashboard.totalFarmers],
                  ['Riders', dashboard.totalRiders],
                  ['Users', dashboard.totalUsers],
                  ['Orders', dashboard.totalOrders]
                ].map(([label, value]) => (
                  <article key={label} className="admin-stat-card">
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </article>
                ))}
              </section>
            )}

            {activeTab === 'prices' && (
              <section className="admin-market-panel">
                <div className="admin-detail-card">
                  <div className="card-heading-row">
                    <div>
                      <p className="section-kicker">Agmarknet / data.gov.in synchronization</p>
                      <h2>Market Price Management</h2>
                    </div>
                    <button
                      type="button"
                      className="approve-btn"
                      onClick={triggerPriceRefresh}
                      disabled={priceRefreshing || priceSync?.status === 'In Progress'}
                    >
                      {priceRefreshing || priceSync?.status === 'In Progress'
                        ? 'Synchronizing...'
                        : 'Refresh Market Prices Now'}
                    </button>
                  </div>

                  <div className="admin-overview-grid admin-sync-stats">
                    <article className="admin-stat-card compact">
                      <span>Sync Status</span>
                      <strong>
                        <span className={`status-pill ${String(priceSync?.status || 'pending').toLowerCase().replace(/\s+/g, '-')}`}>
                          {priceRefreshing ? 'In Progress' : (priceSync?.status || 'Loading...')}
                        </span>
                      </strong>
                    </article>
                    <article className="admin-stat-card compact">
                      <span>Last Successful Sync</span>
                      <strong className="sync-time-value">{formatDate(priceSync?.lastSuccessAt)}</strong>
                    </article>
                    <article className="admin-stat-card compact">
                      <span>Next Scheduled Refresh</span>
                      <strong className="sync-time-value">
                        {priceSync?.refreshMode === 'MANUAL' ? 'Manual refresh only' : formatDate(priceSync?.nextScheduledAt)}
                      </strong>
                    </article>
                    <article className="admin-stat-card compact">
                      <span>Active Market Rows</span>
                      <strong>{priceSync?.activeRecordCount ?? 0}</strong>
                    </article>
                  </div>

                  <div className="sync-counts-strip">
                    <span>Fetched: <strong>{priceSync?.lastFetched ?? 0}</strong></span>
                    <span>Inserted: <strong>{priceSync?.lastInserted ?? 0}</strong></span>
                    <span>Updated: <strong>{priceSync?.lastUpdated ?? 0}</strong></span>
                    <span>Deleted: <strong>{priceSync?.lastDeleted ?? 0}</strong></span>
                    <span>Skipped: <strong>{priceSync?.lastSkipped ?? 0}</strong></span>
                  </div>

                  {priceSync?.lastError && (
                    <div className="sync-error-banner">
                      <strong>Last Sync Error:</strong> {priceSync.lastError}
                    </div>
                  )}

                  <form className="sync-schedule-form" onSubmit={savePriceSchedule}>
                    <label>
                      Refresh Frequency
                      <select value={scheduleMode} onChange={(e) => setScheduleMode(e.target.value)}>
                        <option value="DAILY">Daily (Automatic)</option>
                        <option value="MANUAL">Manual refresh</option>
                      </select>
                    </label>
                    {scheduleMode === 'DAILY' && (
                      <label>
                        Daily Refresh Time (IST)
                        <input type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} required />
                      </label>
                    )}
                    <button type="submit" className="approve-btn" disabled={savingSchedule}>
                      {savingSchedule ? 'Saving...' : 'Save Schedule'}
                    </button>
                  </form>
                </div>

                <div className="admin-detail-card">
                  <div className="card-heading-row">
                    <h2>Synchronization Logs</h2>
                    <span>{(priceSync?.logs || []).length} recent runs</span>
                  </div>
                  {(priceSync?.logs || []).length === 0 ? (
                    <p className="empty-state-text">No synchronization runs recorded yet.</p>
                  ) : (
                    <div className="sync-log-table-wrap">
                      <table className="sync-log-table">
                        <thead>
                          <tr>
                            <th>Started</th>
                            <th>Trigger</th>
                            <th>Status</th>
                            <th>Fetched</th>
                            <th>Inserted</th>
                            <th>Updated</th>
                            <th>Deleted</th>
                            <th>Details</th>
                          </tr>
                        </thead>
                        <tbody>
                          {priceSync.logs.map((logItem) => (
                            <tr key={logItem.id}>
                              <td>{formatDate(logItem.startedAt)}</td>
                              <td>{logItem.triggerType} ({logItem.triggeredBy || 'SYSTEM'})</td>
                              <td>
                                <span className={`status-pill ${String(logItem.status || '').toLowerCase().replace(/\s+/g, '-')}`}>
                                  {logItem.status}
                                </span>
                              </td>
                              <td>{logItem.recordsFetched}</td>
                              <td>{logItem.recordsInserted}</td>
                              <td>{logItem.recordsUpdated}</td>
                              <td>{logItem.recordsDeleted}</td>
                              <td className="sync-log-error-cell">{logItem.errorMessage || 'OK'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            )}

            {activeTab === 'catalog' && (
              <section className="admin-split-panel catalog-management-panel">
                <div className="admin-list-card">
                  <div className="card-heading-row">
                    <h2>Product Categories ({categories.length})</h2>
                    {editingCategoryId && (
                      <button type="button" className="catalog-secondary-btn" onClick={resetCategoryForm}>New Category</button>
                    )}
                  </div>
                  <form className="catalog-form" onSubmit={saveCategory}>
                    <input
                      type="text"
                      placeholder="Category name (English)*"
                      value={categoryForm.name}
                      onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                      required
                    />
                    <input
                      type="text"
                      placeholder="Tamil name (தமிழ்)"
                      value={categoryForm.tamilName}
                      onChange={(e) => setCategoryForm({ ...categoryForm, tamilName: e.target.value })}
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={categoryForm.description}
                      onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                    />
                    <button type="submit" className="approve-btn" disabled={savingCatalog}>
                      {savingCatalog ? 'Saving...' : editingCategoryId ? 'Update Category' : 'Add Category'}
                    </button>
                  </form>

                  <div className="admin-record-list">
                    {categories.map((cat) => (
                      <div key={cat.id} className="admin-record-item catalog-item-row">
                        <div>
                          <strong>{cat.name}{cat.tamilName ? ` (${cat.tamilName})` : ''}</strong>
                          <p>{cat.description || 'No description'}</p>
                        </div>
                        <div className="catalog-row-actions">
                          <span className={`status-pill ${cat.active ? 'active' : 'inactive'}`}>
                            {cat.active ? 'Active' : 'Inactive'}
                          </span>
                          <button type="button" className="catalog-secondary-btn" disabled={savingCatalog} onClick={() => startEditCategory(cat)}>Edit</button>
                          <button type="button" className="catalog-secondary-btn" disabled={savingCatalog} onClick={() => toggleCategoryStatus(cat)}>
                            {cat.active ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="admin-detail-card">
                  <div className="card-heading-row">
                    <h2>Crops &amp; Products ({filteredCatalogCrops.length})</h2>
                    {editingCropId && (
                      <button type="button" className="catalog-secondary-btn" onClick={resetCropForm}>New Crop</button>
                    )}
                  </div>
                  <form className="catalog-form two-col" onSubmit={saveCrop}>
                    <input
                      type="text"
                      placeholder="Crop name (English)*"
                      value={cropForm.name}
                      onChange={(e) => setCropForm({ ...cropForm, name: e.target.value })}
                      required
                    />
                    <input
                      type="text"
                      placeholder="Tamil name (தமிழ்)"
                      value={cropForm.tamilName}
                      onChange={(e) => setCropForm({ ...cropForm, tamilName: e.target.value })}
                    />
                    <select
                      value={cropForm.categoryId}
                      onChange={(e) => setCropForm({ ...cropForm, categoryId: e.target.value })}
                    >
                      <option value="">Select category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Agmarknet commodity name"
                      value={cropForm.agmarknetCommodity}
                      onChange={(e) => setCropForm({ ...cropForm, agmarknetCommodity: e.target.value })}
                    />
                    <input
                      type="text"
                      className="full-span"
                      placeholder="Agmarknet aliases (comma-separated)"
                      value={cropForm.commodityAliases}
                      onChange={(e) => setCropForm({ ...cropForm, commodityAliases: e.target.value })}
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Min price / kg (₹)*"
                      value={cropForm.minPricePerKg}
                      onChange={(e) => setCropForm({ ...cropForm, minPricePerKg: e.target.value })}
                      required
                    />
                    <input
                      type="number"
                      min="1"
                      placeholder="Shelf life (hours)*"
                      value={cropForm.shelfLifeHours}
                      onChange={(e) => setCropForm({ ...cropForm, shelfLifeHours: e.target.value })}
                      required
                    />
                    <button type="submit" className="approve-btn full-span" disabled={savingCatalog}>
                      {savingCatalog ? 'Saving...' : editingCropId ? 'Update Crop' : 'Add Crop'}
                    </button>
                  </form>

                  <div className="catalog-filter-row">
                    <input
                      type="text"
                      placeholder="Search crops or Agmarknet names..."
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                    />
                    <select value={catalogCategoryFilter} onChange={(e) => setCatalogCategoryFilter(e.target.value)}>
                      <option value="">All categories</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="admin-record-list catalog-crop-list">
                    {filteredCatalogCrops.map((crop) => (
                      <div key={crop.id} className="admin-record-item catalog-item-row">
                        <div>
                          <strong>{crop.name}{crop.tamilName ? ` (${crop.tamilName})` : ''}</strong>
                          <p>
                            {crop.categoryName || 'Uncategorized'} · Agmarknet: {crop.agmarknetCommodity || crop.name} · Min ₹{crop.minPricePerKg}/kg · Shelf {crop.shelfLifeHours}h
                          </p>
                        </div>
                        <div className="catalog-row-actions">
                          <span className={`status-pill ${crop.active ? 'active' : 'inactive'}`}>
                            {crop.active ? 'Active' : 'Inactive'}
                          </span>
                          <button type="button" className="catalog-secondary-btn" disabled={savingCatalog} onClick={() => startEditCrop(crop)}>Edit</button>
                          <button type="button" className="catalog-secondary-btn" disabled={savingCatalog} onClick={() => toggleCropStatus(crop)}>
                            {crop.active ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'applications' && (
              <section className="admin-split-panel">
                <div className="admin-list-card">
                  <div className="card-heading-row">
                    <h2>Farmer Applications</h2>
                    <span>{applications.length} records</span>
                  </div>
                  <div className="admin-record-list">
                    {applications.map((application) => (
                      <button
                        key={application.id}
                        type="button"
                        className={`admin-record-item ${selectedApplication?.id === application.id ? 'selected' : ''}`}
                        onClick={() => setSelectedApplication(application)}
                      >
                        <div>
                          <strong>{application.name}</strong>
                          <p>{application.location}</p>
                        </div>
                        <span className={`status-pill ${String(application.status || '').toLowerCase()}`}>{application.status}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="admin-detail-card">
                  {selectedApplication ? (
                    <>
                      <div className="card-heading-row">
                        <h2>Application Details</h2>
                        <span>{formatDate(selectedApplication.createdAt)}</span>
                      </div>
                      <div className="detail-grid">
                        <div><label>Name</label><p>{selectedApplication.name}</p></div>
                        <div><label>Phone</label><p>{selectedApplication.phone}</p></div>
                        <div><label>Location</label><p>{selectedApplication.location}</p></div>
                        <div><label>Status</label><p>{selectedApplication.status}</p></div>
                        <div><label>Land Patta</label><p>{selectedApplication.landPattaNo}</p></div>
                        <div><label>Kisan Card</label><p>{selectedApplication.kisanCardNo}</p></div>
                        <div><label>Co-op Society</label><p>{selectedApplication.coopSocietyNo}</p></div>
                      </div>
                      <div className="admin-action-row">
                        <button type="button" className="approve-btn" onClick={() => approveApplication(selectedApplication.id)} disabled={selectedApplication.status !== 'PENDING'}>
                          Approve
                        </button>
                        <button type="button" className="reject-btn" onClick={() => rejectApplication(selectedApplication.id)} disabled={selectedApplication.status !== 'PENDING'}>
                          Reject
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="empty-state-text">Select an application to inspect its details.</p>
                  )}
                </div>
              </section>
            )}

            {activeTab === 'registrations' && (
              <section className="admin-split-panel registration-review-panel">
                <div className="admin-list-card">
                  <div className="card-heading-row">
                    <h2>Pending registrations</h2>
                    <select aria-label="Filter by role" value={registrationRole} onChange={(event) => setRegistrationRole(event.target.value)}>
                      <option value="">All roles</option>
                      <option value="FARMER">Farmers</option>
                      <option value="VENDOR">Vendors</option>
                      <option value="RIDER">Riders</option>
                    </select>
                  </div>
                  <div className="admin-record-list">
                    {registrations.map((registration) => (
                      <button
                        key={`${registration.role}-${registration.id}`}
                        type="button"
                        className={`admin-record-item ${selectedRegistration?.id === registration.id && selectedRegistration?.role === registration.role ? 'selected' : ''}`}
                        onClick={() => loadRegistrationDetail(registration)}
                      >
                        <div><strong>{registration.name}</strong><p>{registration.role} · {registration.identifier}</p></div>
                        <span className="status-pill pending">{registration.status}</span>
                      </button>
                    ))}
                    {registrations.length === 0 && <p className="empty-state-text">No pending registrations for this filter.</p>}
                  </div>
                </div>

                <div className="admin-detail-card registration-review-detail">
                  {!registrationDetail ? <p className="empty-state-text">Select a pending registration to review.</p> : (
                    <>
                      <div className="card-heading-row">
                        <div><p className="section-kicker">{registrationDetail.role}</p><h2>{registrationDetail.identifier}</h2></div>
                        <span className={`status-pill ${registrationDetail.status.toLowerCase()}`}>{registrationDetail.status}</span>
                      </div>
                      <div className="detail-grid">
                        {Object.entries(registrationDetail.details || {}).map(([label, value]) => (
                          <div key={label}><label>{label.replace(/[A-Z]/g, (letter) => ` ${letter}`).replace(/^./, (letter) => letter.toUpperCase())}</label><p>{value || 'N/A'}</p></div>
                        ))}
                      </div>
                      {registrationDetail.vehicle && (
                        <div className="registration-vehicle-detail">
                          <strong>Vehicle</strong>
                          <span>{registrationDetail.vehicle.vehicleType}</span>
                          <span>{registrationDetail.vehicle.registrationNumber}</span>
                          <span>{registrationDetail.vehicle.maxPayloadKg} kg</span>
                          <span>Verified: {registrationDetail.vehicle.verified ? 'Yes' : 'No'}</span>
                        </div>
                      )}
                      <div className="registration-document-list">
                        <h3>Submitted documents</h3>
                        {(registrationDetail.documents || []).map((document) => (
                          <div className="registration-document-row" key={document.id}>
                            <span>{document.documentType.replaceAll('_', ' ')}</span>
                            <span>{document.originalName}</span>
                            <button type="button" onClick={() => downloadDocument(document)}>Download</button>
                          </div>
                        ))}
                      </div>
                      {registrationDetail.status === 'PENDING' && (
                        <>
                          <div className="registration-checklist">
                            <h3>Review checklist</h3>
                            {[
                              ['nameMatches', 'Applicant name matches submitted details'],
                              ['documentValid', 'Document is legible and valid'],
                              ...(registrationDetail.role === 'RIDER' ? [
                                ['licenceNotExpired', 'Driving licence is not expired'],
                                ['vehicleNumberMatches', 'Vehicle number matches the RC']
                              ] : [])
                            ].map(([key, label]) => (
                              <label key={key}>
                                <input type="checkbox" checked={reviewChecklist[key]} onChange={(event) => setChecklistItem(key, event.target.checked)} />
                                {label}
                              </label>
                            ))}
                          </div>
                          <div className="admin-action-row">
                            <button type="button" className="approve-btn" disabled={!canApprove} onClick={() => reviewRegistration('approve')}>Approve</button>
                          </div>
                          <label className="registration-rejection-field">Rejection reason<textarea value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} rows="2" required /></label>
                          <button type="button" className="reject-btn" disabled={!rejectionReason.trim()} onClick={() => reviewRegistration('reject')}>Reject registration</button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </section>
            )}

            {['farmers', 'riders', 'users', 'admins'].includes(activeTab) && (
              <section className="admin-record-grid">
                {accountSections[activeTab].map((account) => (
                  <article key={`${activeTab}-${account.id}`} className="account-card">
                    <div className="card-heading-row compact">
                      <div>
                        <h2>{account.name}</h2>
                        <p>{account.identifier}</p>
                      </div>
                      <span className={`status-pill ${account.active ? 'active' : 'inactive'}`}>{account.active ? 'Active' : 'Inactive'}</span>
                    </div>
                    <div className="account-meta">
                      <span>Role: {account.role}</span>
                      <span>Location: {account.location || 'N/A'}</span>
                      <span>Joined: {formatDate(account.createdAt)}</span>
                    </div>
                    <button type="button" className="toggle-status-btn" onClick={() => toggleAccount(activeTab, account)}>
                      {account.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </article>
                ))}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}