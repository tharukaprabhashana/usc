import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Button,
  TextField,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Chip,
  Alert,
  Tabs,
  Tab,
  CircularProgress,
  IconButton,
  Tooltip,
  Avatar,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
} from '@mui/material';
import {
  Download,
  Assessment,
  TrendingUp,
  School,
  Person,
  Group,
  BarChart,
  FileDownload,
  Analytics,
  Star,
  EmojiEvents,
} from '@mui/icons-material';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
} from 'chart.js';
import { Bar, Line, Pie, Doughnut } from 'react-chartjs-2';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { 
  reportsAPI, 
  classesAPI, 
  subjectsAPI, 
  studentsAPI
} from '../services/api';
import PageHeader from '../components/PageHeader';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  ChartTooltip,
  Legend
);

const Reports = () => {
  const { user, isAdmin } = useAuth();
  const { showSuccess, showError } = useNotification();

  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  // Filters
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedTerm, setSelectedTerm] = useState('1st Term');
  const [academicYear, setAcademicYear] = useState(new Date().getFullYear());
  const [examType, setExamType] = useState('midterm');
  
  // Analytics data
  const [classAnalytics, setClassAnalytics] = useState(null);
  const [studentAnalytics, setStudentAnalytics] = useState(null);
  const [overviewAnalytics, setOverviewAnalytics] = useState(null);

  const terms = ['1st Term', '2nd Term', '3rd Term'];
  const examTypes = ['midterm', 'final', 'quiz', 'assignment'];

  const fetchInitialData = React.useCallback(async () => {
    try {
      setLoading(true);
      const [classesRes, subjectsRes, overviewRes] = await Promise.all([
        classesAPI.getAll(),
        subjectsAPI.getAll(),
        reportsAPI.getOverviewAnalytics({ academicYear })
      ]);
      setClasses(classesRes.data.classes || []);
      setSubjects(subjectsRes.data.subjects || []);
      setOverviewAnalytics(overviewRes.data);
      
      // If user is a teacher, get their classes
      if (!isAdmin && user?.role === 'teacher') {
        // Filter to only classes this teacher teaches
        // This would need to be implemented based on your teacher-class relationship
        setSelectedClass((classesRes.data.classes || [])[0]?._id || '');
      }
    } catch (error) {
      console.error('Error fetching initial data:', error);
      showError('Failed to load initial data');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, user?.role, showError, academicYear]);

  const fetchStudentsForClass = React.useCallback(async () => {
    if (!selectedClass) return;
    try {
      const response = await studentsAPI.getAll({ classFilter: selectedClass });
      setStudents(response.data.students || []);
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  }, [selectedClass]);

  const fetchClassAnalytics = React.useCallback(async () => {
    if (!selectedClass) return;
    try {
      const response = await reportsAPI.getClassAnalytics(selectedClass, {
        academicYear
      });
      setClassAnalytics(response.data);
    } catch (error) {
      console.error('Error fetching class analytics:', error);
      showError('Failed to load class analytics');
    }
  }, [selectedClass, academicYear, showError]);

  const fetchStudentAnalytics = React.useCallback(async () => {
    if (!selectedStudent) return;
    try {
      const response = await reportsAPI.getStudentAnalytics(selectedStudent, {
        academicYear
      });
      setStudentAnalytics(response.data);
    } catch (error) {
      console.error('Error fetching student analytics:', error);
      showError('Failed to load student analytics');
    }
  }, [selectedStudent, academicYear, showError]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    if (selectedClass) {
      fetchClassAnalytics();
      fetchStudentsForClass();
    }
  }, [selectedClass, selectedTerm, academicYear, fetchClassAnalytics, fetchStudentsForClass]);

  useEffect(() => {
    if (selectedStudent) {
      fetchStudentAnalytics();
    }
  }, [selectedStudent, selectedTerm, academicYear, fetchStudentAnalytics]);

  const handleGenerateReport = async (type, format = 'pdf') => {
    try {
      setLoading(true);
      let blob;
      let filename;

      if (type === 'student' && selectedStudent) {
        blob = await reportsAPI.generateStudentReport(selectedStudent, {
          term: selectedTerm,
          academicYear,
          examType,
          format
        });
        const student = students.find(s => s._id === selectedStudent);
        filename = `student_report_${student?.enrollmentNumber || 'unknown'}_${selectedTerm}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      } else if (type === 'class' && selectedClass) {
        blob = await reportsAPI.generateClassReport(selectedClass, {
          term: selectedTerm,
          academicYear,
          examType,
          format
        });
        const selectedClassObj = classes.find(c => c._id === selectedClass);
        
        if (!selectedClassObj) {
          console.error("Selected class not found in the classes list!", selectedClass);
          showError("An unexpected error occurred: The selected class could not be found.");
          setLoading(false);
          return;
        }
        
        const className = selectedClassObj.className || `${selectedClassObj.grade}-${selectedClassObj.section}` || 'unknown';
        filename = `class_report_${className}_${selectedTerm}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      }

      if (blob) {
        // When using responseType: 'blob', axios returns the blob directly in response.data
        const blobData = blob.data ? blob.data : blob;
        const url = window.URL.createObjectURL(blobData);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        showSuccess(`${format.toUpperCase()} report generated successfully`);
      }
    } catch (error) {
      console.error('Error generating report:', error);
      if (error.response?.status === 404) {
        showError('No published marks found for the selected criteria. Please ensure marks are published before generating reports.');
      } else if (error.response?.status === 400) {
        showError(error.response?.data?.message || 'Invalid request parameters');
      } else {
        showError('Failed to generate report. Please try again or contact support.');
      }
    } finally {
      setLoading(false);
    }
  };

  const renderOverviewTab = () => (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <PageHeader title="Reports" breadcrumbs={["Home", "Reports"]} />
      </Grid>
      {/* Compact Left Filter Panel */}
      <Grid item xs={12} md={3}>
        <Paper sx={{ p: 2, position: { md: 'sticky' }, top: { md: 88 } }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Filters</Typography>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField fullWidth select label="Class" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
                <MenuItem value="">Select Class</MenuItem>
                {classes.map((c) => (
                  <MenuItem key={c._id} value={c._id}>{c.className}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth select label="Student" value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)} disabled={!selectedClass}>
                <MenuItem value="">Select Student</MenuItem>
                {students.map((s) => (
                  <MenuItem key={s._id} value={s._id}>{s.fullName}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth select label="Term" value={selectedTerm} onChange={(e) => setSelectedTerm(e.target.value)}>
                {terms.map((t) => (
                  <MenuItem key={t} value={t}>{t}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth select label="Exam Type" value={examType} onChange={(e) => setExamType(e.target.value)}>
                {examTypes.map((t) => (
                  <MenuItem key={t} value={t}>{t}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth type="number" label="Academic Year" value={academicYear} onChange={(e) => setAcademicYear(parseInt(e.target.value))} />
            </Grid>
          </Grid>
        </Paper>
      </Grid>
      <Grid item xs={12} md={9}>
        <Grid container spacing={3}>
          {/* Summary Cards */}
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center">
                  <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                    <School />
                  </Avatar>
                  <Box>
                    <Typography variant="h4">{overviewAnalytics?.totals?.classes || classes.length}</Typography>
                    <Typography variant="body2" color="textSecondary">
                      Total Classes
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center">
                  <Avatar sx={{ bgcolor: 'success.main', mr: 2 }}>
                    <Person />
                  </Avatar>
                  <Box>
                    <Typography variant="h4">{overviewAnalytics?.totals?.students || students.length}</Typography>
                    <Typography variant="body2" color="textSecondary">
                      Total Students
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center">
                  <Avatar sx={{ bgcolor: 'info.main', mr: 2 }}>
                    <Assessment />
                  </Avatar>
                  <Box>
                    <Typography variant="h4">{overviewAnalytics?.totals?.subjects || subjects.length}</Typography>
                    <Typography variant="body2" color="textSecondary">
                      Total Subjects
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center">
                  <Avatar sx={{ bgcolor: 'warning.main', mr: 2 }}>
                    <TrendingUp />
                  </Avatar>
                  <Box>
                    <Typography variant="h4">
                      {overviewAnalytics?.performance?.averagePercentage?.toFixed(1) || 
                       classAnalytics?.termPerformance?.[0]?.averagePercentage?.toFixed(1) || 'N/A'}%
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Overall Average
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Quick Actions */}
          <Grid item xs={12}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <Button
                  variant="contained"
                  startIcon={<Download />}
                  onClick={() => handleGenerateReport('class', 'pdf')}
                  disabled={!selectedClass || loading}
                >
                  Class Report (PDF)
                </Button>
                <Button
                  variant="contained"
                  startIcon={<FileDownload />}
                  onClick={() => handleGenerateReport('class', 'excel')}
                  disabled={!selectedClass || loading}
                >
                  Class Report (Excel)
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Download />}
                  onClick={() => handleGenerateReport('student', 'pdf')}
                  disabled={!selectedStudent || loading}
                >
                  Student Report (PDF)
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<FileDownload />}
                  onClick={() => handleGenerateReport('student', 'excel')}
                  disabled={!selectedStudent || loading}
                >
                  Student Report (Excel)
                </Button>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </Grid>
    </Grid>
  );

  const renderClassAnalyticsTab = () => {
    if (!classAnalytics) {
      return (
        <Alert severity="info">
          Select a class to view detailed analytics
        </Alert>
      );
    }

    // Prepare chart data
    const termLabels = classAnalytics.termPerformance?.map(tp => tp._id) || [];
    const termAverages = classAnalytics.termPerformance?.map(tp => tp.averagePercentage) || [];
    const termPassRates = classAnalytics.termPerformance?.map(tp => 
      (tp.passCount / tp.studentCount * 100).toFixed(1)
    ) || [];

    const termChart = {
      labels: termLabels,
      datasets: [
        {
          label: 'Average Percentage',
          data: termAverages,
          backgroundColor: 'rgba(75, 192, 192, 0.6)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 2,
        },
        {
          label: 'Pass Rate %',
          data: termPassRates,
          backgroundColor: 'rgba(153, 102, 255, 0.6)',
          borderColor: 'rgba(153, 102, 255, 1)',
          borderWidth: 2,
        }
      ],
    };

    // Subject performance chart
    const subjectLabels = classAnalytics.subjectPerformance?.map(sp => sp._id.subjectCode) || [];
    const subjectAverages = classAnalytics.subjectPerformance?.map(sp => sp.overallAverage) || [];

    const subjectChart = {
      labels: subjectLabels,
      datasets: [{
        label: 'Subject Average %',
        data: subjectAverages,
        backgroundColor: [
          'rgba(255, 99, 132, 0.6)',
          'rgba(54, 162, 235, 0.6)',
          'rgba(255, 205, 86, 0.6)',
          'rgba(75, 192, 192, 0.6)',
          'rgba(153, 102, 255, 0.6)',
          'rgba(255, 159, 64, 0.6)',
        ],
      }],
    };

    return (
      <Grid container spacing={3}>
        {/* Term Performance Chart */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Term Performance Trends
            </Typography>
            <Bar 
              data={termChart} 
              options={{
                responsive: true,
                plugins: {
                  legend: { position: 'top' },
                  title: { display: true, text: 'Class Performance Across Terms' }
                },
                scales: {
                  y: { beginAtZero: true, max: 100 }
                }
              }} 
            />
          </Paper>
        </Grid>

        {/* Top Performers */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Top Performers
            </Typography>
            <List>
              {classAnalytics.topPerformers?.slice(0, 5).map((student, index) => (
                <React.Fragment key={student._id}>
                  <ListItem>
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: index < 3 ? 'gold' : 'grey.300' }}>
                        {index < 3 ? <EmojiEvents /> : <Star />}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={student.student.fullName}
                      secondary={`${student.overallPercentage?.toFixed(1)}% - ${student.overallGrade}`}
                    />
                  </ListItem>
                  {index < 4 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Subject Performance Chart */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Subject Performance
            </Typography>
            <Bar 
              data={subjectChart}
              options={{
                responsive: true,
                plugins: {
                  legend: { display: false },
                  title: { display: true, text: 'Average Performance by Subject' }
                },
                scales: {
                  y: { beginAtZero: true, max: 100 }
                }
              }}
            />
          </Paper>
        </Grid>

        {/* Grade Distribution */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Grade Distribution - {selectedTerm}
            </Typography>
            {classAnalytics.gradeDistribution?.length > 0 ? (
              <Doughnut 
                data={{
                  labels: classAnalytics.gradeDistribution[0]?.grades?.map(g => g.grade) || [],
                  datasets: [{
                    data: classAnalytics.gradeDistribution[0]?.grades?.map(g => g.count) || [],
                    backgroundColor: [
                      '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'
                    ],
                  }]
                }}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'bottom' },
                    title: { display: true, text: 'Student Grade Distribution' }
                  }
                }}
              />
            ) : (
              <Alert severity="info">No grade data available for selected term</Alert>
            )}
          </Paper>
        </Grid>
      </Grid>
    );
  };

  const renderStudentAnalyticsTab = () => {
    if (!studentAnalytics) {
      return (
        <Alert severity="info">
          Select a student to view detailed analytics
        </Alert>
      );
    }

    // Student progress chart
    const progressLabels = studentAnalytics.progressData?.map(p => p.term) || [];
    const progressPercentages = studentAnalytics.progressData?.map(p => p.percentage) || [];

    const progressChart = {
      labels: progressLabels,
      datasets: [{
        label: 'Overall Percentage',
        data: progressPercentages,
        fill: false,
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.1
      }]
    };

    return (
      <Grid container spacing={3}>
        {/* Student Progress */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Student Progress Over Time
            </Typography>
            <Line 
              data={progressChart}
              options={{
                responsive: true,
                plugins: {
                  legend: { position: 'top' },
                  title: { display: true, text: 'Academic Progress Tracking' }
                },
                scales: {
                  y: { beginAtZero: true, max: 100 }
                }
              }}
            />
          </Paper>
        </Grid>

        {/* Student Info */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Student Details
            </Typography>
            <Box>
              <Typography variant="body2" color="textSecondary">
                Enrollment Number
              </Typography>
              <Typography variant="body1" gutterBottom>
                {studentAnalytics.student?.enrollmentNumber}
              </Typography>
              
              <Typography variant="body2" color="textSecondary">
                Current Grade
              </Typography>
              <Typography variant="body1" gutterBottom>
                {studentAnalytics.currentGrade || 'N/A'}
              </Typography>
              
              <Typography variant="body2" color="textSecondary">
                Overall Average
              </Typography>
              <Typography variant="body1" gutterBottom>
                {studentAnalytics.overallAverage?.toFixed(1)}%
              </Typography>
            </Box>
          </Paper>
        </Grid>

        {/* Subject-wise Performance */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Subject-wise Performance
            </Typography>
            {studentAnalytics.subjectPerformance?.length > 0 ? (
              <Bar 
                data={{
                  labels: studentAnalytics.subjectPerformance.map(sp => sp.subjectCode),
                  datasets: [{
                    label: 'Percentage',
                    data: studentAnalytics.subjectPerformance.map(sp => sp.percentage),
                    backgroundColor: 'rgba(54, 162, 235, 0.6)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                  }]
                }}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { display: false },
                    title: { display: true, text: `Performance in ${selectedTerm}` }
                  },
                  scales: {
                    y: { beginAtZero: true, max: 100 }
                  }
                }}
              />
            ) : (
              <Alert severity="info">No performance data available</Alert>
            )}
          </Paper>
        </Grid>
      </Grid>
    );
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom fontWeight="bold">
        Reports & Analytics
      </Typography>

      {/* Filters */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Class</InputLabel>
              <Select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                label="Class"
              >
                <MenuItem value="">All Classes</MenuItem>
                {classes.map((cls) => (
                  <MenuItem key={cls._id} value={cls._id}>
                    {cls.className} - Grade {cls.grade}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Student</InputLabel>
              <Select
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
                label="Student"
                disabled={!selectedClass}
              >
                <MenuItem value="">Select Student</MenuItem>
                {students.map((student) => (
                  <MenuItem key={student._id} value={student._id}>
                    {student.fullName} ({student.enrollmentNumber})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={2}>
            <FormControl fullWidth>
              <InputLabel>Term</InputLabel>
              <Select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                label="Term"
              >
                {terms.map((term) => (
                  <MenuItem key={term} value={term}>
                    {term}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={2}>
            <FormControl fullWidth>
              <InputLabel>Exam Type</InputLabel>
              <Select
                value={examType}
                onChange={(e) => setExamType(e.target.value)}
                label="Exam Type"
              >
                {examTypes.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={2}>
            <TextField
              fullWidth
              label="Academic Year"
              type="number"
              value={academicYear}
              onChange={(e) => setAcademicYear(parseInt(e.target.value))}
            />
          </Grid>

          <Grid item xs={12} md={2}>
            <Box display="flex" gap={1}>
              {loading && <CircularProgress size={24} />}
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs 
          value={tabValue} 
          onChange={(e, newValue) => setTabValue(newValue)}
          variant="fullWidth"
        >
          <Tab label="Overview" icon={<Analytics />} />
          <Tab label="Class Analytics" icon={<BarChart />} />
          <Tab label="Student Analytics" icon={<Person />} />
        </Tabs>
      </Paper>

      {/* Tab Content */}
      <Box>
        {tabValue === 0 && renderOverviewTab()}
        {tabValue === 1 && renderClassAnalyticsTab()}
        {tabValue === 2 && renderStudentAnalyticsTab()}
      </Box>
    </Box>
  );
};

export default Reports;
