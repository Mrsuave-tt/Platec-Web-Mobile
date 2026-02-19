import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllUsers } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import HarvardNavigation from '../components/HarvardNavigation';

const FacultyMembers = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const result = await getAllUsers();
      if (result.success) {
        setUsers(result.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <>
        <HarvardNavigation />
        <div className="container">
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Loading faculty members...</p>
          </div>
        </div>
      </>
    );
  }

  const facultyMembers = users.filter(u => u.role === 'teacher');

  return (
    <>
      <HarvardNavigation />
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{ color: 'var(--harvard-crimson)', fontSize: '2.5rem', marginBottom: '10px' }}>
            Faculty Members
          </h1>
          <p style={{ color: 'var(--harvard-muted)', fontSize: '1.1rem', fontStyle: 'italic' }}>
            Harvard University Faculty Directory
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: 'var(--harvard-crimson)' }}>
              Faculty Directory ({facultyMembers.length})
            </h2>
            <button 
              className="btn btn-secondary"
              onClick={() => navigate('/admin')}
            >
              Back to Dashboard
            </button>
          </div>

          {facultyMembers.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--harvard-muted)', padding: '40px' }}>
              No faculty members found
            </p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Students Assigned</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {facultyMembers.map(teacher => {
                  const assignedStudents = users.filter(u => u.role === 'student' && u.assignedTeacher === teacher.id);
                  return (
                    <tr key={teacher.id}>
                      <td>
                        <div style={{ fontWeight: '600', color: 'var(--harvard-text)' }}>
                          {teacher.name}
                        </div>
                      </td>
                      <td>{teacher.email}</td>
                      <td>Academic Department</td>
                      <td>
                        <span className="status-badge status-present">
                          {assignedStudents.length} students
                        </span>
                      </td>
                      <td>
                        <span className="status-badge status-present">
                          Active
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
};

export default FacultyMembers;
