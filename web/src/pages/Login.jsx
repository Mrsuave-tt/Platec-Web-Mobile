import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser, createUser } from '../services/firebase';

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await loginUser(email, password);
    
    if (result.success) {
      // Navigation will be handled by AuthContext and App routing
      console.log('Login successful');
      setLoading(false);
      // Navigate to root to trigger role-based redirect
      navigate('/', { replace: true });
    } else {
      setError(result.error);
      setLoading(false);
    }
  };

  const handleCreateAdmin = async () => {
    setLoading(true);
    setError('');

    const result = await createUser(
      'admin@attendance.com',
      'admin123456',
      'System Admin',
      'admin'
    );

    if (result.success) {
      setError('Admin user created! You can now login with admin@attendance.com / admin123456');
      setLoading(false);
    } else {
      setError(`Error creating admin: ${result.error}`);
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h2>Attendance Management System</h2>
        <p style={{ textAlign: 'center', marginBottom: '20px', color: '#666' }}>
          Sign in to continue
        </p>
        
        {error && (
          <div className="error-message">{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter your email"
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '10px' }}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '20px', textAlign: 'center' }}>
          <button 
            type="button" 
            className="btn btn-secondary" 
            onClick={handleCreateAdmin}
            disabled={loading}
            style={{ fontSize: '12px', padding: '8px 16px' }}
          >
            {loading ? 'Creating...' : 'Create Admin User'}
          </button>
          <p style={{ fontSize: '11px', color: '#999', marginTop: '5px' }}>
            Creates admin@attendance.com / admin123456
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
