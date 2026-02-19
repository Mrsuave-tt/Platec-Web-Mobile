import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { getStudentAttendance, getAttendanceStats, logoutUser, getStudentNotifications, listenToStudentNotifications, listenToStudentAttendance } from '../services/firebase';

const HomeScreen = ({ navigation }) => {
  const { user, userData } = useAuth();
  const [attendance, setAttendance] = useState([]);
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchData();
  }, [user]);

  useEffect(() => {
    // Set up real-time notification listener
    if (user) {
      console.log('🔄 Setting up real-time notifications for user:', user.uid);
      console.log('👤 User logged in:', user.email);
      
      const unsubscribe = listenToStudentNotifications(user.uid, (newNotifications) => {
        console.log('🔔 Real-time notifications received:', newNotifications.length);
        console.log('📊 New notifications data:', newNotifications);
        setNotifications(newNotifications);
      });
      
      return () => {
        console.log('🔕 Cleaning up notification listener');
        unsubscribe();
      };
    } else {
      console.log('❌ No user logged in for notifications');
    }
  }, [user]);

  useEffect(() => {
    // Set up real-time attendance listener
    if (user) {
      console.log('🔄 Setting up real-time attendance for user:', user.uid);
      const unsubscribe = listenToStudentAttendance(user.uid, (newAttendance) => {
        console.log('📊 Real-time attendance received:', newAttendance.length);
        setAttendance(newAttendance);
        setStats(getAttendanceStats(newAttendance));
        setLoading(false);
      });
      
      return () => {
        console.log('🔕 Cleaning up attendance listener');
        unsubscribe();
      };
    }
  }, [user]);

  const fetchData = async () => {
    if (!user) return;

    try {
      console.log('🔄 Mobile app fetching data for user:', user.uid);
      
      const [attendanceResult, notificationsResult] = await Promise.all([
        getStudentAttendance(user.uid),
        getStudentNotifications(user.uid)
      ]);

      if (attendanceResult.success) {
        setAttendance(attendanceResult.data);
        setStats(getAttendanceStats(attendanceResult.data));
        console.log('📊 Mobile attendance loaded:', attendanceResult.data.length);
      } else {
        console.error('❌ Mobile attendance error:', attendanceResult.error);
      }

      if (notificationsResult.success) {
        setNotifications(notificationsResult.data);
        console.log('🔔 Mobile notifications loaded:', notificationsResult.data.length);
        notificationsResult.data.forEach(notification => {
          console.log(`📱 Notification: ${notification.title} - ${notification.message}`);
        });
      } else {
        console.error('❌ Mobile notifications error:', notificationsResult.error);
      }
    } catch (error) {
      console.error('❌ Mobile app data fetch error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleLogout = async () => {
    await logoutUser();
  };

  const getTodayAttendance = () => {
    const today = new Date().toISOString().split('T')[0];
    console.log('📅 Mobile - Today\'s date:', today);
    console.log('📊 Mobile - Available attendance records:', attendance);
    const todayRecord = attendance.find(record => record.date === today);
    console.log('🔍 Mobile - Today\'s attendance:', todayRecord);
    return todayRecord;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  const todayAttendance = getTodayAttendance();

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello,</Text>
          <Text style={styles.name}>{userData?.name || 'Student'}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            onPress={() => navigation.navigate('Notifications')} 
            style={styles.notificationButton}
          >
            <Text style={styles.notificationIcon}>🔔</Text>
            {notifications.filter(n => !n.read).length > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.badgeText}>
                  {notifications.filter(n => !n.read).length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Today's Status */}
      <View style={styles.todayCard}>
        <Text style={styles.todayTitle}>Today's Attendance</Text>
        {todayAttendance ? (
          <View style={[
            styles.statusBadge,
            todayAttendance.status === 'present' && styles.statusPresent,
            todayAttendance.status === 'absent' && styles.statusAbsent,
            todayAttendance.status === 'late' && styles.statusLate,
          ]}>
            <Text style={styles.statusText}>
              {todayAttendance.status.toUpperCase()}
            </Text>
          </View>
        ) : (
          <Text style={styles.notMarked}>Not marked yet</Text>
        )}
      </View>

      {/* Statistics */}
      {stats && (
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Days</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#28a745' }]}>{stats.present}</Text>
            <Text style={styles.statLabel}>Present</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#dc3545' }]}>{stats.absent}</Text>
            <Text style={styles.statLabel}>Absent</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#ffc107' }]}>{stats.late}</Text>
            <Text style={styles.statLabel}>Late</Text>
          </View>
        </View>
      )}

      {/* Attendance Percentage */}
      {stats && (
        <View style={styles.percentCard}>
          <Text style={styles.percentNumber}>{stats.presentPercent}%</Text>
          <Text style={styles.percentLabel}>Attendance Rate</Text>
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Attendance')}
        >
          <Text style={styles.actionButtonText}>View Attendance History</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Notifications')}
        >
          <Text style={styles.actionButtonText}>View Notifications</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: '#667eea',
    padding: 20,
    paddingTop: 60,
    paddingBottom: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 5,
  },
  logoutButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  logoutText: {
    color: '#fff',
    fontWeight: '600',
  },
  todayCard: {
    backgroundColor: '#fff',
    margin: 20,
    marginTop: -20,
    padding: 20,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  todayTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  statusBadge: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    alignSelf: 'flex-start',
  },
  statusPresent: {
    backgroundColor: '#d4edda',
  },
  statusAbsent: {
    backgroundColor: '#f8d7da',
  },
  statusLate: {
    backgroundColor: '#fff3cd',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  notMarked: {
    fontSize: 16,
    color: '#666',
    fontStyle: 'italic',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#667eea',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  percentCard: {
    backgroundColor: '#667eea',
    margin: 20,
    padding: 30,
    borderRadius: 15,
    alignItems: 'center',
  },
  percentNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
  },
  percentLabel: {
    fontSize: 16,
    color: '#fff',
    marginTop: 5,
  },
  actionsContainer: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  actionButton: {
    backgroundColor: '#fff',
    padding: 18,
    borderRadius: 10,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#667eea',
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationButton: {
    position: 'relative',
    marginRight: 15,
  },
  notificationIcon: {
    fontSize: 24,
  },
  notificationBadge: {
    position: 'absolute',
    right: -6,
    top: -3,
    backgroundColor: '#ff4444',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default HomeScreen;
