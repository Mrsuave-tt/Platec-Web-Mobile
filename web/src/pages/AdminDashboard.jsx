import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logoutUser, getAllUsers, getAttendanceRecords, createUser, db } from '../services/firebase';
import { updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';

const AdminDashboard = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [message, setMessage] = useState('');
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

  // Function to assign existing unassigned students to a new teacher
  const assignUnassignedStudentsToTeacher = async (teacherId) => {
    try {
      console.log(`🎯 Starting student assignment for new teacher: ${teacherId}`);
      
      // Get all students without assignedTeacher
      const allStudentsResult = await getAllUsers('student');
      if (allStudentsResult.success) {
        const allStudents = allStudentsResult.data;
        console.log(`📊 Total students in system: ${allStudents.length}`);
        
        // Show all students and their assignment status
        allStudents.forEach(student => {
          console.log(`👤 Student: ${student.name}, Assigned: ${student.assignedTeacher || 'None'}, CreatedBy: ${student.createdBy || 'None'}`);
        });
        
        const unassignedStudents = allStudents.filter(student => !student.assignedTeacher && !student.createdBy);
        console.log(`📋 Found ${unassignedStudents.length} truly unassigned students for teacher ${teacherId}`);
        
        if (unassignedStudents.length === 0) {
          console.log('⚠️ No unassigned students found to assign');
          return 0;
        }
        
        // Get current teachers to calculate fair distribution
        const currentTeachers = users.filter(u => u.role === 'teacher');
        const totalTeachers = currentTeachers.length + 1; // +1 for the new teacher
        
        console.log(`👥 Current teachers: ${currentTeachers.length}, Total after adding: ${totalTeachers}`);
        
        // Calculate how many students to assign (fair distribution)
        let studentsToAssign = [];
        if (unassignedStudents.length > 0) {
          // Assign roughly equal number of students to each teacher
          const maxStudentsPerTeacher = Math.ceil(unassignedStudents.length / totalTeachers);
          
          console.log(`📊 Max students per teacher: ${maxStudentsPerTeacher}`);
          
          // Take up to maxStudentsPerTeacher students for this teacher
          studentsToAssign = unassignedStudents.slice(0, maxStudentsPerTeacher);
        }
        
        console.log(`📚 Assigning ${studentsToAssign.length} students to new teacher`);
        
        // Assign each selected student to the new teacher
        for (const student of studentsToAssign) {
          await updateDoc(doc(db, 'users', student.id), {
            assignedTeacher: teacherId,
            updatedAt: new Date().toISOString()
          });
          console.log(`✅ Assigned student ${student.name} to teacher`);
        }
        
        return studentsToAssign.length;
      }
      return 0;
    } catch (error) {
      console.error('❌ Error assigning students:', error);
      return 0;
    }
  };

  const handleDeleteUser = async (userId, userName, userRole) => {
    if (window.confirm(`Are you sure you want to delete ${userRole} "${userName}"? This action cannot be undone.`)) {
      try {
        // Delete from Firestore
        await deleteDoc(doc(db, 'users', userId));
        setMessage(`${userRole.charAt(0).toUpperCase() + userRole.slice(1)} "${userName}" deleted successfully.`);
        
        // If deleting the current user, force logout and redirect
        if (userId === user.uid) {
          console.log('🔒 Deleting current user, forcing logout...');
          await logoutUser();
          // Force redirect to login page
          window.location.href = '/login';
        } else {
          // Add small delay to ensure Firestore deletion completes
          setTimeout(() => {
            fetchData(); // Refresh the user list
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
    <div className="container">
      <div className="header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Welcome, {userData?.name || 'Admin'}</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/user-management')}>
            Manage Users
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/attendance-report')}>
            Reports
          </button>
          <button className="btn btn-danger" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      {message && (
        <div className={message.includes('success') ? 'success-message' : 'error-message'}>
          {message}
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <h3>{stats.teachers}</h3>
          <p>Total Teachers</p>
        </div>
        <div className="stat-card">
          <h3>{stats.students}</h3>
          <p>Total Students</p>
        </div>
        <div className="stat-card">
          <h3>{stats.present}</h3>
          <p>Present Today</p>
        </div>
        <div className="stat-card">
          <h3>{stats.absent}</h3>
          <p>Absent/Late Today</p>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2>Quick Actions</h2>
          <button 
            className="btn btn-success"
            onClick={() => setShowCreateUser(!showCreateUser)}
          >
            Create User
          </button>
        </div>

        {showCreateUser && (
          <div className="card" style={{ marginBottom: '20px', backgroundColor: '#f8f9fa' }}>
            <h3>Create New User</h3>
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
              {newUser.role === 'student' && (
                <div className="form-group">
                  <label>Assign to Teacher</label>
                  <select
                    className="form-select"
                    value={newUser.assignedTeacher}
                    onChange={(e) => setNewUser({...newUser, assignedTeacher: e.target.value})}
                  >
                    <option value="">Select Teacher</option>
                    {users.filter(u => u.role === 'teacher').map(teacher => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.name} ({teacher.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {newUser.role === 'teacher' && (
                <div className="form-group">
                  <label>Assign Existing Students</label>
                  <select
                    className="form-select"
                    value={newUser.assignedTeacher}
                    onChange={(e) => setNewUser({...newUser, assignedTeacher: e.target.value})}
                  >
                    <option value="">Select Students to Assign (Optional)</option>
                    <option value="">-- Create Teacher First --</option>
                  </select>
                  <small style={{ color: '#666', display: 'block', marginTop: '5px' }}>
                    Note: You can assign existing students to this teacher after creation
                  </small>
                </div>
              )}
              <button type="submit" className="btn btn-success">
                Create User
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
        <h2>Users Management</h2>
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
            {users.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center' }}>
                  No users found
                </td>
              </tr>
            ) : (
              users.map(user => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`badge ${
                      user.role === 'admin' ? 'bg-danger' : 
                      user.role === 'teacher' ? 'bg-primary' : 'bg-success'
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
        <h2>Today's Attendance Summary</h2>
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
  );
};

export default AdminDashboard;
