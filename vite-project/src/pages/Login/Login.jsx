import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion as Motion, MotionConfig } from 'motion/react';
import {
  Sprout,
  Tractor,
  ShoppingBag,
  Truck,
  ShieldCheck,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Leaf,
  Loader2
} from 'lucide-react';
import './Login.css';

const PRIMARY_ROLES = [
  {
    id: 'farmer',
    label: 'Farmer',
    description: 'Sell fresh harvest',
    fieldLabel: 'Farmer ID',
    placeholder: 'Enter Farmer ID',
    Icon: Tractor
  },
  {
    id: 'vendor',
    label: 'Vendor',
    description: 'Buy farm produce',
    fieldLabel: 'Email',
    placeholder: 'Enter Email address',
    Icon: ShoppingBag
  }
];

const SECONDARY_ROLES = [
  {
    id: 'delivery',
    label: 'Rider',
    fieldLabel: 'Rider ID',
    placeholder: 'Enter Rider ID',
    Icon: Truck
  },
  {
    id: 'admin',
    label: 'Admin',
    fieldLabel: 'Admin ID',
    placeholder: 'Enter Admin ID',
    Icon: ShieldCheck
  }
];

const ALL_ROLES = [...PRIMARY_ROLES, ...SECONDARY_ROLES];

