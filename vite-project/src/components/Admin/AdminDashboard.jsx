import React, { useEffect, useEffectEvent, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  TrendingUp,
  Sprout,
  FolderCheck,
  FileText,
  Tractor,
  Truck,
  Users,
  Shield,
  LogOut,
  Menu,
  X,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Download,
  Plus,
  Pencil,
  Search,
  ShoppingBag,
  ClipboardList,
  Car,
  MapPin,
  Calendar,
  UserCheck,
  UserX,
  Save,
  Info,
} from 'lucide-react';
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

const NAV_ITEMS = [
  { tab: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { tab: 'prices', label: 'Market Prices', Icon: TrendingUp },
  { tab: 'catalog', label: 'Categories & Crops', Icon: Sprout },
  { tab: 'registrations', label: 'Registrations', Icon: FolderCheck },
  { tab: 'applications', label: 'Applications', Icon: FileText },
  { tab: 'farmers', label: 'Farmers', Icon: Tractor },
  { tab: 'riders', label: 'Riders', Icon: Truck },
  { tab: 'users', label: 'Users', Icon: Users },
  { tab: 'admins', label: 'Admins', Icon: Shield },
];

export default function AdminDashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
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

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  const overviewStats = [
    { label: 'Total Applications', value: dashboard.totalApplications, Icon: ClipboardList },
    { label: 'Pending Applications', value: dashboard.pendingApplications, Icon: Clock },
    { label: 'Total Farmers', value: dashboard.totalFarmers, Icon: Tractor },
    { label: 'Total Riders', value: dashboard.totalRiders, Icon: Truck },
    { label: 'Total Users', value: dashboard.totalUsers, Icon: Users },
    { label: 'Total Orders', value: dashboard.totalOrders, Icon: ShoppingBag },
  ];

  const syncStatusClass = String(priceSync?.status || 'pending').toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="admin-dashboard-layout">
      {/* MOBILE TOP BAR */}
      <header className="admin-mobile-topbar">
        <div className="admin-mobile-brand">
          <span className="admin-brand-mark" aria-hidden="true">
            <Shield size={18} />
          </span>
          <span className="admin-brand-wordmark">
            Farmer<span>AGRI</span>
          </span>
          <span className="role-pill admin">ADMIN</span>
        </div>
        <button
          type="button"
          className="admin-mobile-menu-btn"
          onClick={() => setMobileNavOpen((prev) => !prev)}
          aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileNavOpen}
        >
          {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {mobileNavOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR */}
      <aside className={`admin-sidebar ${mobileNavOpen ? 'is-open' : ''}`} aria-label="Admin navigation">
        <div className="admin-brand-zone">
          <div className="admin-brand-lockup">
            <span className="admin-brand-mark" aria-hidden="true">
              <Shield size={20} />
            </span>
            <div>
              <h2>
                Farmer<span>AGRI</span>
              </h2>
              <span className="role-pill admin">ADMIN</span>
            </div>
          </div>
          <p className="admin-brand-sub">Operations &amp; Governance</p>
        </div>

        <nav className="admin-sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                type="button"
                className={`admin-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleSelectTab(item.tab)}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="admin-nav-icon" aria-hidden="true">
                  <item.Icon size={18} strokeWidth={isActive ? 2.2 : 1.9} />
                </span>
                <span className="admin-nav-label">{item.label}</span>
                {isActive && <span className="admin-nav-indicator" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <button
            type="button"
            className="admin-logout-btn"
            onClick={() => {
              setMobileNavOpen(false);
              if (onLogout) onLogout();
            }}
          >
            <LogOut size={17} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN VIEWPORT */}
      <main className="admin-main-viewport">
        <div className="admin-viewport-container">
          <header className="admin-top-strip">
            <div className="admin-header-copy">
              <p className="section-kicker">Platform control center</p>
              <h1>Admin Dashboard</h1>
              <p className="section-summary">Approve farmers, manage roles, and monitor the platform from one place.</p>
            </div>
            {notice && (
              <div className="admin-notice" role="status">
                <Info size={16} aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}
          </header>

          {loading ? (
            <div className="admin-loading-card">
              <RefreshCw size={24} className="admin-spin" aria-hidden="true" />
              <span>Loading admin data...</span>
            </div>
          ) : (
            <div className="admin-tab-stage">
              {/* OVERVIEW */}
              {activeTab === 'overview' && (
                <section className="admin-overview-grid" aria-label="Platform overview metrics">
                  {overviewStats.map((stat) => (
                    <article key={stat.label} className="admin-stat-card">
                      <div className="admin-stat-top">
                        <span>{stat.label}</span>
                        <span className="admin-stat-icon" aria-hidden="true">
                          <stat.Icon size={18} />
                        </span>
                      </div>
                      <strong>{stat.value}</strong>
                    </article>
                  ))}
                </section>
              )}

              {/* MARKET PRICES */}
              {activeTab === 'prices' && (
                <section className="admin-market-panel" aria-label="Market Price Management">
                  <div className="admin-detail-card">
                    <div className="card-heading-row">
                      <div>
                        <p className="section-kicker">Agmarknet / data.gov.in synchronization</p>
                        <h2>Market Price Management</h2>
                      </div>
                      <button
                        type="button"
                        className="approve-btn admin-btn-indigo"
                        onClick={triggerPriceRefresh}
                        disabled={priceRefreshing || priceSync?.status === 'In Progress'}
                      >
                        <RefreshCw
                          size={15}
                          className={priceRefreshing || priceSync?.status === 'In Progress' ? 'admin-spin' : ''}
                          aria-hidden="true"
                        />
                        <span>
                          {priceRefreshing || priceSync?.status === 'In Progress'
                            ? 'Synchronizing...'
                            : 'Refresh Market Prices Now'}
                        </span>
                      </button>
                    </div>

                    <div className="admin-overview-grid admin-sync-stats">
                      <article className="admin-stat-card compact">
                        <span>Sync Status</span>
                        <div className="sync-status-holder">
                          <span className={`status-pill ${priceRefreshing ? 'in-progress' : syncStatusClass}`}>
                            {priceRefreshing ? 'In Progress' : (priceSync?.status || 'Loading...')}
                          </span>
                        </div>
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
                      <div className="sync-error-banner" role="alert">
                        <AlertCircle size={16} aria-hidden="true" />
                        <span>
                          <strong>Last Sync Error:</strong> {priceSync.lastError}
                        </span>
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
                      <button type="submit" className="approve-btn admin-btn-indigo" disabled={savingSchedule}>
                        <Save size={15} aria-hidden="true" />
                        <span>{savingSchedule ? 'Saving...' : 'Save Schedule'}</span>
                      </button>
                    </form>
                  </div>

                  <div className="admin-detail-card">
                    <div className="card-heading-row">
                      <h2>Synchronization Logs</h2>
                      <span className="admin-muted-badge">{(priceSync?.logs || []).length} recent runs</span>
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

              {/* CATEGORIES & CROPS */}
              {activeTab === 'catalog' && (
                <section className="admin-split-panel catalog-management-panel" aria-label="Categories and Crops Management">
                  <div className="admin-list-card">
                    <div className="card-heading-row">
                      <h2>Product Categories ({categories.length})</h2>
                      {editingCategoryId && (
                        <button type="button" className="catalog-secondary-btn" onClick={resetCategoryForm}>
                          <Plus size={14} aria-hidden="true" />
                          <span>New Category</span>
                        </button>
                      )}
                    </div>
                    <form className="catalog-form" onSubmit={saveCategory}>
                      <div className="admin-field">
                        <label htmlFor="cat-name-en">Category name (English)*</label>
                        <input
                          id="cat-name-en"
                          type="text"
                          placeholder="Category name (English)*"
                          value={categoryForm.name}
                          onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="admin-field">
                        <label htmlFor="cat-name-ta">Tamil name (தமிழ்)</label>
                        <input
                          id="cat-name-ta"
                          type="text"
                          placeholder="Tamil name (தமிழ்)"
                          value={categoryForm.tamilName}
                          onChange={(e) => setCategoryForm({ ...categoryForm, tamilName: e.target.value })}
                        />
                      </div>
                      <div className="admin-field">
                        <label htmlFor="cat-desc">Description</label>
                        <input
                          id="cat-desc"
                          type="text"
                          placeholder="Description"
                          value={categoryForm.description}
                          onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                        />
                      </div>
                      <button type="submit" className="approve-btn admin-btn-indigo" disabled={savingCatalog}>
                        <Save size={15} aria-hidden="true" />
                        <span>{savingCatalog ? 'Saving...' : editingCategoryId ? 'Update Category' : 'Add Category'}</span>
                      </button>
                    </form>

                    <div className="admin-record-list">
                      {categories.map((cat) => (
                        <div key={cat.id} className="admin-record-item catalog-item-row">
                          <div className="catalog-item-info">
                            <strong>{cat.name}{cat.tamilName ? ` (${cat.tamilName})` : ''}</strong>
                            <p>{cat.description || 'No description'}</p>
                          </div>
                          <div className="catalog-row-actions">
                            <span className={`status-pill ${cat.active ? 'active' : 'inactive'}`}>
                              {cat.active ? 'Active' : 'Inactive'}
                            </span>
                            <button type="button" className="catalog-secondary-btn" disabled={savingCatalog} onClick={() => startEditCategory(cat)}>
                              <Pencil size={13} aria-hidden="true" />
                              <span>Edit</span>
                            </button>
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
                        <button type="button" className="catalog-secondary-btn" onClick={resetCropForm}>
                          <Plus size={14} aria-hidden="true" />
                          <span>New Crop</span>
                        </button>
                      )}
                    </div>
                    <form className="catalog-form two-col" onSubmit={saveCrop}>
                      <div className="admin-field">
                        <label htmlFor="crop-name-en">Crop name (English)*</label>
                        <input
                          id="crop-name-en"
                          type="text"
                          placeholder="Crop name (English)*"
                          value={cropForm.name}
                          onChange={(e) => setCropForm({ ...cropForm, name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="admin-field">
                        <label htmlFor="crop-name-ta">Tamil name (தமிழ்)</label>
                        <input
                          id="crop-name-ta"
                          type="text"
                          placeholder="Tamil name (தமிழ்)"
                          value={cropForm.tamilName}
                          onChange={(e) => setCropForm({ ...cropForm, tamilName: e.target.value })}
                        />
                      </div>
                      <div className="admin-field">
                        <label htmlFor="crop-category">Category</label>
                        <select
                          id="crop-category"
                          value={cropForm.categoryId}
                          onChange={(e) => setCropForm({ ...cropForm, categoryId: e.target.value })}
                        >
                          <option value="">Select category</option>
                          {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="admin-field">
                        <label htmlFor="crop-agmarknet">Agmarknet commodity</label>
                        <input
                          id="crop-agmarknet"
                          type="text"
                          placeholder="Agmarknet commodity name"
                          value={cropForm.agmarknetCommodity}
                          onChange={(e) => setCropForm({ ...cropForm, agmarknetCommodity: e.target.value })}
                        />
                      </div>
                      <div className="admin-field full-span">
                        <label htmlFor="crop-aliases">Commodity aliases</label>
                        <input
                          id="crop-aliases"
                          type="text"
                          placeholder="Agmarknet aliases (comma-separated)"
                          value={cropForm.commodityAliases}
                          onChange={(e) => setCropForm({ ...cropForm, commodityAliases: e.target.value })}
                        />
                      </div>
                      <div className="admin-field">
                        <label htmlFor="crop-min-price">Minimum price / kg (₹)*</label>
                        <input
                          id="crop-min-price"
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Min price / kg (₹)*"
                          value={cropForm.minPricePerKg}
                          onChange={(e) => setCropForm({ ...cropForm, minPricePerKg: e.target.value })}
                          required
                        />
                      </div>
                      <div className="admin-field">
                        <label htmlFor="crop-shelf-life">Shelf life (hours)*</label>
                        <input
                          id="crop-shelf-life"
                          type="number"
                          min="1"
                          placeholder="Shelf life (hours)*"
                          value={cropForm.shelfLifeHours}
                          onChange={(e) => setCropForm({ ...cropForm, shelfLifeHours: e.target.value })}
                          required
                        />
                      </div>
                      <button type="submit" className="approve-btn admin-btn-indigo full-span" disabled={savingCatalog}>
                        <Save size={15} aria-hidden="true" />
                        <span>{savingCatalog ? 'Saving...' : editingCropId ? 'Update Crop' : 'Add Crop'}</span>
                      </button>
                    </form>

                    <div className="catalog-filter-row">
                      <div className="catalog-search-wrap">
                        <Search size={15} className="catalog-search-icon" aria-hidden="true" />
                        <input
                          type="text"
                          placeholder="Search crops or Agmarknet names..."
                          value={catalogSearch}
                          onChange={(e) => setCatalogSearch(e.target.value)}
                          aria-label="Search crops or Agmarknet names"
                        />
                      </div>
                      <select
                        value={catalogCategoryFilter}
                        onChange={(e) => setCatalogCategoryFilter(e.target.value)}
                        aria-label="Filter crops by category"
                      >
                        <option value="">All categories</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="admin-record-list catalog-crop-list">
                      {filteredCatalogCrops.map((crop) => (
                        <div key={crop.id} className="admin-record-item catalog-item-row">
                          <div className="catalog-item-info">
                            <strong>{crop.name}{crop.tamilName ? ` (${crop.tamilName})` : ''}</strong>
                            <p>
                              {crop.categoryName || 'Uncategorized'} · Agmarknet: {crop.agmarknetCommodity || crop.name} · Min ₹{crop.minPricePerKg}/kg · Shelf {crop.shelfLifeHours}h
                            </p>
                          </div>
                          <div className="catalog-row-actions">
                            <span className={`status-pill ${crop.active ? 'active' : 'inactive'}`}>
                              {crop.active ? 'Active' : 'Inactive'}
                            </span>
                            <button type="button" className="catalog-secondary-btn" disabled={savingCatalog} onClick={() => startEditCrop(crop)}>
                              <Pencil size={13} aria-hidden="true" />
                              <span>Edit</span>
                            </button>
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

              {/* FARMER APPLICATIONS */}
              {activeTab === 'applications' && (
                <section className="admin-split-panel" aria-label="Farmer Applications Review">
                  <div className="admin-list-card">
                    <div className="card-heading-row">
                      <h2>Farmer Applications</h2>
                      <span className="admin-muted-badge">{applications.length} records</span>
                    </div>
                    <div className="admin-record-list">
                      {applications.map((application) => (
                        <button
                          key={application.id}
                          type="button"
                          className={`admin-record-item is-clickable ${selectedApplication?.id === application.id ? 'selected' : ''}`}
                          onClick={() => setSelectedApplication(application)}
                        >
                          <div>
                            <strong>{application.name}</strong>
                            <p>{application.location}</p>
                          </div>
                          <span className={`status-pill ${String(application.status || '').toLowerCase()}`}>{application.status}</span>
                        </button>
                      ))}
                      {applications.length === 0 && (
                        <p className="empty-state-text">No farmer applications found.</p>
                      )}
                    </div>
                  </div>

                  <div className="admin-detail-card">
                    {selectedApplication ? (
                      <>
                        <div className="card-heading-row">
                          <h2>Application Details</h2>
                          <span className="admin-muted-badge">{formatDate(selectedApplication.createdAt)}</span>
                        </div>
                        <div className="detail-grid">
                          <div><label>Name</label><p>{selectedApplication.name}</p></div>
                          <div><label>Phone</label><p>{selectedApplication.phone}</p></div>
                          <div><label>Location</label><p>{selectedApplication.location}</p></div>
                          <div>
                            <label>Status</label>
                            <p>
                              <span className={`status-pill ${String(selectedApplication.status || '').toLowerCase()}`}>
                                {selectedApplication.status}
                              </span>
                            </p>
                          </div>
                          <div><label>Land Patta</label><p>{selectedApplication.landPattaNo}</p></div>
                          <div><label>Kisan Card</label><p>{selectedApplication.kisanCardNo}</p></div>
                          <div><label>Co-op Society</label><p>{selectedApplication.coopSocietyNo}</p></div>
                        </div>
                        <div className="admin-action-row">
                          <button
                            type="button"
                            className="approve-btn admin-btn-success"
                            onClick={() => approveApplication(selectedApplication.id)}
                            disabled={selectedApplication.status !== 'PENDING'}
                          >
                            <CheckCircle2 size={16} aria-hidden="true" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            className="reject-btn"
                            onClick={() => rejectApplication(selectedApplication.id)}
                            disabled={selectedApplication.status !== 'PENDING'}
                          >
                            <XCircle size={16} aria-hidden="true" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="empty-state-text">Select an application to inspect its details.</p>
                    )}
                  </div>
                </section>
              )}

              {/* REGISTRATIONS */}
              {activeTab === 'registrations' && (
                <section className="admin-split-panel registration-review-panel" aria-label="Registration Verification">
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
                          className={`admin-record-item is-clickable ${selectedRegistration?.id === registration.id && selectedRegistration?.role === registration.role ? 'selected' : ''}`}
                          onClick={() => loadRegistrationDetail(registration)}
                        >
                          <div>
                            <strong>{registration.name}</strong>
                            <p>{registration.role} · {registration.identifier}</p>
                          </div>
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
                          <div>
                            <p className="section-kicker">{registrationDetail.role}</p>
                            <h2>{registrationDetail.identifier}</h2>
                          </div>
                          <span className={`status-pill ${registrationDetail.status.toLowerCase()}`}>{registrationDetail.status}</span>
                        </div>
                        <div className="detail-grid">
                          {Object.entries(registrationDetail.details || {}).map(([label, value]) => (
                            <div key={label}>
                              <label>{label.replace(/[A-Z]/g, (letter) => ` ${letter}`).replace(/^./, (letter) => letter.toUpperCase())}</label>
                              <p>{value || 'N/A'}</p>
                            </div>
                          ))}
                        </div>
                        {registrationDetail.vehicle && (
                          <div className="registration-vehicle-detail">
                            <strong>
                              <Car size={15} aria-hidden="true" />
                              <span>Vehicle</span>
                            </strong>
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
                              <button type="button" onClick={() => downloadDocument(document)}>
                                <Download size={13} aria-hidden="true" />
                                <span>Download</span>
                              </button>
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
                                  <span>{label}</span>
                                </label>
                              ))}
                            </div>
                            <div className="admin-action-row">
                              <button type="button" className="approve-btn admin-btn-success" disabled={!canApprove} onClick={() => reviewRegistration('approve')}>
                                <CheckCircle2 size={16} aria-hidden="true" />
                                <span>Approve</span>
                              </button>
                            </div>
                            <label className="registration-rejection-field">
                              Rejection reason
                              <textarea value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} rows="2" required />
                            </label>
                            <button type="button" className="reject-btn" disabled={!rejectionReason.trim()} onClick={() => reviewRegistration('reject')}>
                              <XCircle size={16} aria-hidden="true" />
                              <span>Reject registration</span>
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </section>
              )}

              {/* ACCOUNT MANAGEMENT */}
              {['farmers', 'riders', 'users', 'admins'].includes(activeTab) && (
                <section className="admin-record-grid" aria-label={`${activeTab} accounts`}>
                  {accountSections[activeTab].map((account) => (
                    <article key={`${activeTab}-${account.id}`} className="account-card">
                      <div className="card-heading-row compact">
                        <div>
                          <h2>{account.name}</h2>
                          <p>{account.identifier}</p>
                        </div>
                        <span className={`status-pill ${account.active ? 'active' : 'inactive'}`}>
                          {account.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <div className="account-meta">
                        <span>
                          <Shield size={14} aria-hidden="true" />
                          <span>Role: <strong>{account.role}</strong></span>
                        </span>
                        <span>
                          <MapPin size={14} aria-hidden="true" />
                          <span>Location: <strong>{account.location || 'N/A'}</strong></span>
                        </span>
                        <span>
                          <Calendar size={14} aria-hidden="true" />
                          <span>Joined: <strong>{formatDate(account.createdAt)}</strong></span>
                        </span>
                      </div>
                      <button
                        type="button"
                        className={`toggle-status-btn ${account.active ? 'is-deactivate' : 'is-activate'}`}
                        onClick={() => toggleAccount(activeTab, account)}
                      >
                        {account.active ? (
                          <>
                            <UserX size={15} aria-hidden="true" />
                            <span>Deactivate</span>
                          </>
                        ) : (
                          <>
                            <UserCheck size={15} aria-hidden="true" />
                            <span>Activate</span>
                          </>
                        )}
                      </button>
                    </article>
                  ))}
                </section>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
