import { Link } from 'react-router-dom';
import './Registration.css';

export default function AccountStatus({ onLogout }) {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const rejected = user.status === 'REJECTED';

  return (
    <main className="registration-page">
      <section className="registration-shell registration-result">
        <p className="registration-kicker">AGriGram / account status</p>
        <span className="registration-mark">{rejected ? '!' : '…'}</span>
        <h1>{rejected ? 'Registration needs attention' : 'Waiting for approval'}</h1>
        {rejected ? (
          <p>Your application was not approved: {user.rejectionReason || 'Please contact support for details.'}</p>
        ) : (
          <p>Your account is pending admin verification. Listings, orders and delivery actions unlock after approval.</p>
        )}
        <dl className="registration-result-meta">
          <div><dt>Account</dt><dd>{user.name || user.email || user.farmerId || user.riderId || 'AgriGram user'}</dd></div>
          <div><dt>Status</dt><dd>{user.status || 'PENDING'}</dd></div>
        </dl>
        <div className="registration-status-actions">
          <Link className="registration-primary-link" to="/login" onClick={onLogout}>Sign out</Link>
        </div>
      </section>
    </main>
  );
}