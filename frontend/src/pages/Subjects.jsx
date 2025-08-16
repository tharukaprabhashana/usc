import React, { useState, useEffect } from 'react';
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
  Book,
  Assignment,
  School,
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { subjectsAPI } from '../services/api';
import PageHeader from '../components/PageHeader';

const Subjects = () => {
  const { isAdmin } = useAuth();
  const { showSuccess, showError } = useNotification();

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [subjectToDelete, setSubjectToDelete] = useState(null);

  // Filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');

  // Form data
  const [formData, setFormData] = useState({
    subjectName: '',
    subjectCode: '',
    description: '',
    grade: '',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
  });

  // Pagination
  const [paginationModel, setPaginationModel] = useState({
    page: 0,
    pageSize: 10,
  });
  const [totalRows, setTotalRows] = useState(0);

  const grades = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        console.log('Loading subjects data...');
        const params = {
          page: paginationModel.page + 1,
          limit: paginationModel.pageSize,
          search: searchTerm,
          grade: gradeFilter,
        };

        console.log('API params:', params);
        const response = await subjectsAPI.getSubjects(params);
        console.log('Subjects API response:', response);
        
        if (response.data) {
          setSubjects(response.data.subjects || []);
          setTotalRows(response.data.total || 0);
          console.log('Subjects loaded:', response.data.subjects?.length || 0);
        } else {
          console.error('No data in response:', response);
          setSubjects([]);
          setTotalRows(0);
        }
      } catch (error) {
        console.error('Error fetching subjects:', error);
        console.error('Error details:', error.response?.data || error.message);
        showError(`Failed to fetch subjects: ${error.response?.data?.message || error.message}`);
        setSubjects([]);
        setTotalRows(0);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [paginationModel, searchTerm, gradeFilter, showError]);

  const refreshSubjects = async () => {
    try {
      setLoading(true);
      const params = {
        page: paginationModel.page + 1,
        limit: paginationModel.pageSize,
        search: searchTerm,
        grade: gradeFilter,
      };

      const response = await subjectsAPI.getSubjects(params);
      setSubjects(response.data.subjects || []);
      setTotalRows(response.data.total || 0);
    } catch (error) {
      console.error('Error fetching subjects:', error);
      showError('Failed to fetch subjects');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingSubject) {
        await subjectsAPI.updateSubject(editingSubject._id, formData);
        showSuccess('Subject updated successfully');
      } else {
        await subjectsAPI.createSubject(formData);
        showSuccess('Subject created successfully');
      }
      
      handleCloseDialog();
      refreshSubjects();
    } catch (error) {
      console.error('Error saving subject:', error);
      showError(error.response?.data?.message || 'Failed to save subject');
    }
  };

  const handleEdit = (subject) => {
    try {
      console.log("Subjects: Editing subject item:", subject);
      
      if (!subject) {
        console.error("Subjects: handleEdit received null/undefined subject");
        showError('Invalid subject data');
        return;
      }

      setEditingSubject(subject);
      setFormData({
        subjectName: subject.subjectName || '',
        subjectCode: subject.subjectCode || '',
        description: subject.description || '',
        grade: subject.grade || '',
        maxMarks: subject.maxMarks || 100,
        passMarks: subject.passMarks || 35,
        category: subject.category || 'core',
      });
      setOpenDialog(true);
    } catch (error) {
      console.error("Subjects: Error in handleEdit:", error);
      showError('Error loading subject data for editing');
    }
  };

  const handleDelete = async () => {
    try {
      console.log("Subjects: Deleting subject:", subjectToDelete);
      
      if (!subjectToDelete || !subjectToDelete._id) {
        console.error("Subjects: handleDelete called with invalid subjectToDelete:", subjectToDelete);
        showError('Invalid subject selected for deletion');
        return;
      }

      await subjectsAPI.deleteSubject(subjectToDelete._id);
      showSuccess('Subject deleted successfully');
      setDeleteDialogOpen(false);
      setSubjectToDelete(null);
      refreshSubjects();
    } catch (error) {
      console.error('Subjects: Error deleting subject:', error);
      showError(error.response?.data?.message || 'Failed to delete subject');
    }
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingSubject(null);
    setFormData({
      subjectName: '',
      subjectCode: '',
      description: '',
      grade: '',
      maxMarks: 100,
      passMarks: 35,
      category: 'core',
    });
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setGradeFilter('');
  };

  const columns = [
    {
      field: 'subjectCode',
      headerName: 'Subject Code',
      width: 120,
    },
    {
      field: 'subjectName',
      headerName: 'Subject Name',
      width: 200,
    },
    {
      field: 'grade',
      headerName: 'Grade',
      width: 100,
    },
    {
      field: 'maxMarks',
      headerName: 'Max Marks',
      width: 120,
    },
    {
      field: 'category',
      headerName: 'Type',
      width: 120,
      renderCell: (params) => {
        try {
          if (!params || !params.row) {
            return <Chip label="N/A" size="small" />;
          }
          const category = params.row.category || 'core';
          return (
            <Chip
              label={category === 'core' ? 'Core' : 'Elective'}
              color={category === 'core' ? 'primary' : 'default'}
              size="small"
            />
          );
        } catch (error) {
          console.error("Subjects DataGrid: Error in category renderCell:", error);
          return <Chip label="Error" size="small" />;
        }
      },
    },
    {
      field: 'description',
      headerName: 'Description',
      width: 200,
      valueGetter: (params) => {
        try {
          if (!params || !params.row) {
            return 'N/A';
          }
          return params.row.description || 'No description';
        } catch (error) {
          console.error("Subjects DataGrid: Error in description valueGetter:", error);
          return 'Error';
        }
      },
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 150,
      sortable: false,
      renderCell: (params) => {
        try {
          if (!params || !params.row) {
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
                        setSubjectToDelete(params.row);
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
          console.error("Subjects DataGrid: Error in actions renderCell:", error);
          return <Box>Error</Box>;
        }
      },
    },
  ];

  return (
    <Box>
      <PageHeader title="Subjects" breadcrumbs={["Home", "Subjects"]} />

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  <Book />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Total Subjects
                  </Typography>
                  <Typography variant="h4">
                    {subjects.length}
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
                  <School />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Core Subjects
                  </Typography>
                  <Typography variant="h4">
                    {subjects.filter(s => s.category === 'core').length}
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
                  <Assignment />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Elective Subjects
                  </Typography>
                  <Typography variant="h4">
                    {subjects.filter(s => s.category === 'elective').length}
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
                  <Book />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Total Max Marks
                  </Typography>
                  <Typography variant="h4">
                    {subjects.reduce((sum, s) => sum + (s.maxMarks || 0), 0)}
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
              placeholder="Search subjects..."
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
                  Add Subject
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

      {/* Subjects Table */}
      <Paper sx={{ height: 600 }}>
        {console.log("Subjects DataGrid Debug:", {
          subjects: Array.isArray(subjects) ? subjects.length : 'Not array',
          totalRows,
          paginationModel
        })}
        <DataGrid
          rows={Array.isArray(subjects) ? subjects.filter(subject => {
            const isValid = subject && subject._id;
            if (!isValid) {
              console.warn("Subjects DataGrid: Filtering out invalid subject item:", subject);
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
                console.error("Subjects DataGrid: getRowId received invalid row:", row);
                return `invalid-${Math.random()}`;
              }
              return row._id;
            } catch (error) {
              console.error("Subjects DataGrid: Error in getRowId:", error);
              return `error-${Math.random()}`;
            }
          }}
          onError={(error) => {
            console.error("Subjects DataGrid Error:", error);
          }}
          components={{
            NoRowsOverlay: () => (
              <Box
                display="flex"
                alignItems="center"
                justifyContent="center"
                height="100%"
              >
                <Typography>No subjects found</Typography>
              </Box>
            ),
          }}
        />
      </Paper>

      {/* Add/Edit Subject Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingSubject ? 'Edit Subject' : 'Add New Subject'}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Subject Name"
                  value={formData.subjectName}
                  onChange={(e) => setFormData({ ...formData, subjectName: e.target.value })}
                  required
                  margin="normal"
                  placeholder="e.g., Mathematics"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Subject Code"
                  value={formData.subjectCode}
                  onChange={(e) => setFormData({ ...formData, subjectCode: e.target.value })}
                  required
                  margin="normal"
                  placeholder="e.g., MATH101"
                />
              </Grid>
              <Grid item xs={12} md={4}>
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
                      Grade {grade}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Max Marks"
                  type="number"
                  value={formData.maxMarks}
                  onChange={(e) => setFormData({ ...formData, maxMarks: parseInt(e.target.value) })}
                  required
                  margin="normal"
                  inputProps={{ min: 1, max: 1000 }}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Pass Marks"
                  type="number"
                  value={formData.passMarks}
                  onChange={(e) => setFormData({ ...formData, passMarks: parseInt(e.target.value) })}
                  required
                  margin="normal"
                  inputProps={{ min: 0, max: 1000 }}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  select
                  label="Category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  margin="normal"
                >
                  <MenuItem value="core">Core</MenuItem>
                  <MenuItem value="elective">Elective</MenuItem>
                  <MenuItem value="optional">Optional</MenuItem>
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
                  placeholder="Brief description of the subject"
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingSubject ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete subject "{subjectToDelete?.subjectName}"? 
            This action cannot be undone and may affect classes and students.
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

export default Subjects;