const Login = ({ onLogin }) => {
  const [role, setRole] = useState('farmer');
  const [credential, setCredential] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    const endpoint = role === 'farmer'
      ? '/api/farmer/signin'
      : role === 'delivery'
        ? '/api/rider/signin'
        : role === 'admin'
          ? '/api/admin/signin'
          : '/api/public/signin';

    const payload = role === 'farmer'
      ? { farmerId: credential, password }
      : role === 'delivery'
        ? { riderId: credential, password }
        : role === 'admin'
          ? { adminId: credential, password }
          : { email: credential, password };

    try {
      setIsLoading(true);
      const response = await fetch(`http://localhost:8080${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        alert(data.message || 'Invalid credentials!');
        return;
      }

      if (data.token) localStorage.setItem('token', data.token);
      if (data.user) localStorage.setItem('user', JSON.stringify(data.user));
      const userStatus = (data.user?.status || 'APPROVED').toUpperCase();
      const userRole = (data.user?.role || (role === 'vendor' ? 'PUBLIC' : role === 'delivery' ? 'DELIVERY' : role === 'admin' ? 'ADMIN' : 'FARMER')).toUpperCase();
      if (data.user) localStorage.setItem('user', JSON.stringify({ ...data.user, status: userStatus }));
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('authRole', userRole);
      if (onLogin) onLogin(userRole, userStatus);

      if (userStatus !== 'APPROVED') navigate('/account-status');
      else if (userRole === 'FARMER') navigate('/farmer-profile');
      else if (userRole === 'DELIVERY') navigate('/delivery-dashboard');
      else if (userRole === 'ADMIN') navigate('/admin-dashboard');
      else navigate('/market-feed');
    } catch (error) {
      console.error(error);
      alert('Backend Connection Failed!');
    } finally {
      setIsLoading(false);
    }
  };

  const activeRoleMeta = ALL_ROLES.find((item) => item.id === role) || PRIMARY_ROLES[0];
  const RoleCredentialIcon = role === 'vendor' ? Mail : User;

  return (
    <MotionConfig reducedMotion="user">
      <div className="login-page-container">
        <div className="background-overlay" aria-hidden="true">
          <span className="organic-orb orb-forest"></span>
          <span className="organic-orb orb-earth"></span>
          <span className="organic-orb orb-leaf"></span>
          <span className="organic-ring ring-one"></span>
          <span className="organic-ring ring-two"></span>
          <span className="organic-leaf-accent accent-top-right">
            <Leaf size={120} strokeWidth={1.1} />
          </span>
          <span className="organic-leaf-accent accent-bottom-left">
            <Sprout size={110} strokeWidth={1.1} />
          </span>
        </div>

        <div className="login-split-layout">
          {/* LEFT COLUMN: MINIMAL FARMERAGRI BRANDING */}
          <Motion.section
            className="login-brand-panel"
            aria-label="FarmerAGRI branding"
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="brand-hero-lockup">
              <div className="brand-mark-lg" aria-hidden="true">
                <Sprout size={42} strokeWidth={2.1} />
              </div>
              <h1 className="brand-hero-title">
                Farmer<span>AGRI</span>
              </h1>
            </div>
          </Motion.section>

          {/* RIGHT COLUMN: GLASSMORPHISM LOGIN CARD */}
          <Motion.div
            className="login-glass-card"
            initial={{ opacity: 0, y: 24, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="login-header">
              <h2 id="login-card-title" className="card-heading">Sign in to your portal</h2>
              <p>Choose your account type to continue</p>
            </div>

            {/* PRIMARY ROLES: FARMER & VENDOR */}
            <div className="primary-role-section">
              <span className="role-section-label">Primary Accounts</span>
              <div
                className="primary-role-grid"
                role="tablist"
                aria-label="Primary login roles"
              >
                {PRIMARY_ROLES.map((option) => {
                  const isActive = role === option.id;
                  return (
                    <Motion.button
                      key={option.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls="login-form-panel"
                      className={`primary-role-card ${isActive ? 'active' : ''}`}
                      onClick={() => setRole(option.id)}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.985 }}
                      transition={{ duration: 0.18 }}
                    >
                      {isActive && (
                        <Motion.span
                          layoutId="activePrimaryRole"
                          className="primary-role-bg"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        />
                      )}
                      <span className="primary-role-inner">
                        <span className="primary-role-icon" aria-hidden="true">
                          <option.Icon size={22} strokeWidth={2.1} />
                        </span>
                        <span className="primary-role-text">
                          <strong>{option.label}</strong>
                          <small>{option.description}</small>
                        </span>
                      </span>
                    </Motion.button>
                  );
                })}
              </div>
            </div>

            {/* SECONDARY ROLES: RIDER & ADMIN */}
            <div className="secondary-role-section">
              <div className="secondary-divider">
                <span>Operations &amp; Staff</span>
              </div>
              <div
                className="secondary-role-row"
                role="tablist"
                aria-label="Secondary login roles"
              >
                {SECONDARY_ROLES.map((option) => {
                  const isActive = role === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls="login-form-panel"
                      className={`secondary-role-pill ${isActive ? 'active' : ''}`}
                      onClick={() => setRole(option.id)}
                    >
                      <option.Icon size={14} strokeWidth={2.1} aria-hidden="true" />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* LOGIN FORM */}
            <form
              id="login-form-panel"
              onSubmit={handleLogin}
              className="login-form"
              aria-labelledby="login-card-title"
            >
              <AnimatePresence mode="wait">
                <Motion.div
                  key={role}
                  className="form-field-group"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <label htmlFor="login-credential-input" className="field-label">
                    {activeRoleMeta.fieldLabel}
                  </label>
                  <div className="input-field">
                    <span className="input-icon" aria-hidden="true">
                      <RoleCredentialIcon size={18} strokeWidth={2} />
                    </span>
                    <input
                      id="login-credential-input"
                      type="text"
                      aria-label={activeRoleMeta.fieldLabel}
                      autoComplete={role === 'vendor' ? 'email' : 'username'}
                      placeholder={activeRoleMeta.placeholder}
                      value={credential}
                      onChange={(e) => setCredential(e.target.value)}
                      required
                    />
                  </div>
                </Motion.div>
              </AnimatePresence>

              <div className="form-field-group">
                <label htmlFor="login-password-input" className="field-label">
                  Password
                </label>
                <div className="input-field has-toggle">
                  <span className="input-icon" aria-hidden="true">
                    <Lock size={18} strokeWidth={2} />
                  </span>
                  <input
                    id="login-password-input"
                    type={showPassword ? 'text' : 'password'}
                    aria-label="Password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={17} strokeWidth={2} /> : <Eye size={17} strokeWidth={2} />}
                  </button>
                </div>
              </div>

              <Motion.button
                type="submit"
                className={`login-btn ${role}`}
                disabled={isLoading}
                aria-busy={isLoading}
                whileHover={isLoading ? undefined : { y: -2 }}
                whileTap={isLoading ? undefined : { scale: 0.985 }}
                transition={{ duration: 0.18 }}
              >
                {isLoading && <Loader2 size={17} strokeWidth={2.2} className="btn-spinner-icon" aria-hidden="true" />}
                <span>{isLoading ? 'Please wait...' : `Login as ${activeRoleMeta.label}`}</span>
                {!isLoading && <ArrowRight size={17} strokeWidth={2.2} className="btn-arrow-icon" aria-hidden="true" />}
              </Motion.button>
            </form>

            <div className="footer-links">
              <span>Forgot Password?</span>
              <span
                className="link"
                role="button"
                tabIndex={0}
                onClick={() => navigate('/register')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate('/register');
                  }
                }}
              >
                Create Account
              </span>
            </div>
          </Motion.div>
        </div>
      </div>
    </MotionConfig>
  );
};

export default Login;
