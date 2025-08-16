import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Grid,
  Chip,
  IconButton,
  Tooltip,
  InputAdornment,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Search,
  Download,
  Upload,
  FilterList,
  Clear,
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { studentsAPI, classesAPI } from '../services/api';
import PageHeader from '../components/PageHeader';

const Students = () => {
  const { isAdmin } = useAuth();
  const { showSuccess, showError } = useNotification();

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState(null);

  // Filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('');

  // Form data with correct field names matching backend model
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    enrollmentNumber: '',
    dateOfBirth: '',
    gender: '',
    currentClass: '',
    yearOfEnrollment: new Date().getFullYear(), // Default to current year
    guardian: {
      name: '',
      phone: '',
      email: '',
      relationship: 'parent'
    },
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'Sri Lanka'
    },
  });

  // Pagination
  const [paginationModel, setPaginationModel] = useState({
    page: 0,
    pageSize: 10,
  });
  const [totalRows, setTotalRows] = useState(0);

  // Memoize showError to prevent infinite loops
  const memoizedShowError = useCallback(showError, [showError]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        console.log('Loading students data...');
        const params = {
          page: paginationModel.page + 1,
          limit: paginationModel.pageSize,
        };

        // Only add non-empty filters to params
        if (searchTerm) params.search = searchTerm;
        if (classFilter) params.class = classFilter;

        console.log('API params:', params);
        const response = await studentsAPI.getStudents(params);
        console.log('Students API response:', response);
        
        if (response.data) {
          console.log('=== STUDENTS API RESPONSE DEBUG ===');
          console.log('Full response:', response);
          console.log('Response data:', response.data);
          console.log('Students array:', response.data.students);
          if (response.data.students && response.data.students.length > 0) {
            console.log('First student:', response.data.students[0]);
            console.log('First student currentClass:', response.data.students[0].currentClass);
            console.log('First student dateOfBirth:', response.data.students[0].dateOfBirth);
          }
          console.log('===================================');
          
          setStudents(response.data.students || []);
          setTotalRows(response.data.total || 0);
          console.log('Students loaded:', response.data.students?.length || 0);
        } else {
          console.error('No data in response:', response);
          setStudents([]);
          setTotalRows(0);
        }
      } catch (error) {
        console.error('Error fetching students:', error);
        console.error('Error details:', error.response?.data || error.message);
        memoizedShowError(`Failed to fetch students: ${error.response?.data?.message || error.message}`);
        setStudents([]);
        setTotalRows(0);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [paginationModel, searchTerm, classFilter, memoizedShowError]);

  useEffect(() => {
    const loadClasses = async () => {
      try {
        console.log('Loading classes data...');
        const response = await classesAPI.getClasses();
        console.log('Classes API response:', response);
        
        if (response.data) {
          setClasses(response.data.classes || []);
          console.log('Classes loaded:', response.data.classes?.length || 0);
        } else {
          console.error('No data in classes response:', response);
          setClasses([]);
        }
      } catch (error) {
        console.error('Error fetching classes:', error);
        console.error('Classes error details:', error.response?.data || error.message);
        memoizedShowError(`Failed to fetch classes: ${error.response?.data?.message || error.message}`);
        setClasses([]);
      }
    };

    loadClasses();
  }, [memoizedShowError]);

  const refreshStudents = async () => {
    try {
      console.log('=== REFRESH STUDENTS DEBUG ===');
      console.log('Starting refreshStudents function...');
      console.log('Current students count before refresh:', students.length);
      console.log('Current pagination model:', paginationModel);
      console.log('Current filters - search:', searchTerm, 'class:', classFilter);
      
      setLoading(true);
      const params = {
        page: paginationModel.page + 1,
        limit: paginationModel.pageSize,
      };

      // Only add non-empty filters to params
      if (searchTerm) params.search = searchTerm;
      if (classFilter) params.class = classFilter;

      console.log('API params for refresh:', params);
      console.log('Making API call to get students...');
      const response = await studentsAPI.getStudents(params);
      console.log('Refresh API response received:', response);
      console.log('Response data structure:', response.data);
      console.log('Students in response:', response.data?.students?.length || 0);
      console.log('Total rows in response:', response.data?.total || 0);
      
      if (response.data && response.data.students) {
        console.log('=== REFRESH STUDENTS API RESPONSE ===');
        console.log('Refresh response data:', response.data);
        console.log('Students from refresh:', response.data.students);
        if (response.data.students.length > 0) {
          console.log('First student from refresh:', response.data.students[0]);
          console.log('First student currentClass from refresh:', response.data.students[0].currentClass);
        }
        console.log('====================================');
        
        console.log('Setting new students data...');
        console.log('New students array:', response.data.students);
        setStudents(response.data.students || []);
        setTotalRows(response.data.total || 0);
        console.log('Students state updated successfully');
      } else {
        console.error('Invalid response structure:', response);
        setStudents([]);
        setTotalRows(0);
      }
      console.log('==============================');
    } catch (error) {
      console.error('=== REFRESH STUDENTS ERROR ===');
      console.error('Error fetching students during refresh:', error);
      console.error('Error response:', error.response);
      console.error('Error response data:', error.response?.data);
      console.error('Error message:', error.message);
      console.error('===============================');
      memoizedShowError('Failed to fetch students');
    } finally {
      console.log('Setting loading to false...');
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate required fields before API call
    console.log('=== FORM VALIDATION DEBUG ===');
    const requiredFields = {
      fullName: formData.fullName,
      enrollmentNumber: formData.enrollmentNumber,
      dateOfBirth: formData.dateOfBirth,
      gender: formData.gender,
      currentClass: formData.currentClass,
      yearOfEnrollment: formData.yearOfEnrollment,
      'guardian.name': formData.guardian.name
    };
    
    console.log('Required fields check:', requiredFields);
    
    const missingFields = Object.entries(requiredFields)
      .filter(([, value]) => !value || (typeof value === 'string' && value.trim() === ''))
      .map(([key]) => key);
    
    if (missingFields.length > 0) {
      console.error('Missing required fields:', missingFields);
      showError(`Please fill in required fields: ${missingFields.join(', ')}`);
      return;
    }
    
    // Validate email format if provided
    if (formData.email && formData.email.trim() !== '') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        console.error('Invalid email format:', formData.email);
        showError('Please enter a valid email address');
        return;
      }
    }
    
    // Validate guardian email format if provided
    if (formData.guardian.email && formData.guardian.email.trim() !== '') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.guardian.email)) {
        console.error('Invalid guardian email format:', formData.guardian.email);
        showError('Please enter a valid guardian email address');
        return;
      }
    }
    
    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(formData.dateOfBirth)) {
      console.error('Invalid date format:', formData.dateOfBirth);
      showError('Please enter a valid date of birth');
      return;
    }
    
    console.log('All validations passed');
    
    // Additional debugging for common backend validation issues
    console.log('=== POTENTIAL BACKEND VALIDATION ISSUES ===');
    console.log('Check these common issues if backend validation fails:');
    console.log('1. Enrollment Number uniqueness - does this enrollment number already exist?');
    console.log('2. Email uniqueness - does this email already exist in the system?');
    console.log('3. Class ID validity - is the selected class ID valid in the backend?');
    console.log('4. Date format - backend might expect different date format than YYYY-MM-DD');
    console.log('5. Required fields - backend might have additional required fields not checked by frontend');
    console.log('==============================================');
    console.log('==============================');

    try {
      console.log('=== STUDENT FORM SUBMISSION DEBUG ===');
      console.log('Form data being sent:', formData);
      console.log('Editing student:', editingStudent);
      
      // Log common validation points that might cause backend errors
      console.log('=== BACKEND VALIDATION CHECKPOINTS ===');
      console.log('Full Name:', formData.fullName, '(Required)');
      console.log('Email:', formData.email, '(Must be unique if provided)');
      console.log('Enrollment Number:', formData.enrollmentNumber, '(Required, must be unique)');
      console.log('Date of Birth:', formData.dateOfBirth, '(Required, format: YYYY-MM-DD)');
      console.log('Gender:', formData.gender, '(Required)');
      console.log('Current Class:', formData.currentClass, '(Required, must be valid class ID)');
      console.log('Year of Enrollment:', formData.yearOfEnrollment, '(Required)');
      console.log('Guardian Name:', formData.guardian.name, '(Required)');
      console.log('Guardian Email:', formData.guardian.email, '(Must be valid email if provided)');
      console.log('==========================================');
      console.log('=====================================');

      if (editingStudent) {
        const response = await studentsAPI.updateStudent(editingStudent._id, formData);
        console.log('Update student response:', response);
        showSuccess('Student updated successfully');
      } else {
        const response = await studentsAPI.createStudent(formData);
        console.log('Create student response:', response);
        showSuccess('Student created successfully');
      }
      
      handleCloseDialog();
      refreshStudents();
    } catch (error) {
      console.error('=== ERROR SAVING STUDENT ===');
      console.error('Full error object:', error);
      console.error('Error response:', error.response);
      console.error('Error response data:', error.response?.data);
      console.error('Error response status:', error.response?.status);
      console.error('Error response headers:', error.response?.headers);
      console.error('Error message:', error.message);
      
      // Enhanced logging for validation errors
      if (error.response?.data?.errors) {
        console.error('=== VALIDATION ERRORS BREAKDOWN ===');
        console.error('Validation errors array:', error.response.data.errors);
        error.response.data.errors.forEach((err, index) => {
          console.error(`Validation error ${index + 1}:`, err);
          if (err.field) console.error(`  - Field: ${err.field}`);
          if (err.message) console.error(`  - Message: ${err.message}`);
          if (err.value) console.error(`  - Rejected value: ${err.value}`);
        });
        console.error('=====================================');
      }
      console.error('============================');

      // Extract the most specific error message from backend
      let errorMessage = 'Failed to save student';
      
      if (error.response?.data) {
        // Handle validation errors with detailed field information
        if (error.response.data.errors && Array.isArray(error.response.data.errors)) {
          const validationErrors = error.response.data.errors.map(err => {
            if (err.field && err.message) {
              return `${err.field}: ${err.message}`;
            } else if (err.message) {
              return err.message;
            } else if (typeof err === 'string') {
              return err;
            } else {
              return JSON.stringify(err);
            }
          });
          errorMessage = `Validation failed: ${validationErrors.join(', ')}`;
        }
        // Try other common error message formats
        else if (error.response.data.message) {
          errorMessage = error.response.data.message;
        } else if (error.response.data.error) {
          errorMessage = error.response.data.error;
        } else if (typeof error.response.data === 'string') {
          errorMessage = error.response.data;
        } else {
          // Fallback: stringify the entire error data
          errorMessage = `Server error: ${JSON.stringify(error.response.data)}`;
        }
      } else if (error.message) {
        errorMessage = error.message;
      }

      console.error('Final error message to display:', errorMessage);
      showError(errorMessage);
    }
  };

  const handleEdit = (student) => {
    setEditingStudent(student);
    setFormData({
      fullName: student.fullName || '',
      email: student.email || '',
      enrollmentNumber: student.enrollmentNumber || '',
      dateOfBirth: student.dateOfBirth ? student.dateOfBirth.split('T')[0] : '',
      gender: student.gender || '',
      currentClass: student.currentClass?._id || '',
      yearOfEnrollment: student.yearOfEnrollment || new Date().getFullYear(),
      guardian: {
        name: student.guardian?.name || '',
        phone: student.guardian?.phone || '',
        email: student.guardian?.email || '',
        relationship: student.guardian?.relationship || 'parent'
      },
      address: {
        street: student.address?.street || '',
        city: student.address?.city || '',
        state: student.address?.state || '',
        zipCode: student.address?.zipCode || '',
        country: student.address?.country || 'Sri Lanka'
      },
    });
    setOpenDialog(true);
  };

  const handleDelete = async () => {
    try {
      console.log('=== DELETE STUDENT DEBUG ===');
      console.log('Student to delete object:', studentToDelete);
      console.log('Student ID being used:', studentToDelete?._id);
      console.log('Student name:', studentToDelete?.fullName);
      console.log('Student object keys:', Object.keys(studentToDelete || {}));
      
      // Validate student ID before attempting deletion
      if (!studentToDelete?._id) {
        console.error('Delete failed: No student ID provided');
        console.error('studentToDelete state:', studentToDelete);
        showError('Failed to delete student: Invalid student data');
        return;
      }
      
      console.log('Making API call to delete student with ID:', studentToDelete._id);
      await studentsAPI.deleteStudent(studentToDelete._id);
      console.log('Delete API call successful');
      
      // Optimistic update: immediately remove student from UI
      console.log('Applying optimistic update - removing student from local state...');
      console.log('Students before optimistic update:', students.length);
      setStudents(prevStudents => {
        const filteredStudents = prevStudents.filter(student => student._id !== studentToDelete._id);
        console.log('Students after optimistic update:', filteredStudents.length);
        console.log('Removed student with ID:', studentToDelete._id);
        return filteredStudents;
      });
      
      // Update total count optimistically
      setTotalRows(prevTotal => {
        const newTotal = Math.max(0, prevTotal - 1);
        console.log('Total rows updated from', prevTotal, 'to', newTotal);
        return newTotal;
      });
      
      showSuccess('Student deleted successfully');
      setDeleteDialogOpen(false);
      setStudentToDelete(null);
      
      // Still refresh to ensure backend consistency
      console.log('Calling refreshStudents for backend consistency...');
      refreshStudents();
    } catch (error) {
      console.error('=== DELETE STUDENT ERROR ===');
      console.error('Full error object:', error);
      console.error('Error message:', error.message);
      console.error('Error response:', error.response);
      console.error('Error response data:', error.response?.data);
      console.error('Error response status:', error.response?.status);
      console.error('Student ID that failed to delete:', studentToDelete?._id);
      console.error('API endpoint called:', `DELETE /api/students/${studentToDelete?._id}`);
      console.error('============================');
      
      // More specific error messaging
      let errorMessage = 'Failed to delete student';
      if (error.response?.status === 404) {
        errorMessage = `Student not found (ID: ${studentToDelete?._id}). The student may have been already deleted or the ID is invalid.`;
      } else if (error.response?.status === 403) {
        errorMessage = 'You do not have permission to delete this student.';
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error occurred while deleting student. Please try again.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      showError(errorMessage);
    }
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingStudent(null);
    setFormData({
      fullName: '',
      email: '',
      enrollmentNumber: '',
      dateOfBirth: '',
      gender: '',
      currentClass: '',
      yearOfEnrollment: new Date().getFullYear(), // Default to current year
      guardian: {
        name: '',
        phone: '',
        email: '',
        relationship: 'parent'
      },
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
        country: 'Sri Lanka'
      },
    });
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setClassFilter('');
  };

  // Helper function to map currentClass ID to class name
  // const getClassById = (classId) => {
  //   if (!classId) return 'N/A';
  //   if (!Array.isArray(classes)) {
  //     console.warn("getClassById called but classes is not an array:", classes);
  //     return 'N/A';
  //   }
  //   const foundClass = classes.find(cls => cls && cls._id === classId);
  //   return foundClass?.className || foundClass?.name || 'N/A';
  // };

