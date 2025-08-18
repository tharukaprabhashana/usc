import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Teachers from './pages/Teachers';
import Classes from './pages/Classes';
import Subjects from './pages/Subjects';
import MarksEntry from './pages/MarksEntry';
import Reports from './pages/Reports';
import DbChat from './pages/DbChat';
import './App.css';
import theme from './theme';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <NotificationProvider>
        <AuthProvider>
          <Router>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <Layout>
                    <Dashboard />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/students" element={
                <ProtectedRoute>
                  <Layout>
                    <Students />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/teachers" element={
                <ProtectedRoute requiredRole="admin">
                  <Layout>
                    <Teachers />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/classes" element={
                <ProtectedRoute requiredRole="admin">
                  <Layout>
                    <Classes />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/subjects" element={
                <ProtectedRoute requiredRole="admin">
                  <Layout>
                    <Subjects />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/db-chat" element={
                <ProtectedRoute requiredRole="admin">
                  <Layout>
                    <DbChat />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/marks" element={
                <ProtectedRoute>
                  <Layout>
                    <MarksEntry />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/reports" element={
                <ProtectedRoute>
                  <Layout>
                    <Reports />
                  </Layout>
                </ProtectedRoute>
              } />
            </Routes>
          </Router>
        </AuthProvider>
      </NotificationProvider>
    </ThemeProvider>
  );
}

export default App;
