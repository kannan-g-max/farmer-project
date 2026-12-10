import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion as Motion, MotionConfig } from 'motion/react';
import {
  Sprout,
  Leaf,
  Tractor,
  ShoppingBag,
  Truck,
  MapPin,
  Crosshair,
  UploadCloud,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Loader2,
  ShieldCheck
} from 'lucide-react';
import './Registration.css';

const api = 'http://localhost:8080/api';
const roles = [
  { value: 'FARMER', label: 'Farmer', subtitle: 'Sell farm harvest', Icon: Tractor },
  { value: 'VENDOR', label: 'Vendor', subtitle: 'Buy & retail produce', Icon: ShoppingBag },
  { value: 'RIDER', label: 'Rider', subtitle: 'Deliver orders', Icon: Truck }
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

  const renderBackground = () => (
    <div className="registration-bg" aria-hidden="true">
      <span className="reg-orb reg-orb-forest"></span>
      <span className="reg-orb reg-orb-earth"></span>
      <span className="reg-orb reg-orb-leaf"></span>
      <span className="reg-ring reg-ring-one"></span>
      <span className="reg-ring reg-ring-two"></span>
      <span className="reg-leaf-accent reg-accent-top">
        <Leaf size={120} strokeWidth={1.1} />
      </span>
      <span className="reg-leaf-accent reg-accent-bottom">
        <Sprout size={110} strokeWidth={1.1} />
      </span>
    </div>
  );

  if (result) {
    return (
      <MotionConfig reducedMotion="user">
        <main className="registration-page">
          {renderBackground()}
          <Motion.section
            className="registration-shell registration-result"
            aria-live="polite"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="reg-brand-mini">
              <span className="reg-brand-mark" aria-hidden="true">
                <Sprout size={20} strokeWidth={2.2} />
              </span>
              <span className="reg-brand-name">
                Farmer<span>AGRI</span>
              </span>
            </div>

            <p className="registration-kicker">Account Review</p>
            <Motion.span
              className="registration-mark"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20, delay: 0.12 }}
              aria-hidden="true"
            >
              <CheckCircle2 size={30} strokeWidth={2.2} />
            </Motion.span>
            <h1>Registration successful</h1>
            <p className="registration-result-subtitle">
              Your {role.toLowerCase()} account is pending admin verification.
            </p>

            {role === 'FARMER' && (
              <p className="registration-username-warning">
                <AlertCircle size={17} strokeWidth={2.1} aria-hidden="true" />
                <span>
                  Registration successful! Please copy and save your username. You will need this username to log in to your account.
                </span>
              </p>
            )}

            <div className="registration-username-block">
              <span>Login username</span>
              <strong>{result.identifier}</strong>
              <button type="button" className="registration-copy-button" onClick={copyUsername}>
                {copied ? <Check size={14} strokeWidth={2.3} aria-hidden="true" /> : <Copy size={14} strokeWidth={2.1} aria-hidden="true" />}
                <span>{copied ? 'Copied' : 'Copy username'}</span>
              </button>
            </div>

            <dl className="registration-result-meta">
              <div>
                <dt>Status</dt>
                <dd>{result.status}</dd>
              </div>
            </dl>

            {error && (
              <p className="registration-error" role="alert">
                <AlertCircle size={16} strokeWidth={2.1} aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            <Link className="registration-primary-link" to="/login">
              <span>Continue to sign in</span>
              <ArrowRight size={17} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </Motion.section>
        </main>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="registration-page">
        {renderBackground()}

        <Motion.section
          className="registration-shell"
          initial={{ opacity: 0, y: 24, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
        >
          <header className="registration-header">
            <div className="registration-header-brand">
              <div className="reg-brand-mini">
                <span className="reg-brand-mark" aria-hidden="true">
                  <Sprout size={20} strokeWidth={2.2} />
                </span>
                <span className="reg-brand-name">
                  Farmer<span>AGRI</span>
                </span>
                <span className="reg-kicker-pill">New Account</span>
              </div>
              <h1>Join the local supply chain</h1>
              <p>Register your details for admin review.</p>
            </div>

            <Link className="registration-back-link" to="/login">
              <ArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>Sign in</span>
            </Link>
          </header>

          <div className="registration-role-control" role="tablist" aria-label="Account type">
            {roles.map((item) => {
              const isSelected = role === item.value;
              return (
                <Motion.button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={isSelected ? 'selected' : ''}
                  onClick={() => { setRole(item.value); setError(''); }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ duration: 0.18 }}
                >
                  {isSelected && (
                    <Motion.span
                      layoutId="activeRegRole"
                      className="reg-role-active-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="reg-role-inner">
                    <span className="reg-role-icon" aria-hidden="true">
                      <item.Icon size={18} strokeWidth={2.1} />
                    </span>
                    <span className="reg-role-text">
                      <strong>{item.label}</strong>
                      <small>{item.subtitle}</small>
                    </span>
                  </span>
                </Motion.button>
              );
            })}
          </div>

          <form className="registration-form" onSubmit={handleSubmit}>
            <AnimatePresence mode="wait">
              {role === 'FARMER' && (
                <Motion.div
                  key="FARMER"
                  className="registration-role-panel"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                >
                  <div className="registration-grid">
                    <label>
                      Full name
                      <input name="name" autoComplete="name" required maxLength="120" placeholder="Enter your full name" />
                    </label>
                    <label>
                      Phone
                      <input name="phone" type="tel" autoComplete="tel" required pattern="[6-9][0-9]{9}" title="Enter a 10-digit Indian mobile number" placeholder="10-digit mobile number" />
                    </label>
                    <label>
                      Email
                      <input name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
                    </label>
                    <label>
                      Password
                      <input name="password" type="password" autoComplete="new-password" minLength="8" required placeholder="Minimum 8 characters" />
                    </label>
                    <label>
                      District
                      <select name="district" required defaultValue="">
                        <option value="" disabled>Select district</option>
                        {districts.map((district) => <option key={district}>{district}</option>)}
                      </select>
                    </label>
                    <label>
                      Village
                      <input name="village" required maxLength="160" placeholder="Enter your village" />
                    </label>
                  </div>
                  <label className="registration-file">
                    <span className="reg-file-header">
                      <UploadCloud size={18} strokeWidth={2} aria-hidden="true" />
                      <span>Identity proof</span>
                      <small>JPG, PNG or PDF</small>
                    </span>
                    <input name="idProof" type="file" accept=".jpg,.png,.pdf,image/jpeg,image/png,application/pdf" required />
                  </label>
                </Motion.div>
              )}

              {role === 'VENDOR' && (
                <Motion.div
                  key="VENDOR"
                  className="registration-role-panel"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                >
                  <div className="registration-grid">
                    <label>
                      Shop or business name
                      <input name="shopName" required maxLength="180" placeholder="Enter shop or business name" />
                    </label>
                    <label>
                      Phone
                      <input name="phone" type="tel" autoComplete="tel" required pattern="[6-9][0-9]{9}" title="Enter a 10-digit Indian mobile number" placeholder="10-digit mobile number" />
                    </label>
                    <label>
                      Email
                      <input name="email" type="email" autoComplete="email" required placeholder="shop@example.com" />
                    </label>
                    <label>
                      Password
                      <input name="password" type="password" autoComplete="new-password" minLength="8" required placeholder="Minimum 8 characters" />
                    </label>
                    <label className="registration-wide">
                      Shop address
                      <textarea name="shopAddress" required rows="3" maxLength="255" placeholder="Enter complete shop address" />
                    </label>
                    <label>
                      <span>GSTIN <span className="registration-optional">optional</span></span>
                      <input name="gstin" maxLength="15" pattern="[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z]" title="Enter a valid GSTIN format" placeholder="15-character GSTIN" />
                    </label>
                  </div>
                  <label className="registration-file">
                    <span className="reg-file-header">
                      <UploadCloud size={18} strokeWidth={2} aria-hidden="true" />
                      <span>Shop photo or licence</span>
                      <small>JPG, PNG or PDF</small>
                    </span>
                    <input name="shopDocument" type="file" accept=".jpg,.png,.pdf,image/jpeg,image/png,application/pdf" required />
                  </label>
                </Motion.div>
              )}

              {role === 'RIDER' && (
                <Motion.div
                  key="RIDER"
                  className="registration-role-panel"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                >
                  <div className="registration-grid">
                    <label>
                      Full name
                      <input name="name" autoComplete="name" required maxLength="120" placeholder="Enter your full name" />
                    </label>
                    <label>
                      Phone
                      <input name="phone" type="tel" autoComplete="tel" required pattern="[6-9][0-9]{9}" title="Enter a 10-digit Indian mobile number" placeholder="10-digit mobile number" />
                    </label>
                    <label>
                      Email
                      <input name="email" type="email" autoComplete="email" required placeholder="rider@example.com" />
                    </label>
                    <label>
                      Password
                      <input name="password" type="password" autoComplete="new-password" minLength="8" required placeholder="Minimum 8 characters" />
                    </label>
                    <label>
                      Driving licence number
                      <input name="drivingLicenceNumber" required maxLength="50" placeholder="Enter driving licence number" />
                    </label>
                    <label>
                      Licence expiry
                      <input name="licenceExpiry" type="date" min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} required />
                    </label>
                    <label>
                      Vehicle type
                      <select name="vehicleType" defaultValue="" required>
                        <option value="" disabled>Select vehicle</option>
                        <option value="CARGO_AUTO">Cargo auto</option>
                        <option value="MINI_TEMPO">Mini tempo</option>
                        <option value="MINI_LORRY">Mini lorry</option>
                        <option value="GOODS_TRUCK">Goods truck</option>
                      </select>
                    </label>
                    <label>
                      Vehicle registration
                      <input name="vehicleRegistrationNumber" required pattern="[A-Za-z]{2}[ -]?[0-9]{1,2}[ -]?([A-Za-z]{1,3}[ -]?)?[0-9]{4}" title="Enter a valid Indian vehicle registration number" placeholder="e.g. TN 58 AB 1234" />
                    </label>
                    <label>
                      Maximum payload (kg)
                      <input name="maxPayloadKg" type="number" min="0.01" step="0.01" required placeholder="e.g. 250" />
                    </label>
                  </div>
                  <div className="registration-grid registration-documents">
                    <label className="registration-file">
                      <span className="reg-file-header">
                        <UploadCloud size={18} strokeWidth={2} aria-hidden="true" />
                        <span>Driving licence photo</span>
                        <small>JPG, PNG or PDF</small>
                      </span>
                      <input name="licencePhoto" type="file" accept=".jpg,.png,.pdf,image/jpeg,image/png,application/pdf" required />
                    </label>
                    <label className="registration-file">
                      <span className="reg-file-header">
                        <UploadCloud size={18} strokeWidth={2} aria-hidden="true" />
                        <span>Vehicle RC photo</span>
                        <small>JPG, PNG or PDF</small>
                      </span>
                      <input name="rcPhoto" type="file" accept=".jpg,.png,.pdf,image/jpeg,image/png,application/pdf" required />
                    </label>
                  </div>
                </Motion.div>
              )}
            </AnimatePresence>

            <section className={`registration-location ${locationState}`} aria-live="polite">
              <div className="reg-location-info">
                <span className="reg-location-icon" aria-hidden="true">
                  <MapPin size={19} strokeWidth={2.1} />
                </span>
                <div>
                  <strong>Device location</strong>
                  <p>{locationStatus}</p>
                  {coordinates && (
                    <small className="reg-coord-pill">
                      {coordinates.latitude.toFixed(6)}, {coordinates.longitude.toFixed(6)}
                    </small>
                  )}
                </div>
              </div>
              <button type="button" onClick={requestDeviceLocation} disabled={locationState === 'detecting'}>
                {locationState === 'detecting'
                  ? <Loader2 size={15} strokeWidth={2.2} className="reg-spin" aria-hidden="true" />
                  : <Crosshair size={15} strokeWidth={2.1} aria-hidden="true" />}
                <span>{locationState === 'detecting' ? 'Detecting…' : coordinates ? 'Refresh location' : 'Detect my location'}</span>
              </button>
            </section>

            {error && (
              <p className="registration-error" role="alert">
                <AlertCircle size={16} strokeWidth={2.1} aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            <Motion.button
              className="registration-submit"
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              whileHover={submitting ? undefined : { y: -2 }}
              whileTap={submitting ? undefined : { scale: 0.99 }}
              transition={{ duration: 0.18 }}
            >
              {submitting && <Loader2 size={17} strokeWidth={2.2} className="reg-spin" aria-hidden="true" />}
              <span>{submitting ? 'Submitting…' : 'Submit for verification'}</span>
              {!submitting && <ArrowRight size={17} strokeWidth={2.2} className="reg-submit-arrow" aria-hidden="true" />}
            </Motion.button>
          </form>

          <p className="registration-footnote">
            <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />
            <span>Documents are private and visible only to you and authorized administrators.</span>
          </p>
        </Motion.section>
      </main>
    </MotionConfig>
  );
}