const columns = [
  // CORRECTED: 'enrollmentNumber' matches the data from your form and backend
  { 
    field: 'enrollmentNumber', 
    headerName: 'Roll No', 
    flex: 0.7 
  },
  // CORRECTED: 'fullName' matches the data from your form and backend
  { 
    field: 'fullName', 
    headerName: 'Name', 
    flex: 1.5 
  },
  {
    field: 'currentClass',
    headerName: 'Class',
    flex: 1,
    renderCell: (params) => {
      const className = params.row?.currentClass?.className;
      return <span>{className || 'N/A'}</span>;
    },
  },
  { 
    field: 'gender', 
    headerName: 'Gender', 
    flex: 0.5 
  },
  {
    field: 'dateOfBirth',
    headerName: 'Date of Birth',
    flex: 1,
    renderCell: (params) => {
      const dateString = params.row?.dateOfBirth;
      if (!dateString) return <span>N/A</span>;
      const date = new Date(dateString);
      const result = isNaN(date.getTime()) ? 'Invalid Date' : date.toLocaleDateString();
      return <span>{result}</span>;
    },
  },
  {
    field: 'actions',
    headerName: 'Actions',
    flex: 1,
    renderCell: (params) => {
      // More robust check - don't log errors for initialization calls
      if (!params || !params.row) {
        return <Box></Box>; // Return empty box for cleaner grid during initialization
      }
      return (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Edit">
            <IconButton onClick={() => handleEdit(params.row)} size="small">
              <Edit />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton 
              onClick={() => {
                console.log('=== DELETE BUTTON CLICKED ===');
                console.log('Student row data:', params.row);
                console.log('Student ID:', params.row?._id);
                console.log('Student name:', params.row?.fullName);
                console.log('Setting studentToDelete...');
                setStudentToDelete(params.row);
                setDeleteDialogOpen(true);
                console.log('Delete dialog opened');
                console.log('=============================');
              }} 
              size="small"
              color="error"
            >
              <Delete />
            </IconButton>
          </Tooltip>
        </Box>
      );
    },
  },
];

  return (
    <Box>
      <PageHeader title="Students" breadcrumbs={["Home", "Students"]} />

      {/* Filters and Actions */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} md={2}>
            <TextField
              fullWidth
              select
              label="Class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <MenuItem value="">All Classes</MenuItem>
              {Array.isArray(classes) && classes.filter(cls => cls).map((cls) => (
                <MenuItem key={cls._id} value={cls._id}>
                  {cls.className}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                startIcon={<Clear />}
                onClick={handleClearFilters}
                disabled={!searchTerm && !classFilter}
              >
                Clear
              </Button>
              {isAdmin() && (
                <>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => setOpenDialog(true)}
                  >
                    Add Student
                  </Button>
                  <Button
                    startIcon={<Upload />}
                    onClick={() => {/* TODO: Implement bulk import */}}
                  >
                    Import
                  </Button>
                  <Button
                    startIcon={<Download />}
                    onClick={() => {/* TODO: Implement export */}}
                  >
                    Export
                  </Button>
                </>
              )}
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Students Table */}
      <Paper sx={{ height: 600 }}>
        {/* Enhanced Debug: Log the data structure and validation */}
        {console.log("=== STUDENTS DATAGRID DEBUG ===")}
        {console.log("Students array:", students)}
        {console.log("Students length:", Array.isArray(students) ? students.length : 'Not an array')}
        {console.log("Filtered students:", Array.isArray(students) ? students.filter(student => student && student._id) : [])}
        {console.log("Classes array:", classes)}
        {console.log("Classes length:", Array.isArray(classes) ? classes.length : 'Not an array')}
        {console.log("Loading state:", loading)}
        {console.log("=============================")}
        <DataGrid
          rows={Array.isArray(students) ? students.filter(student => student && student._id) : []}
          columns={columns}
          loading={loading}
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          paginationMode="server"
          rowCount={totalRows || 0}
          pageSizeOptions={[5, 10, 25, 50]}
          disableRowSelectionOnClick
          getRowId={(row) => {
            if (!row || !row._id) {
              console.error("getRowId received invalid row:", row);
              return `invalid-${Math.random()}`;
            }
            return row._id;
          }}
          // Additional props to improve stability
          density="comfortable"
          disableColumnMenu={false}
          disableColumnFilter={false}
          // Add error handling for row rendering
          onError={(error) => {
            console.error("DataGrid error:", error);
          }}
        />
      </Paper>

      {/* Add/Edit Student Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>
            {editingStudent ? 'Edit Student' : 'Add New Student'}
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Full Name *"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  required
                  helperText="Student's full name is required"
                  error={!formData.fullName}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Enrollment Number *"
                  value={formData.enrollmentNumber}
                  onChange={(e) => setFormData({ ...formData, enrollmentNumber: e.target.value })}
                  required
                  helperText="Unique enrollment/roll number is required"
                  error={!formData.enrollmentNumber}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Date of Birth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                  required
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  select
                  label="Gender"
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  required
                >
                  <MenuItem value="">Select Gender</MenuItem>
                  <MenuItem value="male">Male</MenuItem>
                  <MenuItem value="female">Female</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  select
                  label="Class"
                  value={formData.currentClass}
                  onChange={(e) => setFormData({ ...formData, currentClass: e.target.value })}
                  required
                >
                  <MenuItem value="">Select Class</MenuItem>
                  {classes.filter(cls => cls).map((cls) => (
                    <MenuItem key={cls._id} value={cls._id}>
                      {cls.className || cls.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Year of Enrollment *"
                  type="number"
                  value={formData.yearOfEnrollment}
                  onChange={(e) => setFormData({ ...formData, yearOfEnrollment: parseInt(e.target.value) || new Date().getFullYear() })}
                  required
                  helperText="Year when student enrolled in the school"
                  error={!formData.yearOfEnrollment}
                  inputProps={{
                    min: 1900,
                    max: new Date().getFullYear() + 1
                  }}
                />
              </Grid>
              
              {/* Guardian Information */}
              <Grid item xs={12}>
                <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>Guardian Information</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Guardian Name *"
                  value={formData.guardian.name}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    guardian: { ...formData.guardian, name: e.target.value }
                  })}
                  required
                  helperText="Guardian/parent name is required"
                  error={!formData.guardian.name}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Guardian Phone"
                  value={formData.guardian.phone}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    guardian: { ...formData.guardian, phone: e.target.value }
                  })}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Guardian Email"
                  type="email"
                  value={formData.guardian.email}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    guardian: { ...formData.guardian, email: e.target.value }
                  })}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  select
                  label="Relationship"
                  value={formData.guardian.relationship}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    guardian: { ...formData.guardian, relationship: e.target.value }
                  })}
                >
                  <MenuItem value="parent">Parent</MenuItem>
                  <MenuItem value="father">Father</MenuItem>
                  <MenuItem value="mother">Mother</MenuItem>
                  <MenuItem value="guardian">Guardian</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </TextField>
              </Grid>
              
              {/* Address Information */}
              <Grid item xs={12}>
                <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>Address Information</Typography>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Street Address"
                  value={formData.address.street}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    address: { ...formData.address, street: e.target.value }
                  })}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="City"
                  value={formData.address.city}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    address: { ...formData.address, city: e.target.value }
                  })}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="State/Province"
                  value={formData.address.state}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    address: { ...formData.address, state: e.target.value }
                  })}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="ZIP/Postal Code"
                  value={formData.address.zipCode}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    address: { ...formData.address, zipCode: e.target.value }
                  })}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Country"
                  value={formData.address.country}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    address: { ...formData.address, country: e.target.value }
                  })}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingStudent ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Student</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete {studentToDelete?.fullName}? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Students;
