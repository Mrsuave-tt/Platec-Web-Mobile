import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllUsers } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import HarvardNavigation from '../components/HarvardNavigation';

const EnrolledStudents = () => {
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
            <p>Loading enrolled students...</p>
          </div>
        </div>
      </>
    );
  }

  const students = users.filter(u => u.role === 'student');

  return (
    <>
      <HarvardNavigation />
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{ color: 'var(--harvard-crimson)', fontSize: '2.5rem', marginBottom: '10px' }}>
            Enrolled Students
          </h1>
          <p style={{ color: 'var(--harvard-muted)', fontSize: '1.1rem', fontStyle: 'italic' }}>
            Student Enrollment Directory
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: 'var(--harvard-crimson)' }}>
              Student Directory ({students.length})
            </h2>
            <button 
              className="btn btn-secondary"
              onClick={() => navigate('/admin')}
            >
              Back to Dashboard
            </button>
          </div>

          {students.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--harvard-muted)', padding: '40px' }}>
              No students enrolled
            </p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Student ID</th>
                  <th>Assigned Teacher</th>
                  <th>Enrollment Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map(student => {
                  const assignedTeacher = users.find(u => u.id === student.assignedTeacher);
                  return (
                    <tr key={student.id}>
                      <td>
                        <div style={{ fontWeight: '600', color: 'var(--harvard-text)' }}>
                          {student.name}
                        </div>
                      </td>
                      <td>{student.email}</td>
                      <td>
                        <span style={{ fontFamily: 'monospace', background: 'var(--harvard-light-gray)', padding: '4px 8px', borderRadius: '4px' }}>
                          {student.id.slice(-6)}
                        </span>
                      </td>
                      <td>
                        {assignedTeacher ? (
                          <span className="status-badge status-present">
                            {assignedTeacher.name}
                          </span>
                        ) : (
                          <span className="status-badge status-absent">
                            Not Assigned
                          </span>
                        )}
                      </td>
                      <td>{student.createdAt ? new Date(student.createdAt).toLocaleDateString() : '-'}</td>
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

export default EnrolledStudents;
