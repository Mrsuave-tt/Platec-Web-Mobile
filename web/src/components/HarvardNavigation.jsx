import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { logoutUser } from '../services/firebase';

const HarvardNavigation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, userData } = useAuth();

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const getNavItems = () => {
    if (!userData) return [];
    
    const items = [];
    
    if (userData.role === 'admin') {
      items.push(
        { path: '/admin', label: 'Dashboard', icon: '📊' },
        { path: '/user-management', label: 'User Management', icon: '👥' },
        { path: '/attendance-report', label: 'Reports', icon: '📋' }
      );
    } else if (userData.role === 'teacher') {
      items.push(
        { path: '/teacher', label: 'Dashboard', icon: '📊' },
        { path: '/attendance-report', label: 'Reports', icon: '📋' }
      );
    }
    
    return items;
  };

  return (
    <nav className="harvard-nav">
      <div className="nav-container">
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <img 
            src="/harvard-shield.png" 
            alt="Harvard Shield with CCS" 
            style={{
              height: '40px',
              width: 'auto',
              objectFit: 'contain'
            }}
            onError={(e) => {
              // Fallback to text logo if image doesn't load
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'block';
            }}
          />
          <div style={{
            fontSize: '1.5rem',
            color: 'var(--harvard-crimson)',
            fontWeight: 'bold',
            fontFamily: 'Georgia, serif',
            width: '40px',
            height: '40px',
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px solid var(--harvard-crimson)',
            borderRadius: '50%'
          }}>
            H
          </div>
          <a href="/" className="nav-brand" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
            Harvard Attendance
          </a>
        </div>
        
        <ul className="nav-menu">
          {getNavItems().map((item) => (
            <li key={item.path} className="nav-item">
              <a
                href={item.path}
                className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); navigate(item.path); }}
              >
                <span style={{ marginRight: '5px' }}>{item.icon}</span>
                {item.label}
              </a>
            </li>
          ))}
          <li className="nav-item">
            <a
              href="#"
              className="nav-link"
              onClick={async (e) => { e.preventDefault(); await handleLogout(); }}
              style={{ color: 'var(--harvard-gray)' }}
            >
              <span style={{ marginRight: '5px' }}>🚪</span>
              Sign Out
            </a>
          </li>
        </ul>
      </div>
    </nav>
  );
};

export default HarvardNavigation;
