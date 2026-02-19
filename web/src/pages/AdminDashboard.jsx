import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logoutUser, getAllUsers, getAttendanceRecords, createUser, db } from '../services/firebase';
import { updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import HarvardNavigation from '../components/HarvardNavigation';

const AdminDashboard = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [message, setMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'teacher',
    assignedTeacher: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      console.log('🔄 Fetching fresh data...');
      const [usersResult, attendanceResult] = await Promise.all([
        getAllUsers(),
        getAttendanceRecords()
      ]);

      if (usersResult.success) {
        setUsers(usersResult.data);
        console.log('📊 Users updated:', usersResult.data.length);
        console.log('👥 User breakdown:', {
          total: usersResult.data.length,
          teachers: usersResult.data.filter(u => u.role === 'teacher').length,
          students: usersResult.data.filter(u => u.role === 'student').length,
          admins: usersResult.data.filter(u => u.role === 'admin').length
        });
      } else {
        setMessage(`Error fetching users: ${usersResult.error}`);
      }
      
      if (attendanceResult.success) {
        setAttendance(attendanceResult.data);
        console.log('📋 Attendance updated:', attendanceResult.data.length);
      } else {
        setMessage(`Error fetching attendance: ${attendanceResult.error}`);
      }
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const result = await logoutUser();
    if (result.success) {
      navigate('/login');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    console.log('🔧 Creating user with data:', newUser);
    
    const result = await createUser(
      newUser.email,
      newUser.password,
      newUser.name,
      newUser.role,
      null, // Admin creates users, no createdBy needed
      newUser.role === 'student' ? newUser.assignedTeacher : newUser.role === 'teacher' ? newUser.assignedTeacher : null
    );

    if (result.success) {
      console.log('✅ User created successfully:', result.data);
      setMessage(`${result.data.message} ${result.data.warning || ''}`);
      setNewUser({ name: '', email: '', password: '', role: 'teacher', assignedTeacher: '' });
      setShowCreateUser(false);
      fetchData();
    } else {
      console.error('❌ Error creating user:', result.error);
      setMessage(`Error: ${result.error}`);
    }
    setLoading(false);
  };

  const handleDeleteUser = async (userId, userName, userRole) => {
    if (window.confirm(`Are you sure you want to delete ${userRole} "${userName}"? This action cannot be undone.`)) {
      try {
        // Delete from Firestore
        await deleteDoc(doc(db, 'users', userId));
        setMessage(`${userRole.charAt(0).toUpperCase() + userRole.slice(1)} "${userName}" deleted successfully.`);

        // If deleting current user, force logout and redirect
        if (userId === user.uid) {
          console.log('🔒 Deleting current user, forcing logout...');
          await logoutUser();
          // Force redirect to login page
          window.location.href = '/login';
        } else {
          // Add small delay to ensure Firestore deletion completes
          setTimeout(() => {
            fetchData(); // Refresh user list
          }, 500);
        }
      } catch (error) {
        setMessage(`Error deleting user: ${error.message}`);
      }
    }
  };

  const getTodayAttendance = () => {
    const today = new Date().toISOString().split('T')[0];
    return attendance.filter(record => record.date === today);
  };

  const getStats = () => {
    const todayAttendance = getTodayAttendance();
    return {
      teachers: users.filter(u => u.role === 'teacher').length,
      students: users.filter(u => u.role === 'student').length,
      present: todayAttendance.filter(a => a.status === 'present').length,
      absent: todayAttendance.filter(a => a.status === 'absent' || a.status === 'late').length,
    };
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const stats = getStats();

  return (
    <>
      <HarvardNavigation />
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{ color: 'var(--harvard-crimson)', fontSize: '2.5rem', marginBottom: '10px' }}>
            Administrative Dashboard
          </h1>
          <p style={{ color: 'var(--harvard-muted)', fontSize: '1.1rem', fontStyle: 'italic' }}>
            Welcome, {userData?.name || 'Administrator'}
          </p>
        </div>

        {message && (
          <div className={message.includes('success') ? 'success-message' : 'error-message'}>
            {message}
          </div>
        )}

        <div className="stats-grid">
          <div 
            className="stat-card clickable-stat-card"
            onClick={() => navigate('/faculty-members')}
            style={{ cursor: 'pointer' }}
          >
            <h3>{stats.teachers}</h3>
            <p>Faculty Members</p>
            <div style={{ fontSize: '12px', color: 'var(--harvard-muted)', marginTop: '5px' }}>
              Click to view →
            </div>
          </div>
          <div 
            className="stat-card clickable-stat-card"
            onClick={() => navigate('/enrolled-students')}
            style={{ cursor: 'pointer' }}
          >
            <h3>{stats.students}</h3>
            <p>Enrolled Students</p>
            <div style={{ fontSize: '12px', color: 'var(--harvard-muted)', marginTop: '5px' }}>
              Click to view →
            </div>
          </div>
          <div 
            className="stat-card clickable-stat-card"
            onClick={() => navigate('/present-today')}
            style={{ cursor: 'pointer' }}
          >
            <h3>{stats.present}</h3>
            <p>Present Today</p>
            <div style={{ fontSize: '12px', color: 'var(--harvard-muted)', marginTop: '5px' }}>
              Click to view →
            </div>
          </div>
          <div 
            className="stat-card clickable-stat-card"
            onClick={() => navigate('/absent-today')}
            style={{ cursor: 'pointer' }}
          >
            <h3>{stats.absent}</h3>
            <p>Absent/Late Today</p>
            <div style={{ fontSize: '12px', color: 'var(--harvard-muted)', marginTop: '5px' }}>
              Click to view →
            </div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: 'var(--harvard-crimson)' }}>User Management</h2>
            <button 
              className="btn btn-success"
              onClick={() => setShowCreateUser(!showCreateUser)}
            >
              Create New User
            </button>
          </div>

          {showCreateUser && (
            <div className="card" style={{ marginBottom: '20px', backgroundColor: 'var(--harvard-light-gray)', border: '1px solid var(--harvard-border)' }}>
              <h3 style={{ color: 'var(--harvard-crimson)' }}>Create New User Account</h3>
              <form onSubmit={handleCreateUser}>
                <div className="form-group">
                  <label>Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newUser.name}
                    onChange={(e) => setNewUser({...newUser, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={newUser.email}
                    onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={newUser.password}
                    onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                    required
                    minLength={6}
                  />
                </div>
                <div className="form-group">
                  <label>Role</label>
                  <select
                    className="form-select"
                    value={newUser.role}
                    onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                  >
                    <option value="teacher">Teacher</option>
                    <option value="student">Student</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                {(newUser.role === 'student' || newUser.role === 'teacher') && (
                  <div className="form-group">
                    <label>{newUser.role === 'student' ? 'Assigned Teacher' : 'Supervisor'}</label>
                    <select
                      className="form-select"
                      value={newUser.assignedTeacher}
                      onChange={(e) => setNewUser({...newUser, assignedTeacher: e.target.value})}
                    >
                      <option value="">Select {newUser.role === 'student' ? 'Teacher' : 'Supervisor'}</option>
                      {users.filter(u => u.role === (newUser.role === 'student' ? 'teacher' : 'admin')).map(teacher => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? 'Creating...' : 'Create User'}
                </button>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  style={{ marginLeft: '10px' }}
                  onClick={() => setShowCreateUser(false)}
                >
                  Cancel
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: 'var(--harvard-crimson)' }}>User Directory</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Search users by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ 
                  width: '300px',
                  marginBottom: '0',
                  fontSize: '14px'
                }}
              />
              <span style={{ 
                fontSize: '12px', 
                color: 'var(--harvard-muted)',
                fontStyle: 'italic'
              }}>
                {users.filter(u => 
                  u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  u.email.toLowerCase().includes(searchQuery.toLowerCase())
                ).length} of {users.length} users
              </span>
            </div>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Created At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.filter(u => 
                u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                u.email.toLowerCase().includes(searchQuery.toLowerCase())
              ).length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center' }}>
                    {searchQuery ? 'No users found matching your search' : 'No users found'}
                  </td>
                </tr>
              ) : (
                users.filter(u => 
                  u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  u.email.toLowerCase().includes(searchQuery.toLowerCase())
                ).map(user => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>
                      <span className={`status-badge ${
                        user.role === 'admin' ? 'status-absent' : 
                        user.role === 'teacher' ? 'status-present' : 'status-late'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}</td>
                    <td>
                      <button 
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDeleteUser(user.id, user.name, user.role)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2 style={{ color: 'var(--harvard-crimson)' }}>Today's Attendance Summary</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Status</th>
                <th>Marked By</th>
              </tr>
            </thead>
            <tbody>
              {getTodayAttendance().length === 0 ? (
                <tr>
                  <td colSpan="3" style={{ textAlign: 'center' }}>
                    No attendance records for today
                  </td>
                </tr>
              ) : (
                getTodayAttendance().slice(0, 10).map(record => {
                  const student = users.find(u => u.id === record.studentId);
                  const markedBy = users.find(u => u.id === record.markedBy);
                  return (
                    <tr key={record.id}>
                      <td>{student ? student.name : 'Unknown'}</td>
                      <td>
                        <span className={`status-badge status-${record.status}`}>
                          {record.status}
                        </span>
                      </td>
                      <td>{markedBy ? markedBy.name : 'Unknown'}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default AdminDashboard;
