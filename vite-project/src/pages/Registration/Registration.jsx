import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './Registration.css';

const api = 'http://localhost:8080/api';
const roles = [
  { value: 'FARMER', label: 'Farmer' },
  { value: 'VENDOR', label: 'Vendor' },
  { value: 'RIDER', label: 'Rider' }
];

export default function Registration() {
  const [role, setRole] = useState('FARMER');
  const [districts, setDistricts] = useState([]);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [coordinates, setCoordinates] = useState(null);
  const [locationStatus, setLocationStatus] = useState('Location is optional. You can register without sharing it.');
  const [locationState, setLocationState] = useState('idle');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch(`${api}/registration/districts`)
      .then((response) => response.ok ? response.json() : [])
      .then(setDistricts)
      .catch(() => setDistricts([]));
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    const data = new FormData(event.currentTarget);
    if (coordinates) {
      data.set('latitude', coordinates.latitude.toFixed(6));
      data.set('longitude', coordinates.longitude.toFixed(6));
    }
    const endpoint = role === 'FARMER' ? 'farmer' : role === 'VENDOR' ? 'public' : 'rider';
    try {
      const response = await fetch(`${api}/${endpoint}/register`, { method: 'POST', body: data });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || 'Registration could not be submitted.');
      setResult(body);
    } catch (requestError) {
      setError(requestError.message || 'Registration could not be submitted.');
    } finally {
      setSubmitting(false);
    }
  };

  const requestDeviceLocation = () => {
    setLocationState('detecting');
    setLocationStatus('Requesting permission to detect your current location…');
    if (!navigator.geolocation) {
      setCoordinates(null);
      setLocationState('unavailable');
      setLocationStatus('Location services are unavailable in this browser. You can still register.');
      return;
    }

    navigator.geolocation.getCurrentPosition((position) => {
      const nextCoordinates = {
        latitude: Number(position.coords.latitude.toFixed(6)),
        longitude: Number(position.coords.longitude.toFixed(6))
      };
      setCoordinates(nextCoordinates);
      setLocationState('success');
      setLocationStatus('Location detected successfully.');
    }, (locationError) => {
      setCoordinates(null);
      if (locationError.code === 1) {
        setLocationState('denied');
        setLocationStatus('Location permission was denied. You can still register without location.');
      } else if (locationError.code === 3) {
        setLocationState('timeout');
        setLocationStatus('Location request timed out. Try again or continue without location.');
      } else {
        setLocationState('unavailable');
        setLocationStatus('Your location could not be determined. Try again or continue without location.');
      }
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  };

  const copyUsername = async () => {
    if (!result?.identifier) return;
    try {
      await navigator.clipboard.writeText(result.identifier);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError('Copy was unavailable. Select and copy the username manually.');
    }
  };

  if (result) {
    return (
      <main className="registration-page">
        <section className="registration-shell registration-result" aria-live="polite">
          <p className="registration-kicker">AGriGram / account review</p>
          <span className="registration-mark">✓</span>
          <h1>Registration successful</h1>
          <p>Your {role.toLowerCase()} account is pending admin verification.</p>
          {role === 'FARMER' && <p className="registration-username-warning">Registration successful! Please copy and save your username. You will need this username to log in to your account.</p>}
          <div className="registration-username-block">
            <span>Login username</span>
            <strong>{result.identifier}</strong>
            <button type="button" className="registration-copy-button" onClick={copyUsername}>{copied ? 'Copied' : 'Copy username'}</button>
          </div>
          <dl className="registration-result-meta">
            <div><dt>Status</dt><dd>{result.status}</dd></div>
          </dl>
          {error && <p className="registration-error" role="alert">{error}</p>}
          <Link className="registration-primary-link" to="/login">Continue to sign in</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="registration-page">
      <section className="registration-shell">
        <header className="registration-header">
          <div>
            <p className="registration-kicker">AGriGram / new account</p>
            <h1>Join the local supply chain</h1>
            <p>Register your details for admin review.</p>
          </div>
          <Link className="registration-back-link" to="/login">Sign in</Link>
        </header>

        <div className="registration-role-control" role="tablist" aria-label="Account type">
          {roles.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={role === item.value}
              className={role === item.value ? 'selected' : ''}
              onClick={() => { setRole(item.value); setError(''); }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form className="registration-form" onSubmit={handleSubmit}>
          {role === 'FARMER' && (
            <>
              <div className="registration-grid">
                <label>Full name<input name="name" autoComplete="name" required maxLength="120" /></label>
                <label>Phone<input name="phone" type="tel" autoComplete="tel" required pattern="[6-9][0-9]{9}" title="Enter a 10-digit Indian mobile number" /></label>
                <label>Email<input name="email" type="email" autoComplete="email" required /></label>
                <label>Password<input name="password" type="password" autoComplete="new-password" minLength="8" required /></label>
                <label>District<select name="district" required defaultValue=""><option value="" disabled>Select district</option>{districts.map((district) => <option key={district}>{district}</option>)}</select></label>
                <label>Village<input name="village" required maxLength="160" /></label>
              </div>
              <label className="registration-file">Identity proof<input name="idProof" type="file" accept=".jpg,.png,.pdf,image/jpeg,image/png,application/pdf" required /></label>
            </>
          )}

          {role === 'VENDOR' && (
            <>
              <div className="registration-grid">
                <label>Shop or business name<input name="shopName" required maxLength="180" /></label>
                <label>Phone<input name="phone" type="tel" autoComplete="tel" required pattern="[6-9][0-9]{9}" title="Enter a 10-digit Indian mobile number" /></label>
                <label>Email<input name="email" type="email" autoComplete="email" required /></label>
                <label>Password<input name="password" type="password" autoComplete="new-password" minLength="8" required /></label>
                <label className="registration-wide">Shop address<textarea name="shopAddress" required rows="3" maxLength="255" /></label>
                <label>GSTIN <span className="registration-optional">optional</span><input name="gstin" maxLength="15" pattern="[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z]" title="Enter a valid GSTIN format" /></label>
              </div>
              <label className="registration-file">Shop photo or licence<input name="shopDocument" type="file" accept=".jpg,.png,.pdf,image/jpeg,image/png,application/pdf" required /></label>
            </>
          )}

          {role === 'RIDER' && (
            <>
              <div className="registration-grid">
                <label>Full name<input name="name" autoComplete="name" required maxLength="120" /></label>
                <label>Phone<input name="phone" type="tel" autoComplete="tel" required pattern="[6-9][0-9]{9}" title="Enter a 10-digit Indian mobile number" /></label>
                <label>Email<input name="email" type="email" autoComplete="email" required /></label>
                <label>Password<input name="password" type="password" autoComplete="new-password" minLength="8" required /></label>
                <label>Driving licence number<input name="drivingLicenceNumber" required maxLength="50" /></label>
                <label>Licence expiry<input name="licenceExpiry" type="date" min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} required /></label>
                <label>Vehicle type<select name="vehicleType" defaultValue="" required><option value="" disabled>Select vehicle</option><option value="CARGO_AUTO">Cargo auto</option><option value="MINI_TEMPO">Mini tempo</option><option value="MINI_LORRY">Mini lorry</option><option value="GOODS_TRUCK">Goods truck</option></select></label>
                <label>Vehicle registration<input name="vehicleRegistrationNumber" required pattern="[A-Za-z]{2}[ -]?[0-9]{1,2}[ -]?([A-Za-z]{1,3}[ -]?)?[0-9]{4}" title="Enter a valid Indian vehicle registration number" /></label>
                <label>Maximum payload (kg)<input name="maxPayloadKg" type="number" min="0.01" step="0.01" required /></label>
              </div>
              <div className="registration-grid registration-documents">
                <label className="registration-file">Driving licence photo<input name="licencePhoto" type="file" accept=".jpg,.png,.pdf,image/jpeg,image/png,application/pdf" required /></label>
                <label className="registration-file">Vehicle RC photo<input name="rcPhoto" type="file" accept=".jpg,.png,.pdf,image/jpeg,image/png,application/pdf" required /></label>
              </div>
            </>
          )}

          <section className={`registration-location ${locationState}`} aria-live="polite">
            <div>
              <strong>Device location</strong>
              <p>{locationStatus}</p>
              {coordinates && <small>{coordinates.latitude.toFixed(6)}, {coordinates.longitude.toFixed(6)}</small>}
            </div>
            <button type="button" onClick={requestDeviceLocation} disabled={locationState === 'detecting'}>
              {locationState === 'detecting' ? 'Detecting…' : coordinates ? 'Refresh location' : 'Detect my location'}
            </button>
          </section>

          {error && <p className="registration-error" role="alert">{error}</p>}
          <button className="registration-submit" type="submit" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit for verification'}
          </button>
        </form>
        <p className="registration-footnote">Documents are private and visible only to you and authorized administrators.</p>
      </section>
    </main>
  );
}