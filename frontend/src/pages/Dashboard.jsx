import React, { useState, useEffect } from 'react';
import { Box, Grid, Paper, Typography, Card, CardContent, CardActionArea, Skeleton, useTheme } from '@mui/material';
import {
  People,
  School,
  Class,
  Assignment,
  TrendingUp,
  Assessment,
  Timeline,
  BarChart,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import PageHeader from '../components/PageHeader';
import {
  studentsAPI,
  teachersAPI,
  classesAPI,
  marksAPI,
  reportsAPI,
} from '../services/api';

const StatCard = ({ title, value, icon, color, loading, onClick }) => {
  const theme = useTheme();
  
  return (
    <Card 
      sx={{ 
        height: '100%',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform 0.2s, box-shadow 0.2s',
        '&:hover': onClick ? {
          transform: 'translateY(-4px)',
          boxShadow: theme.shadows[8],
        } : {},
      }}
      onClick={onClick}
    >
      <CardActionArea disabled={!onClick}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <Box
              sx={{
                backgroundColor: `${color}.light`,
                borderRadius: '50%',
                p: 1,
                mr: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {React.cloneElement(icon, { 
                sx: { color: `${color}.main`, fontSize: 32 } 
              })}
            </Box>
            <Box>
              <Typography variant="h6" component="div" color="text.secondary">
                {title}
              </Typography>
              {loading ? (
                <Skeleton variant="text" width={60} height={40} />
              ) : (
                <Typography variant="h4" component="div" fontWeight="bold">
                  {value}
                </Typography>
              )}
            </Box>
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
};

const Dashboard = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user, isAdmin, isTeacher } = useAuth();
  const { showError } = useNotification();

  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    classes: 0,
    subjects: 0,
    averageMarks: 0,
  });
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const promises = [];

        if (isAdmin()) {
          promises.push(
            studentsAPI.getStudents({ limit: 1 }),
            teachersAPI.getTeachers({ limit: 1 }),
            classesAPI.getClasses({ limit: 1 }),
            marksAPI.getStatistics(),
            reportsAPI.getOverviewAnalytics(),
          );
        } else if (isTeacher()) {
          promises.push(
            marksAPI.getStatistics(),
            reportsAPI.getOverviewAnalytics(),
          );
        }

        const results = await Promise.allSettled(promises);
        
        if (isAdmin()) {
          const [studentsRes, teachersRes, classesRes, marksRes, analyticsRes] = results;
          
          // Calculate overall average from subject stats
          let overallAverage = 0;
          if (marksRes.status === 'fulfilled' && marksRes.value?.data?.subjectStats) {
            const subjectStats = marksRes.value.data.subjectStats;
            const subjects = Object.keys(subjectStats);
            if (subjects.length > 0) {
              const totalAverage = subjects.reduce((sum, subject) => {
                return sum + (subjectStats[subject].averagePercentage || 0);
              }, 0);
              overallAverage = totalAverage / subjects.length;
            }
          }
          
          setStats({
            students: studentsRes.status === 'fulfilled' && studentsRes.value?.data?.total ? studentsRes.value.data.total : 0,
            teachers: teachersRes.status === 'fulfilled' && teachersRes.value?.data?.total ? teachersRes.value.data.total : 0,
            classes: classesRes.status === 'fulfilled' && classesRes.value?.data?.total ? classesRes.value.data.total : 0,
            averageMarks: overallAverage.toFixed(1),
          });

          if (analyticsRes.status === 'fulfilled' && analyticsRes.value?.data) {
            setAnalytics(analyticsRes.value.data);
          }
        } else if (isTeacher()) {
          const [marksRes, analyticsRes] = results;
          
          // Calculate overall average from subject stats for teachers
          let overallAverage = 0;
          if (marksRes.status === 'fulfilled' && marksRes.value?.data?.subjectStats) {
            const subjectStats = marksRes.value.data.subjectStats;
            const subjects = Object.keys(subjectStats);
            if (subjects.length > 0) {
              const totalAverage = subjects.reduce((sum, subject) => {
                return sum + (subjectStats[subject].averagePercentage || 0);
              }, 0);
              overallAverage = totalAverage / subjects.length;
            }
          }
          
          setStats(prev => ({
            ...prev,
            averageMarks: overallAverage.toFixed(1),
          }));

          if (analyticsRes.status === 'fulfilled' && analyticsRes.value?.data) {
            setAnalytics(analyticsRes.value.data);
          }
        }

      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        // Ensure stats are set to safe defaults on error
        setStats({
          students: 0,
          teachers: 0,
          classes: 0,
          subjects: 0,
          averageMarks: 0,
        });
        showError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isAdmin, isTeacher, showError]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getQuickActions = () => {
    const actions = [];
    
    if (isAdmin()) {
      actions.push(
        { title: 'Add Student', path: '/students', icon: <People />, color: 'primary' },
        { title: 'Add Teacher', path: '/teachers', icon: <School />, color: 'secondary' },
        { title: 'Manage Classes', path: '/classes', icon: <Class />, color: 'success' },
        { title: 'View Reports', path: '/reports', icon: <Assessment />, color: 'warning' },
      );
    } else if (isTeacher()) {
      actions.push(
        { title: 'Enter Marks', path: '/marks', icon: <Assignment />, color: 'primary' },
        { title: 'View Reports', path: '/reports', icon: <Assessment />, color: 'secondary' },
        { title: 'My Classes', path: '/classes', icon: <Class />, color: 'success' },
      );
    }

    return actions;
  };

  return (
    <Box>
      <PageHeader
        title={`Dashboard`}
        breadcrumbs={[`Home`, `Dashboard`]}
      />
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h3" sx={{ mb: 0.5 }}>
          {getGreeting()}, {user?.name || 'User'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Welcome back to your {user?.role === 'admin' ? 'admin' : user?.role === 'teacher' ? 'teacher' : 'user'} dashboard
        </Typography>
      </Paper>

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {isAdmin() && (
          <>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                title="Total Students"
                value={stats?.students || 0}
                icon={<People />}
                color="primary"
                loading={loading}
                onClick={() => navigate('/students')}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                title="Total Teachers"
                value={stats?.teachers || 0}
                icon={<School />}
                color="secondary"
                loading={loading}
                onClick={() => navigate('/teachers')}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                title="Total Classes"
                value={stats?.classes || 0}
                icon={<Class />}
                color="success"
                loading={loading}
                onClick={() => navigate('/classes')}
              />
            </Grid>
          </>
        )}
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Average Marks"
            value={`${stats?.averageMarks || 0}%`}
            icon={<TrendingUp />}
            color="warning"
            loading={loading}
            onClick={() => navigate('/reports')}
          />
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Typography variant="h5" sx={{ mb: 3, fontWeight: 'bold' }}>
        Quick Actions
      </Typography>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {getQuickActions().map((action, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card 
              sx={{ 
                height: '120px',
                cursor: 'pointer',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: theme.shadows[8],
                },
              }}
              onClick={() => navigate(action.path)}
            >
              <CardActionArea sx={{ height: '100%' }}>
                <CardContent sx={{ 
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                }}>
                  <Box
                    sx={{
                      backgroundColor: `${action.color}.light`,
                      borderRadius: '50%',
                      p: 1,
                      mb: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {React.cloneElement(action.icon, { 
                      sx: { color: `${action.color}.main`, fontSize: 28 } 
                    })}
                  </Box>
                  <Typography variant="body1" fontWeight="medium">
                    {action.title}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Recent Activity / Analytics */}
      {analytics && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Timeline sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6" fontWeight="bold">
                  Recent Activity
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Activity tracking coming soon...
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <BarChart sx={{ mr: 1, color: 'secondary.main' }} />
                <Typography variant="h6" fontWeight="bold">
                  Performance Overview
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Charts and analytics coming soon...
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      )}
    </Box>
  );
};

export default Dashboard;
