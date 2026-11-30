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

  useEffect(() => {
    refreshAllEvent();
  }, []);

  useEffect(() => {
    if (activeTab === 'registrations') {
      loadRegistrationsEvent().catch((error) => setNotice(error.message || 'Unable to load registrations'));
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
          {['overview', 'registrations', 'applications', 'farmers', 'riders', 'users', 'admins'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`admin-nav-item ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'overview' && '📊'}
              {tab === 'registrations' && '🗂️'}
              {tab === 'applications' && '📄'}
              {tab === 'farmers' && '🚜'}
              {tab === 'riders' && '🚚'}
              {tab === 'users' && '🧑‍💼'}
              {tab === 'admins' && '🛡️'}
              <span>{tab.charAt(0).toUpperCase() + tab.slice(1)}</span>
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