import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutGrid, Calendar, Shield, LogOut, LogIn, UserPlus } from 'lucide-react';

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="glass-card" style={{ borderRadius: 0, borderTop: 0, borderLeft: 0, borderRight: 0, sticky: 'top', top: 0, zIndex: 100 }}>
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.5rem' }}>
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ background: 'var(--primary-gradient)', padding: '0.5rem', borderRadius: 'var(--radius-md)', display: 'flex' }}>
            <LayoutGrid size={22} color="white" />
          </div>
          <span style={{ fontSize: '1.25rem', fontWeight: 800, background: 'var(--primary-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            FlexSpace
          </span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link
            to="/spaces"
            className={`btn ${isActive('/spaces') ? 'btn-primary' : 'btn-secondary'}`}
          >
            <LayoutGrid size={16} />
            Explore Spaces
          </Link>

          {user ? (
            <>
              {isAdmin ? (
                <Link
                  to="/admin"
                  className={`btn ${isActive('/admin') ? 'btn-primary' : 'btn-secondary'}`}
                >
                  <Shield size={16} />
                  Admin Dashboard
                </Link>
              ) : (
                <Link
                  to="/dashboard"
                  className={`btn ${isActive('/dashboard') ? 'btn-primary' : 'btn-secondary'}`}
                >
                  <Calendar size={16} />
                  My Bookings
                </Link>
              )}

              <div style={{ width: 1, height: 24, background: 'var(--border-color)', margin: '0 0.25rem' }} />

              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {user.name} ({user.role})
              </span>

              <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.5rem 0.75rem' }}>
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary">
                <LogIn size={16} />
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary">
                <UserPlus size={16} />
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
