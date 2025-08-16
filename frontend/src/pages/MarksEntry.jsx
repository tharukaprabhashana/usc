import React, { useState, useEffect } from 'react';
import { Box, Typography, Button, Paper, Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem, Grid, Chip, IconButton, Tooltip, InputAdornment, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Card, CardContent, Alert, Tabs, Tab } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import {
  Add,
  Edit,
  Delete,
  Search,
  Save,
  Clear,
  Assessment,
  Grade,
  TrendingUp,
  School,
} from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { marksAPI, classesAPI, subjectsAPI, studentsAPI } from '../services/api';

const MarksEntry = () => {
  const { user } = useAuth();
  const { showSuccess, showError } = useNotification();

  const [tabValue, setTabValue] = useState(0);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTerm, setSelectedTerm] = useState('1st Term');
  const [selectedExamType, setSelectedExamType] = useState('midterm');
  const [academicYear, setAcademicYear] = useState(new Date().getFullYear());

  // Marks entry form
  const [marksData, setMarksData] = useState([]);

  const examTypes = [
    { value: 'midterm', label: 'Mid Term' },
    { value: 'final', label: 'Final Exam' },
    { value: 'quiz', label: 'Quiz' },
    { value: 'assignment', label: 'Assignment' },
    { value: 'project', label: 'Project' }
  ];

  const terms = ['1st Term', '2nd Term', '3rd Term'];

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [classesResponse, subjectsResponse] = await Promise.all([
          classesAPI.getClasses(),
          subjectsAPI.getSubjects()
        ]);

        if (classesResponse.data) {
          setClasses(classesResponse.data.classes || []);
        }
        if (subjectsResponse.data) {
          setSubjects(subjectsResponse.data.subjects || []);
        }
      } catch (error) {
        console.error('Error loading initial data:', error);
        // Ensure arrays are set even on error to prevent undefined filter errors
        setClasses([]);
        setSubjects([]);
        showError('Failed to load classes and subjects');
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [showError]);

  useEffect(() => {
    const loadData = async () => {
        if (selectedClass && selectedSubject) {
        try {
          setLoading(true);
          
          // Load students for selected class
          const studentsResponse = await studentsAPI.getStudents({
            class: selectedClass
          });

          const classStudents = studentsResponse.data.students || [];
          setStudents(classStudents);

          // Load existing marks
          try {
            const marksResponse = await marksAPI.getMarks({
              classId: selectedClass,
              term: selectedTerm,
              examType: selectedExamType,
              academicYear: academicYear
            });

            const existingMarks = marksResponse.data.marks || [];

            // Initialize marks data for entry
            const initialMarksData = classStudents.map(student => {
              const existingMark = existingMarks.find(mark => 
                mark.student === student._id || mark.student._id === student._id
              );
              
              // Find the specific subject marks within the record
              const subjectMark = existingMark?.subjectMarks?.find(sm => 
                sm.subject === selectedSubject || sm.subject._id === selectedSubject
              );
              
              return {
                studentId: student._id,
                studentName: student.fullName,
                enrollmentNumber: student.enrollmentNumber,
                marksObtained: subjectMark?.marksObtained || '',
                maxMarks: subjectMark?.maxMarks || 100,
                grade: subjectMark?.grade || '',
                remarks: subjectMark?.remarks || '',
                markId: existingMark?._id || null
              };
            });

            setMarksData(initialMarksData);
          } catch {
            console.log('No existing marks found, initializing empty marks');
            const initialMarksData = classStudents.map(student => ({
              studentId: student._id,
              studentName: student.fullName,
              enrollmentNumber: student.enrollmentNumber,
              marksObtained: '',
              maxMarks: 100,
              grade: '',
              remarks: '',
              markId: null
            }));
            setMarksData(initialMarksData);
          }

        } catch (error) {
          console.error('Error loading students and marks:', error);
          showError('Failed to load students and marks data');
        } finally {
          setLoading(false);
        }
      }
    };
    
    loadData();
  }, [selectedClass, selectedSubject, selectedTerm, selectedExamType, academicYear, showError]);

  const calculateGrade = (marksObtained, maxMarks) => {
    const percentage = (marksObtained / maxMarks) * 100;
    if (percentage >= 95) return 'A+';
    if (percentage >= 90) return 'A';
    if (percentage >= 85) return 'A-';
    if (percentage >= 80) return 'B+';
    if (percentage >= 75) return 'B';
    if (percentage >= 70) return 'B-';
    if (percentage >= 65) return 'C+';
    if (percentage >= 60) return 'C';
    if (percentage >= 55) return 'C-';
    if (percentage >= 50) return 'D+';
    if (percentage >= 45) return 'D';
    return 'F';
  };

  const handleMarksChange = (index, field, value) => {
    const updatedMarksData = [...marksData];
    updatedMarksData[index] = { ...updatedMarksData[index], [field]: value };

    // Auto-calculate grade when marks are entered
    if (field === 'marksObtained' || field === 'maxMarks') {
      const marksObtained = parseFloat(updatedMarksData[index].marksObtained) || 0;
      const maxMarks = parseFloat(updatedMarksData[index].maxMarks) || 100;
      
      if (marksObtained > 0 && maxMarks > 0) {
        updatedMarksData[index].grade = calculateGrade(marksObtained, maxMarks);
      }
    }

    setMarksData(updatedMarksData);
  };

  const handleSaveMarks = async () => {
    try {
      if (!selectedClass || !selectedSubject) {
        showError('Please select class and subject');
        return;
      }

      setLoading(true);

      // Prepare marks data for API - create separate records for each student-subject combination
      const marksToSave = marksData
        .filter(mark => mark.marksObtained !== '' && mark.marksObtained !== null)
        .map(mark => ({
          student: mark.studentId,
          class: selectedClass,
          academicYear: academicYear,
          term: selectedTerm,
          examType: selectedExamType,
          subjectMarks: [{
            subject: selectedSubject,
            marksObtained: parseFloat(mark.marksObtained),
            maxMarks: parseFloat(mark.maxMarks),
            grade: mark.grade,
            percentage: (parseFloat(mark.marksObtained) / parseFloat(mark.maxMarks)) * 100,
            isPassed: parseFloat(mark.marksObtained) >= (parseFloat(mark.maxMarks) * 0.4),
            remarks: mark.remarks || ''
          }],
          lastUpdatedBy: user.teacherInfo?.id || user.id
        }));

      if (marksToSave.length === 0) {
        showError('Please enter marks for at least one student');
        return;
      }

      // Save each student's marks individually to avoid merging issues
      let successCount = 0;
      const errors = [];
      
      for (const markData of marksToSave) {
        try {
          await marksAPI.bulkCreateMarks([markData]);
          successCount++;
        } catch (error) {
          console.error('Error saving marks for student:', markData.student, error);
          errors.push(`Failed to save marks for student ${markData.student}`);
        }
      }
      
      if (successCount > 0) {
        showSuccess(`Marks saved successfully for ${successCount} students`);
      }
      
      if (errors.length > 0) {
        showError(`Some marks failed to save: ${errors.join(', ')}`);
      }
      
      // Reload the marks data to reflect changes
      const marksResponse = await marksAPI.getMarks({
        classId: selectedClass,
        term: selectedTerm,
        examType: selectedExamType,
        academicYear: academicYear
      });

      const existingMarks = marksResponse.data.marks || [];

      // Initialize marks data with updated information
      const updatedMarksData = students.map(student => {
        const existingMark = existingMarks.find(mark => 
          mark.student === student._id || mark.student._id === student._id
        );
        
        // Find the specific subject marks within the record
        const subjectMark = existingMark?.subjectMarks?.find(sm => 
          sm.subject === selectedSubject || sm.subject._id === selectedSubject
        );
        
        return {
          studentId: student._id,
          studentName: student.fullName,
          enrollmentNumber: student.enrollmentNumber,
          marksObtained: subjectMark?.marksObtained || '',
          maxMarks: subjectMark?.maxMarks || 100,
          grade: subjectMark?.grade || '',
          remarks: subjectMark?.remarks || '',
          markId: existingMark?._id || null
        };
      });

      setMarksData(updatedMarksData);

    } catch (error) {
      console.error('Error saving marks:', error);
      showError(error.response?.data?.message || 'Failed to save marks');
    } finally {
      setLoading(false);
    }
  };

  const getClassSubjects = () => {
    if (!selectedClass) return Array.isArray(subjects) ? subjects : [];
    
    const selectedClassObj = Array.isArray(classes) ? classes.find(c => c._id === selectedClass) : null;
    if (!selectedClassObj?.subjects) return Array.isArray(subjects) ? subjects : [];
    
    return (Array.isArray(subjects) ? subjects : []).filter(subject => 
      selectedClassObj.subjects.some(s => s._id === subject._id || s === subject._id)
    );
  };

  const MarksEntryTab = () => (
    <Box>
      {/* Selection Controls (Sticky) */}
      <Paper sx={{ p: 3, mb: 3, position: 'sticky', top: 0, zIndex: 10 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              select
              label="Class"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              required
            >
              <MenuItem value="">Select Class</MenuItem>
              {(Array.isArray(classes) ? classes : []).filter(cls => cls).map((cls) => (
                <MenuItem key={cls._id} value={cls._id}>
                  {cls.className}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              select
              label="Subject"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              required
              disabled={!selectedClass}
            >
              <MenuItem value="">Select Subject</MenuItem>
              {getClassSubjects().map((subject) => (
                <MenuItem key={subject._id} value={subject._id}>
                  {subject.subjectName}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} md={2}>
            <TextField
              fullWidth
              select
              label="Term"
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
            >
              {terms.map((term) => (
                <MenuItem key={term} value={term}>
                  {term}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} md={2}>
            <TextField
              fullWidth
              select
              label="Exam Type"
              value={selectedExamType}
              onChange={(e) => setSelectedExamType(e.target.value)}
            >
              {examTypes.map((type) => (
                <MenuItem key={type.value} value={type.value}>
                  {type.label}
                </MenuItem>
              ))}
            </TextField>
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
        </Grid>
      </Paper>

      {/* Marks Entry Table */}
      {selectedClass && selectedSubject && Array.isArray(marksData) && marksData.length > 0 && (
        <Paper sx={{ mb: 10 }}>
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">
              Enter Marks: {(Array.isArray(classes) ? classes : []).find(c => c._id === selectedClass)?.className} - {getClassSubjects().find(s => s._id === selectedSubject)?.subjectName}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="contained"
                startIcon={<Save />}
                onClick={handleSaveMarks}
                disabled={loading}
              >
                Save Marks
              </Button>
            </Box>
          </Box>
          
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Roll No.</TableCell>
                  <TableCell>Student Name</TableCell>
                  <TableCell>Marks Obtained</TableCell>
                  <TableCell>Max Marks</TableCell>
                  <TableCell>Percentage</TableCell>
                  <TableCell>Grade</TableCell>
                  <TableCell>Remarks</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(marksData || []).filter(mark => mark).map((mark, index) => (
                  <TableRow key={mark?.studentId || index}>
                    <TableCell>{mark?.enrollmentNumber || 'N/A'}</TableCell>
                    <TableCell>{mark?.studentName || 'Unknown Student'}</TableCell>
                    <TableCell>
                      <TextField
                        type="number"
                        value={mark?.marksObtained || ''}
                        onChange={(e) => handleMarksChange(index, 'marksObtained', e.target.value)}
                        size="small"
                        inputProps={{ min: 0, max: mark?.maxMarks || 100 }}
                        sx={{ width: 100 }}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        type="number"
                        value={mark?.maxMarks || ''}
                        onChange={(e) => handleMarksChange(index, 'maxMarks', e.target.value)}
                        size="small"
                        inputProps={{ min: 1 }}
                        sx={{ width: 100 }}
                      />
                    </TableCell>
                    <TableCell>
                      {mark?.marksObtained && mark?.maxMarks ? 
                        `${((parseFloat(mark.marksObtained) / parseFloat(mark.maxMarks)) * 100).toFixed(1)}%` : 
                        '-'
                      }
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={mark?.grade || '-'} 
                        color={mark?.grade && mark.grade !== 'F' ? 'success' : 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        value={mark?.remarks || ''}
                        onChange={(e) => handleMarksChange(index, 'remarks', e.target.value)}
                        size="small"
                        placeholder="Optional remarks"
                        sx={{ width: 150 }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
  </Paper>
      )}

      {selectedClass && selectedSubject && Array.isArray(marksData) && marksData.length === 0 && !loading && (
        <Alert severity="info">
          No students found for the selected class.
        </Alert>
      )}

      {(!selectedClass || !selectedSubject) && (
        <Alert severity="warning">
          Please select both class and subject to enter marks.
        </Alert>
      )}
      {/* Bottom Sticky Action Bar */}
      {selectedClass && selectedSubject && (
        <Paper elevation={6} sx={{ position: 'fixed', bottom: 16, left: { xs: 16, md: 296 }, right: 16, p: 1.5, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
          <Button variant="contained" startIcon={<Save />} onClick={handleSaveMarks} disabled={loading}>
            Save Marks
          </Button>
        </Paper>
      )}
    </Box>
  );

  const ViewMarksTab = ({ academicYear }) => {
    const [viewMarks, setViewMarks] = useState([]);
    const [viewLoading, setViewLoading] = useState(false);
    const [selectedViewClass, setSelectedViewClass] = useState('');
    const [selectedViewSubject, setSelectedViewSubject] = useState('');
    const [selectedViewTerm, setSelectedViewTerm] = useState('1st Term');

    React.useEffect(() => {
      if (!selectedViewClass) {
        setViewMarks([]);
        return;
      }
      let cancelled = false;
      (async () => {
        try {
          setViewLoading(true);
          const params = {
            classId: selectedViewClass,
            academicYear: academicYear,
            term: selectedViewTerm
          };
          if (selectedViewSubject) params.subjectId = selectedViewSubject;
          const response = await marksAPI.getMarks(params);
          if (!cancelled) setViewMarks(response.data.marks || []);
        } catch (error) {
          console.error('Error loading marks:', error);
        } finally {
          if (!cancelled) setViewLoading(false);
        }
      })();
      return () => { cancelled = true; };
  }, [selectedViewClass, selectedViewSubject, selectedViewTerm, academicYear]);

    return (
      <Box>
        {/* Filters */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                select
                label="Class"
                value={selectedViewClass}
                onChange={(e) => setSelectedViewClass(e.target.value)}
              >
                <MenuItem value="">All Classes</MenuItem>
                {(Array.isArray(classes) ? classes : []).filter(cls => cls).map((cls) => (
                  <MenuItem key={cls._id} value={cls._id}>
                    {cls.className}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                select
                label="Subject"
                value={selectedViewSubject}
                onChange={(e) => setSelectedViewSubject(e.target.value)}
              >
                <MenuItem value="">All Subjects</MenuItem>
                {getClassSubjects().map((subject) => (
                  <MenuItem key={subject._id} value={subject._id}>
                    {subject.subjectName}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                select
                label="Term"
                value={selectedViewTerm}
                onChange={(e) => setSelectedViewTerm(e.target.value)}
              >
                {terms.map((term) => (
                  <MenuItem key={term} value={term}>
                    {term}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </Paper>

        {/* Marks Display with DataGrid */}
        {viewLoading ? (
          <Paper sx={{ p: 3 }}>
            <Typography>Loading marks...</Typography>
          </Paper>
        ) : Array.isArray(viewMarks) && viewMarks.length > 0 ? (
          <Paper sx={{ p: 2 }}>
            <div style={{ width: '100%' }}>
              <DataGrid
                autoHeight
                rows={(viewMarks || []).flatMap((mark) =>
                  (mark.subjectMarks || [])
                    .filter((subjectMark) => {
                      if (!selectedViewSubject) return true;
                      const sub = subjectMark.subject;
                      const subId = typeof sub === 'string' ? sub : sub?._id;
                      return subId === selectedViewSubject;
                    })
                    .map((subjectMark, index) => ({
                      id: `${mark._id}-${index}`,
                      student: mark.student?.fullName || 'N/A',
                      enrollment: mark.student?.enrollmentNumber || 'N/A',
                      subject: subjectMark.subject?.subjectName || 'N/A',
                      marks: subjectMark.marksObtained,
                      maxMarks: subjectMark.maxMarks,
                      percentage: subjectMark.percentage,
                      grade: subjectMark.grade,
                      term: mark.term,
                      examType: mark.examType
                    }))
                )}
                columns={[
                  { field: 'student', headerName: 'Student', flex: 1, minWidth: 180 },
                  { field: 'enrollment', headerName: 'Enrollment No.', width: 160 },
                  { field: 'subject', headerName: 'Subject', flex: 1, minWidth: 160 },
                  { field: 'marks', headerName: 'Marks', width: 100, type: 'number' },
                  { field: 'maxMarks', headerName: 'Max', width: 100, type: 'number' },
                  { field: 'percentage', headerName: 'Percent %', width: 120, valueFormatter: ({ value }) => (value != null ? value.toFixed(1) : '-') },
                  { field: 'grade', headerName: 'Grade', width: 100 },
                  { field: 'term', headerName: 'Term', width: 120 },
                  { field: 'examType', headerName: 'Exam Type', width: 130 }
                ]}
                disableRowSelectionOnClick
                initialState={{
                  pagination: { paginationModel: { pageSize: 10 } },
                  sorting: { sortModel: [{ field: 'student', sort: 'asc' }] }
                }}
                pageSizeOptions={[10, 25, 50]}
              />
            </div>
          </Paper>
        ) : (
          <Alert severity="info">
            {selectedViewClass ? 'No marks found for the selected criteria.' : 'Please select a class to view marks.'}
          </Alert>
        )}
      </Box>
    );
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom fontWeight="bold">
        Marks Entry & Management
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Assessment sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Total Classes
                  </Typography>
                  <Typography variant="h4">
                    {Array.isArray(classes) ? classes.length : 0}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <School sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Total Subjects
                  </Typography>
                  <Typography variant="h4">
                    {Array.isArray(subjects) ? subjects.length : 0}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Grade sx={{ fontSize: 40, color: 'info.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Students in Class
                  </Typography>
                  <Typography variant="h4">
                    {Array.isArray(students) ? students.length : 0}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <TrendingUp sx={{ fontSize: 40, color: 'warning.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Academic Year
                  </Typography>
                  <Typography variant="h4">
                    {academicYear}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs 
          value={tabValue} 
          onChange={(e, newValue) => setTabValue(newValue)}
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="Enter Marks" />
          <Tab label="View Marks" />
        </Tabs>
        
        <Box sx={{ p: 3 }}>
          {tabValue === 0 && <MarksEntryTab />}
          {tabValue === 1 && <ViewMarksTab academicYear={academicYear} />}
        </Box>
      </Paper>
    </Box>
  );
};

export default MarksEntry;
