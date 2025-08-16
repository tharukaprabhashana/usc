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
  Card,
  CardContent,
  Avatar,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Search,
  Clear,
  Group,
  Person,
  School,
  Assignment,
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { classesAPI, teachersAPI, subjectsAPI } from '../services/api';

const Classes = () => {
  const { isAdmin } = useAuth();
  const { showSuccess, showError } = useNotification();

  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [classToDelete, setClassToDelete] = useState(null);

  // Filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');

  // Form data
  const [formData, setFormData] = useState({
    className: '',
    grade: '',
    section: '',
    academicYear: new Date().getFullYear(),
    maxStudents: 40,
    classTeacher: '',
    subjects: [],
  });

  // Pagination
  const [paginationModel, setPaginationModel] = useState({
    page: 0,
    pageSize: 10,
  });
  const [totalRows, setTotalRows] = useState(0);

  const grades = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

  // Memoize showError to prevent infinite loops
  const memoizedShowError = useCallback(showError, [showError]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        console.log('Loading classes data...');
        const params = {
          page: paginationModel.page + 1,
          limit: paginationModel.pageSize,
          search: searchTerm,
          grade: gradeFilter,
        };

        console.log('API params:', params);
        const response = await classesAPI.getClasses(params);
        console.log('Classes API response:', response);
        
        if (response.data) {
          console.log('=== CLASSES API RESPONSE DEBUG ===');
          console.log('Full response:', response);
          console.log('Response data:', response.data);
          console.log('Classes array:', response.data.classes);
          if (response.data.classes && response.data.classes.length > 0) {
            console.log('First class:', response.data.classes[0]);
            console.log('First class classTeacher:', response.data.classes[0].classTeacher);
            console.log('First class subjects:', response.data.classes[0].subjects);
            console.log('First class currentStudentCount:', response.data.classes[0].currentStudentCount);
          }
          console.log('===================================');
          
          setClasses(response.data.classes || []);
          setTotalRows(response.data.total || 0);
          console.log('Classes loaded:', response.data.classes?.length || 0);
        } else {
          console.error('No data in response:', response);
          setClasses([]);
          setTotalRows(0);
        }
      } catch (error) {
        console.error('Error fetching classes:', error);
        console.error('Error details:', error.response?.data || error.message);
        memoizedShowError(`Failed to fetch classes: ${error.response?.data?.message || error.message}`);
        setClasses([]);
        setTotalRows(0);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [paginationModel, searchTerm, gradeFilter, memoizedShowError]);

  useEffect(() => {
    const loadTeachersAndSubjects = async () => {
      try {
        console.log('Loading teachers and subjects...');
        const [teachersResponse, subjectsResponse] = await Promise.all([
          teachersAPI.getTeachers({ status: 'active' }),
          subjectsAPI.getSubjects()
        ]);
        
        if (teachersResponse.data) {
          setTeachers(teachersResponse.data.teachers || []);
        }
        if (subjectsResponse.data) {
          setSubjects(subjectsResponse.data.subjects || []);
        }
      } catch (error) {
        console.error('Error fetching teachers/subjects:', error);
        memoizedShowError(`Failed to fetch data: ${error.response?.data?.message || error.message}`);
        setTeachers([]);
        setSubjects([]);
      }
    };

    loadTeachersAndSubjects();
  }, [memoizedShowError]);

  const refreshClasses = async () => {
    try {
      setLoading(true);
      const params = {
        page: paginationModel.page + 1,
        limit: paginationModel.pageSize,
        search: searchTerm,
        grade: gradeFilter,
      };

      const response = await classesAPI.getClasses(params);
      setClasses(response.data.classes || []);
      setTotalRows(response.data.total || 0);
    } catch (error) {
      console.error('Error fetching classes:', error);
      memoizedShowError('Failed to fetch classes');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingClass) {
        await classesAPI.updateClass(editingClass._id, formData);
        showSuccess('Class updated successfully');
      } else {
        await classesAPI.createClass(formData);
        showSuccess('Class created successfully');
      }
      
      handleCloseDialog();
      refreshClasses();
    } catch (error) {
      console.error('Error saving class:', error);
      memoizedShowError(error.response?.data?.message || 'Failed to save class');
    }
  };

  const handleEdit = (classItem) => {
    try {
      console.log("Classes: Editing class item:", classItem);
      
      if (!classItem) {
        console.error("Classes: handleEdit received null/undefined classItem");
        memoizedShowError('Invalid class data');
        return;
      }

      setEditingClass(classItem);
      setFormData({
        className: classItem.className || '',
        grade: classItem.grade || '',
        section: classItem.section || '',
        academicYear: classItem.academicYear || new Date().getFullYear(),
        maxStudents: classItem.maxStudents || 40,
        classTeacher: classItem.classTeacher?._id || '',
        subjects: Array.isArray(classItem.subjects) ? classItem.subjects.map(s => s._id) : [],
        status: classItem.status || 'active',
      });
      setOpenDialog(true);
    } catch (error) {
      console.error("Classes: Error in handleEdit:", error);
      memoizedShowError('Error loading class data for editing');
    }
  };

  const handleDelete = async () => {
    try {
      console.log("Classes: Deleting class:", classToDelete);
      
      if (!classToDelete || !classToDelete._id) {
        console.error("Classes: handleDelete called with invalid classToDelete:", classToDelete);
        memoizedShowError('Invalid class selected for deletion');
        return;
      }

      await classesAPI.deleteClass(classToDelete._id);
      showSuccess('Class deleted successfully');
      setDeleteDialogOpen(false);
      setClassToDelete(null);
      refreshClasses();
    } catch (error) {
      console.error('Classes: Error deleting class:', error);
      memoizedShowError(error.response?.data?.message || 'Failed to delete class');
    }
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingClass(null);
    setFormData({
      className: '',
      grade: '',
      section: '',
      academicYear: new Date().getFullYear(),
      maxStudents: 40,
      classTeacher: '',
      subjects: [],
    });
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setGradeFilter('');
  };

  const columns = [
    { field: 'className', headerName: 'Class Name', flex: 2 },
    {
        field: 'classTeacher',
        headerName: 'Class Teacher',
        flex: 2,
        renderCell: (params) => {
          const teacherName = params.row?.classTeacher?.fullName || 'Not Assigned';
          return <span>{teacherName}</span>;
        },
    },
    {
        field: 'currentStudentCount',
        headerName: 'Students',
        flex: 1,
        renderCell: (params) => {
          const count = params.row?.currentStudentCount || 0;
          return <span>{count}</span>;
        },
    },
    {
        field: 'subjects',
        headerName: 'Subjects',
        flex: 1,
        renderCell: (params) => {
          const count = Array.isArray(params.row?.subjects) ? params.row.subjects.length : 0;
          return <span>{count}</span>;
        },
    },
    {
        field: 'actions',
        headerName: 'Actions',
        flex: 1.5,
        sortable: false,
        renderCell: (params) => {
          try {
            if (!params || !params.row) {
              // Silent return for invalid params
              return <Box>N/A</Box>;
            }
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
                          setClassToDelete(params.row);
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
            console.error("Classes DataGrid: Error in actions renderCell:", error);
            return <Box>Error</Box>;
          }
        },
    },
  ];

  return (
    <Box>
      <PageHeader title="Classes" breadcrumbs={["Home", "Classes"]} />

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  <School />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Total Classes
                  </Typography>
                  <Typography variant="h4">
                    {classes.length}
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
                <Avatar sx={{ bgcolor: 'success.main', mr: 2 }}>
                  <Group />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Active Classes
                  </Typography>
                  <Typography variant="h4">
                    {classes.filter(c => c.status === 'active').length}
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
                <Avatar sx={{ bgcolor: 'info.main', mr: 2 }}>
                  <Person />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Total Students
                  </Typography>
                  <Typography variant="h4">
                    {classes.reduce((sum, c) => sum + (c.currentStudentCount || 0), 0)}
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
                <Avatar sx={{ bgcolor: 'warning.main', mr: 2 }}>
                  <Assignment />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Assigned Teachers
                  </Typography>
                  <Typography variant="h4">
                    {classes.filter(c => c.classTeacher).length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters and Actions */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Search classes..."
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
              label="Grade"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
            >
              <MenuItem value="">All Grades</MenuItem>
              {grades.map((grade) => (
                <MenuItem key={grade} value={grade}>
                  Grade {grade}
                </MenuItem>
              ))}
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
                  Add Class
                </Button>
              )}
              <Button
                variant="outlined"
                startIcon={<Clear />}
                onClick={handleClearFilters}
              >
                Clear Filters
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Classes Table */}
      <Paper sx={{ height: 600 }}>
        {/* Debug: Log the data being passed to DataGrid */}
        {console.log("Classes DataGrid Debug:", {
          classes: Array.isArray(classes) ? classes.length : 'Not array',
          teachers: Array.isArray(teachers) ? teachers.length : 'Not array', 
          subjects: Array.isArray(subjects) ? subjects.length : 'Not array',
          totalRows,
          paginationModel
        })}
        <DataGrid
          rows={Array.isArray(classes) ? classes.filter(classItem => {
            const isValid = classItem && classItem._id;
            if (!isValid) {
              console.warn("Classes DataGrid: Filtering out invalid class item:", classItem);
            }
            return isValid;
          }) : []}
          columns={columns}
          loading={loading}
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          paginationMode="server"
          rowCount={totalRows || 0}
          pageSizeOptions={[5, 10, 25, 50]}
          disableRowSelectionOnClick
          getRowId={(row) => {
            try {
              if (!row || !row._id) {
                console.error("Classes DataGrid: getRowId received invalid row:", row);
                return `invalid-${Math.random()}`;
              }
              return row._id;
            } catch (error) {
              console.error("Classes DataGrid: Error in getRowId:", error);
              return `error-${Math.random()}`;
            }
          }}
          onError={(error) => {
            console.error("Classes DataGrid Error:", error);
          }}
          components={{
            NoRowsOverlay: () => (
              <Box
                display="flex"
                alignItems="center"
                justifyContent="center"
                height="100%"
              >
                <Typography>No classes found</Typography>
              </Box>
            ),
          }}
        />
      </Paper>

      {/* Add/Edit Class Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingClass ? 'Edit Class' : 'Add New Class'}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Class Name"
                  value={formData.className}
                  onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                  required
                  margin="normal"
                  placeholder="e.g., Grade 10A"
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  select
                  label="Grade"
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  required
                  margin="normal"
                >
                  {grades.map((grade) => (
                    <MenuItem key={grade} value={grade}>
                      {grade}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="Section"
                  value={formData.section}
                  onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                  required
                  margin="normal"
                  placeholder="A, B, C, etc."
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Academic Year"
                  type="number"
                  value={formData.academicYear}
                  onChange={(e) => setFormData({ ...formData, academicYear: parseInt(e.target.value) })}
                  required
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Maximum Students"
                  type="number"
                  value={formData.maxStudents}
                  onChange={(e) => setFormData({ ...formData, maxStudents: parseInt(e.target.value) })}
                  required
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  select
                  label="Class Teacher"
                  value={formData.classTeacher}
                  onChange={(e) => setFormData({ ...formData, classTeacher: e.target.value })}
                  margin="normal"
                >
                  <MenuItem value="">No Teacher Assigned</MenuItem>
                  {teachers.map((teacher) => (
                    <MenuItem key={teacher._id} value={teacher._id}>
                      {teacher.fullName} ({teacher.employeeId})
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Room"
                  value={formData.room}
                  onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                  margin="normal"
                  placeholder="e.g., Room 101"
                />
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth margin="normal">
                  <InputLabel>Subjects</InputLabel>
                  <Select
                    multiple
                    value={formData.subjects}
                    onChange={(e) => setFormData({ ...formData, subjects: e.target.value })}
                    input={<OutlinedInput label="Subjects" />}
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
                    {subjects.map((subject) => (
                      <MenuItem key={subject._id} value={subject._id}>
                        {subject.subjectName} ({subject.subjectCode})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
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
                <TextField
                  fullWidth
                  label="Description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  margin="normal"
                  multiline
                  rows={3}
                  placeholder="Optional class description or notes"
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingClass ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete class "{classToDelete?.className}"? 
            This action cannot be undone and may affect enrolled students.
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

export default Classes;
