// usc/frontend/src/services/api.js

import axios from 'axios';

// Create an Axios instance
// Prefer environment variable or relative '/api' to leverage Vite proxy in development (avoids CORS)
const api = axios.create({
  baseURL: (import.meta?.env?.VITE_API_URL) || '/api'
});

// Use an interceptor to add the auth token to every request
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expired or invalid, redirect to login
            localStorage.removeItem('token');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Auth API calls
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  registerAdmin: (payload) => api.post('/auth/register-admin', payload),
  refreshToken: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  changePassword: (data) => api.put('/auth/change-password', data),
};

// Users API calls
export const usersAPI = {
  getUsers: (params) => api.get('/users', { params }),
  getUser: (id) => api.get(`/users/${id}`),
  createUser: (userData) => api.post('/users', userData),
  updateUser: (id, userData) => api.put(`/users/${id}`, userData),
  deleteUser: (id) => api.delete(`/users/${id}`),
};

// Students API calls
export const studentsAPI = {
  getAll: (params) => api.get('/students', { params }),
  getStudents: (params) => api.get('/students', { params }),
  getStudent: (id) => api.get(`/students/${id}`),
  createStudent: (studentData) => api.post('/students', studentData),
  updateStudent: (id, studentData) => api.put(`/students/${id}`, studentData),
  deleteStudent: (id) => api.delete(`/students/${id}`),
};

// Teachers API calls
export const teachersAPI = {
  getAll: (params) => api.get('/teachers', { params }),
  getTeachers: (params) => api.get('/teachers', { params }),
  getTeacher: (id) => api.get(`/teachers/${id}`),
  createTeacher: (teacherData) => api.post('/teachers', teacherData),
  updateTeacher: (id, teacherData) => api.put(`/teachers/${id}`, teacherData),
  deleteTeacher: (id) => api.delete(`/teachers/${id}`),
};

// Classes API calls
export const classesAPI = {
  getAll: (params) => api.get('/classes', { params }),
  getClasses: (params) => api.get('/classes', { params }),
  getClass: (id) => api.get(`/classes/${id}`),
  createClass: (classData) => api.post('/classes', classData),
  updateClass: (id, classData) => api.put(`/classes/${id}`, classData),
  deleteClass: (id) => api.delete(`/classes/${id}`),
};

// Subjects API calls
export const subjectsAPI = {
  getAll: (params) => api.get('/subjects', { params }),
  getSubjects: (params) => api.get('/subjects', { params }),
  getSubject: (id) => api.get(`/subjects/${id}`),
  createSubject: (subjectData) => api.post('/subjects', subjectData),
  updateSubject: (id, subjectData) => api.put(`/subjects/${id}`, subjectData),
  deleteSubject: (id) => api.delete(`/subjects/${id}`),
};

// Marks API calls
export const marksAPI = {
  getMarks: (filters = {}) => api.get('/marks', { params: filters }),
  getMarkById: (id) => api.get(`/marks/${id}`),
  createMark: (markData) => api.post('/marks', markData),
  updateMark: (id, markData) => api.put(`/marks/${id}`, markData),
  deleteMark: (id) => api.delete(`/marks/${id}`),
  bulkCreateMarks: (marksData) => api.post('/marks/bulk', marksData),
  bulkPublishMarks: (filter = {}) => api.post('/marks/bulk-publish', filter),
  getStatistics: (filters = {}) => api.get('/marks/statistics', { params: filters }),
};

// Reports API calls
export const reportsAPI = {
  generateStudentReport: (studentId, params) => api.get(`/reports/student/${studentId}`, { 
    params,
    responseType: 'blob' 
  }),
  generateClassReport: (classId, params) => api.get(`/reports/class/${classId}`, { 
    params,
    responseType: 'blob' 
  }),
  getMarksTemplate: (classId) => api.get(`/reports/template/marks/${classId}`, {
    responseType: 'blob'
  }),
  getClassAnalytics: (classId, params) => api.get(`/reports/analytics/class/${classId}`, { params }),
  getStudentAnalytics: (studentId, params) => api.get(`/reports/analytics/student/${studentId}`, { params }),
  getOverviewAnalytics: (params) => api.get('/reports/analytics/overview', { params }),
  getStudentReport: (studentId) => api.get(`/reports/student/${studentId}`),
  getClassReport: (classId) => api.get(`/reports/class/${classId}`),
  getSubjectReport: (subjectId) => api.get(`/reports/subject/${subjectId}`),
  getOverallReport: () => api.get('/reports/overall'),
  exportPDF: (reportData) => api.post('/reports/export/pdf', reportData, {
    responseType: 'blob'
  }),
  exportExcel: (reportData) => api.post('/reports/export/excel', reportData, {
    responseType: 'blob'
  }),
};

export default api;
