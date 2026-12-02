import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login/Login';
import FarmerVerificationForm from './pages/Verification/FarmerVerificationForm';
import Sidebar from './shared/Sidebar/Sidebar';
import FarmerMarketFeed from './pages/MarketFeed/MarketFeed';
import FarmerProfile from './pages/FarmerProfile/FarmerProfile';
import Market from './components/Market/Market';
import CreatePost from './pages/CreatePost/CreatePost';
import RiderDashboard from './components/Rider/DeliveryDashboard';
import PublicMarketFeed from './components/User/MarketFeed';
import AdminDashboard from './components/Admin/AdminDashboard';
import Registration from './pages/Registration/Registration';
import AccountStatus from './pages/Registration/AccountStatus';
import './App.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem('isLoggedIn') === 'true');
  const [authRole, setAuthRole] = useState(() => localStorage.getItem('authRole') || '');
  const [accountStatus, setAccountStatus] = useState(() => localStorage.getItem('userStatus') || 'APPROVED');

  const normalizedRole = authRole.toUpperCase();
  const isFarmer = normalizedRole === 'FARMER' || normalizedRole === '';
  const isPublicUser = normalizedRole === 'PUBLIC';
  const isDeliveryUser = normalizedRole === 'DELIVERY';
  const isAdminUser = normalizedRole === 'ADMIN';

  const homeRoute = accountStatus !== 'APPROVED'
    ? '/account-status'
    : isPublicUser
    ? '/market-feed'
    : isDeliveryUser
      ? '/delivery-dashboard'
      : isAdminUser
        ? '/admin-dashboard'
        : '/profile-feed';

  const handleLogin = (role = '', status = 'APPROVED') => {
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('userStatus', status);
    setAccountStatus(status);
    if (role) {
      localStorage.setItem('authRole', role);
      setAuthRole(role);
    }
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('authRole');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userStatus');
    setIsAuthenticated(false);
    setAuthRole('');
  };

  return (
    <Router>
      <div className="desktop-agri-dashboard">
        {isAuthenticated && isFarmer && <Sidebar onLogout={handleLogout} />}

        <main className={isAuthenticated && isFarmer ? "dashboard-content" : isAuthenticated ? "role-shell-content" : "full-screen-auth"}>
          <Routes>
            <Route path="/login" element={!isAuthenticated ? <Login onLogin={handleLogin} /> : <Navigate to={homeRoute} />} />

            <Route path="/farmer-verification" element={<FarmerVerificationForm />} />
            <Route path="/register" element={!isAuthenticated ? <Registration /> : <Navigate to={homeRoute} />} />
            <Route path="/account-status" element={isAuthenticated && accountStatus !== 'APPROVED' ? <AccountStatus onLogout={handleLogout} /> : <Navigate to={isAuthenticated ? homeRoute : '/login'} />} />

            <Route path="/" element={isAuthenticated ? <Navigate to={homeRoute} /> : <Navigate to="/login" />} />
            <Route path="/profile-feed" element={isAuthenticated && isFarmer ? <FarmerMarketFeed /> : <Navigate to={isAuthenticated ? homeRoute : '/login'} />} />
            <Route path="/market-feed" element={isAuthenticated && isPublicUser ? <PublicMarketFeed /> : <Navigate to={isAuthenticated ? homeRoute : '/login'} />} />
            <Route path="/market" element={isAuthenticated && isFarmer ? <Market /> : <Navigate to={isAuthenticated ? homeRoute : '/login'} />} />
            <Route path="/create" element={isAuthenticated && isFarmer ? <CreatePost /> : <Navigate to={isAuthenticated ? homeRoute : '/login'} />} />
            <Route path="/farmer-profile" element={isAuthenticated && isFarmer ? <FarmerProfile /> : <Navigate to={isAuthenticated ? homeRoute : '/login'} />} />
            <Route path="/admin-dashboard" element={isAuthenticated && isAdminUser ? <AdminDashboard onLogout={handleLogout} /> : <Navigate to={isAuthenticated ? homeRoute : '/login'} />} />
            
            {/* 🔥 FIX: Rider Dashboard Route-ku onLogout Prop perfectly map panniyachu */}
            <Route 
              path="/delivery-dashboard" 
              element={isAuthenticated && isDeliveryUser ? <RiderDashboard onLogout={handleLogout} /> : <Navigate to={isAuthenticated ? homeRoute : '/login'} />} 
            />

            <Route path="*" element={<Navigate to={isAuthenticated ? homeRoute : '/login'} />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;