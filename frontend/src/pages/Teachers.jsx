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
  FormControl,
  InputLabel,
  Select,
  OutlinedInput,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Search,
  Download,
  Clear,
  School,
  Email,
  Phone,
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { teachersAPI, subjectsAPI, classesAPI } from '../services/api';

const Teachers = () => {
  const { isAdmin } = useAuth();
  const { showSuccess, showError } = useNotification();

  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [teacherToDelete, setTeacherToDelete] = useState(null);

  // Filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');

  // Form data
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    employeeId: '',
    dateOfBirth: '',
    gender: '',
    qualification: '',
    experience: 0,
    subjectsTaught: [],
    classesTaught: [],
    classInCharge: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'Sri Lanka'
    },
    status: 'active',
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
        console.log('Loading teachers data...');
        const params = {
          page: paginationModel.page + 1,
          limit: paginationModel.pageSize,
        };

        // Only add non-empty filters to params
        if (searchTerm) params.search = searchTerm;
        if (subjectFilter) params.subject = subjectFilter;
        if (statusFilter) params.status = statusFilter;

        console.log('API params:', params);
        const response = await teachersAPI.getTeachers(params);
        console.log('Teachers API response:', response);
        
        if (response.data) {
          setTeachers(response.data.teachers || []);
          setTotalRows(response.data.total || 0);
          console.log('Teachers loaded:', response.data.teachers?.length || 0);
        } else {
          console.error('No data in response:', response);
          setTeachers([]);
          setTotalRows(0);
        }
      } catch (error) {
        console.error('Error fetching teachers:', error);
        console.error('Error details:', error.response?.data || error.message);
        memoizedShowError(`Failed to fetch teachers: ${error.response?.data?.message || error.message}`);
        setTeachers([]);
        setTotalRows(0);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [paginationModel, searchTerm, subjectFilter, statusFilter, memoizedShowError]);

  useEffect(() => {
    const loadSubjectsAndClasses = async () => {
      try {
        console.log('Loading subjects and classes...');
        const [subjectsResponse, classesResponse] = await Promise.all([
          subjectsAPI.getSubjects(),
          classesAPI.getClasses()
        ]);
        
        if (subjectsResponse.data) {
          setSubjects(subjectsResponse.data.subjects || []);
        }
        if (classesResponse.data) {
          setClasses(classesResponse.data.classes || []);
        }
      } catch (error) {
        console.error('Error fetching subjects/classes:', error);
        memoizedShowError(`Failed to fetch data: ${error.response?.data?.message || error.message}`);
        setSubjects([]);
        setClasses([]);
      }
    };

    loadSubjectsAndClasses();
  }, [memoizedShowError]);

  const refreshTeachers = async () => {
    try {
      console.log('=== REFRESH TEACHERS DEBUG ===');
      console.log('Starting refreshTeachers function...');
      console.log('Current teachers count before refresh:', teachers.length);
      console.log('===============================');
      
      setLoading(true);
      const params = {
        page: paginationModel.page + 1,
        limit: paginationModel.pageSize,
      };

      // Only add non-empty filters to params
      if (searchTerm) params.search = searchTerm;
      if (subjectFilter) params.subject = subjectFilter;
      if (statusFilter) params.status = statusFilter;

      console.log('API params for refresh:', params);
      const response = await teachersAPI.getTeachers(params);
      console.log('Refresh API response received:', response);
      console.log('Response data structure:', response.data);
      console.log('Teachers in response:', response.data?.teachers?.length || 0);
      
      setTeachers(response.data.teachers || []);
      setTotalRows(response.data.total || 0);
      
      console.log('Teachers state updated successfully');
      console.log('==============================');
    } catch (error) {
      console.error('=== REFRESH TEACHERS ERROR ===');
      console.error('Error fetching teachers during refresh:', error);
      console.error('Error response:', error.response);
      console.error('Error response data:', error.response?.data);
      console.error('===============================');
      memoizedShowError('Failed to fetch teachers');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    console.log('=== TEACHER FORM SUBMISSION DEBUG ===');
    console.log('Form data being sent:', formData);
    console.log('Editing teacher:', editingTeacher);
    console.log('====================================');
    
    try {
      if (editingTeacher) {
        console.log('Updating teacher with ID:', editingTeacher._id);
        const response = await teachersAPI.updateTeacher(editingTeacher._id, formData);
        console.log('Update teacher response:', response);
        showSuccess('Teacher updated successfully');
      } else {
        console.log('Creating new teacher');
        const response = await teachersAPI.createTeacher(formData);
        console.log('Create teacher response:', response);
        showSuccess('Teacher created successfully');
      }
      
      handleCloseDialog();
      refreshTeachers();
    } catch (error) {
      console.error('=== ERROR SAVING TEACHER ===');
      console.error('Full error object:', error);
      console.error('Error response:', error.response);
      console.error('Error response data:', error.response?.data);
      console.error('Error message:', error.message);
      console.error('============================');
      memoizedShowError(error.response?.data?.message || 'Failed to save teacher');
    }
  };

  const handleEdit = (teacher) => {
    setEditingTeacher(teacher);
    setFormData({
      fullName: teacher.fullName || '',
      email: teacher.user?.email || '',
      phone: teacher.phone || '',
      employeeId: teacher.employeeId || '',
      dateOfBirth: teacher.dateOfBirth ? teacher.dateOfBirth.split('T')[0] : '',
      gender: teacher.gender || '',
      qualification: teacher.qualification || '',
      experience: teacher.experience || 0,
      subjectsTaught: teacher.subjectsTaught?.map(s => s._id) || [],
      classesTaught: teacher.classesTaught?.map(c => c._id) || [],
      classInCharge: teacher.classInCharge?._id || '',
      address: {
        street: teacher.address?.street || '',
        city: teacher.address?.city || '',
        state: teacher.address?.state || '',
        zipCode: teacher.address?.zipCode || '',
        country: teacher.address?.country || 'Sri Lanka'
      },
      status: teacher.status || 'active',
    });
    setOpenDialog(true);
  };

  const handleDelete = async () => {
    try {
      await teachersAPI.deleteTeacher(teacherToDelete._id);
      showSuccess('Teacher deleted successfully');
      setDeleteDialogOpen(false);
      setTeacherToDelete(null);
      refreshTeachers();
    } catch (error) {
      console.error('Error deleting teacher:', error);
      memoizedShowError(error.response?.data?.message || 'Failed to delete teacher');
    }
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingTeacher(null);
    setFormData({
      fullName: '',
      email: '',
      password: '',
      phone: '',
      employeeId: '',
      dateOfBirth: '',
      gender: '',
      qualification: '',
      experience: 0,
      subjectsTaught: [],
      classesTaught: [],
      classInCharge: '',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
        country: 'Sri Lanka'
      },
      status: 'active',
    });
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setSubjectFilter('');
    setStatusFilter('active');
  };

  const columns = [
    { field: 'fullName', headerName: 'Name', flex: 1.5 },
    { 
      field: 'email', 
      headerName: 'Email', 
      flex: 2,
      renderCell: (params) => {
        const email = params.row?.user?.email || params.row?.email || 'N/A';
        return <span>{email}</span>;
      },
    },
    {
        field: 'subjectsTaught',
        headerName: 'Subject',
        flex: 1,
        renderCell: (params) => {
          const subjects = (params.row?.subjectsTaught || [])
            .map(s => s?.subjectName || s?.name || 'Unknown')
            .join(', ') || 'N/A';
          return <span>{subjects}</span>;
        },
    },
    {
        field: 'classesTaught',
        headerName: 'Class',
        flex: 1,
        renderCell: (params) => {
          const classes = (params.row?.classesTaught || [])
            .map(c => c?.className || c?.name || 'Unknown')
            .join(', ') || 'N/A';
          return <span>{classes}</span>;
        },
    },
    {
        field: 'status',
        headerName: 'Status',
        flex: 1,
        renderCell: (params) => {
          // CRITICAL: Safety check to prevent undefined errors
          if (!params || !params.row) {
            return <Box></Box>; // Return empty box for cleaner grid during initialization
          }
          try {
            return (
              <Chip
                label={params.value || 'active'}
                color={
                  params.value === 'active' ? 'success' : 
                  params.value === 'on-leave' ? 'warning' : 
                  'default'
                }
                size="small"
              />
            );
          } catch (error) {
            console.error("Error in status renderCell:", error, params);
            return <Chip label="Error" color="default" size="small" />;
          }
        },
    },
    {
        field: 'actions',
        headerName: 'Actions',
        flex: 1.5,
        sortable: false,
        renderCell: (params) => {
          // CRITICAL: Safety check to prevent undefined errors
          if (!params || !params.row) {
            return <Box></Box>; // Return empty box for cleaner grid during initialization
          }
          try {
            return (
              <Box>
                {isAdmin() && (
                  <>
                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        onClick={() => handleEdit(params.row)}
                      >
                        <Edit />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setTeacherToDelete(params.row);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <Delete />
                      </IconButton>
                    </Tooltip>
                  </>
                )}
              </Box>
            );
          } catch (error) {
            console.error("Error in actions renderCell:", error, params);
            return <Box>Error</Box>;
          }
        },
    },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom fontWeight="bold">
        Teachers Management
      </Typography>

      {/* Filters and Actions */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Search teachers..."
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
              label="Subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
            >
              <MenuItem value="">All Subjects</MenuItem>
              {subjects.filter(subject => subject).map((subject) => (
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
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="">All Status</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {isAdmin() && (
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => setOpenDialog(true)}
                >
                  Add Teacher
                </Button>
              )}
              <Button
                variant="outlined"
                startIcon={<Clear />}
                onClick={handleClearFilters}
              >
                Clear Filters
              </Button>
              <Button
                variant="outlined"
                startIcon={<Download />}
                onClick={() => showError('Export feature coming soon')}
              >
                Export
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Teachers Table */}
      <Paper sx={{ height: 600 }}>
        <DataGrid
          rows={Array.isArray(teachers) ? teachers.filter(teacher => teacher && teacher._id) : []}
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

      {/* Add/Edit Teacher Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingTeacher ? 'Edit Teacher' : 'Add New Teacher'}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Full Name"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  required
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Employee ID"
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  required
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  margin="normal"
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
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  select
                  label="Gender"
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  margin="normal"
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
                  label="Qualification"
                  value={formData.qualification}
                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Experience (years)"
                  type="number"
                  value={formData.experience}
                  onChange={(e) => setFormData({ ...formData, experience: parseInt(e.target.value) || 0 })}
                  margin="normal"
                />
              </Grid>
              {!editingTeacher && (
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                    margin="normal"
                    helperText="Required for new teachers"
                  />
                </Grid>
              )}
              <Grid item xs={12} md={6}>
                <FormControl fullWidth margin="normal">
                  <InputLabel>Subjects Taught</InputLabel>
                  <Select
                    multiple
                    value={formData.subjectsTaught}
                    onChange={(e) => setFormData({ ...formData, subjectsTaught: e.target.value })}
                    input={<OutlinedInput label="Subjects Taught" />}
                    renderValue={(selected) => (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {selected.map((value) => {
                          const subject = subjects.find(s => s._id === value);
                          return (
                            <Chip key={value} label={subject?.subjectName || value} size="small" />
                          );
                        })}
                      </Box>
                    )}
                  >
                    {subjects.filter(subject => subject).map((subject) => (
                      <MenuItem key={subject._id} value={subject._id}>
                        {subject.subjectName}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth margin="normal">
                  <InputLabel>Classes Taught</InputLabel>
                  <Select
                    multiple
                    value={formData.classesTaught}
                    onChange={(e) => setFormData({ ...formData, classesTaught: e.target.value })}
                    input={<OutlinedInput label="Classes Taught" />}
                    renderValue={(selected) => (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {selected.map((value) => {
                          const cls = classes.find(c => c._id === value);
                          return (
                            <Chip key={value} label={cls?.className || value} size="small" />
                          );
                        })}
                      </Box>
                    )}
                  >
                    {classes.filter(cls => cls).map((cls) => (
                      <MenuItem key={cls._id} value={cls._id}>
                        {cls.className}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  select
                  label="Class In Charge"
                  value={formData.classInCharge}
                  onChange={(e) => setFormData({ ...formData, classInCharge: e.target.value })}
                  margin="normal"
                >
                  <MenuItem value="">None</MenuItem>
                  {classes.filter(cls => cls).map((cls) => (
                    <MenuItem key={cls._id} value={cls._id}>
                      {cls.className}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  select
                  label="Status"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  margin="normal"
                >
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="inactive">Inactive</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>Address</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Street"
                  value={formData.address.street}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    address: { ...formData.address, street: e.target.value }
                  })}
                  margin="normal"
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
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="State"
                  value={formData.address.state}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    address: { ...formData.address, state: e.target.value }
                  })}
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Zip Code"
                  value={formData.address.zipCode}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    address: { ...formData.address, zipCode: e.target.value }
                  })}
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Country"
                  value={formData.address.country}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    address: { ...formData.address, country: e.target.value }
                  })}
                  margin="normal"
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingTeacher ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete teacher "{teacherToDelete?.fullName}"? 
            This action cannot be undone.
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

export default Teachers;
