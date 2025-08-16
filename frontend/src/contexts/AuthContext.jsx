import React, { createContext, useReducer, useEffect } from 'react';
import api from '../services/api';

// Initial state with better persistence
const getStoredUser = () => {
  try {
    const storedUser = localStorage.getItem('user');
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    return null;
  }
};

const initialState = {
  user: getStoredUser(),
  token: localStorage.getItem('token'),
  refreshToken: localStorage.getItem('refreshToken'),
  isAuthenticated: !!(localStorage.getItem('token') && getStoredUser()),
  isLoading: true,
  error: null,
};

// Actions
const AUTH_ACTIONS = {
  LOGIN_START: 'LOGIN_START',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILURE: 'LOGIN_FAILURE',
  LOGOUT: 'LOGOUT',
  SET_LOADING: 'SET_LOADING',
  CLEAR_ERROR: 'CLEAR_ERROR',
  UPDATE_USER: 'UPDATE_USER',
};

// Reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.LOGIN_START:
      return {
        ...state,
        isLoading: true,
        error: null,
      };
    case AUTH_ACTIONS.LOGIN_SUCCESS:
      // Store user data in localStorage for persistence
      localStorage.setItem('user', JSON.stringify(action.payload.user));
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.accessToken,
        refreshToken: action.payload.refreshToken,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      };
    case AUTH_ACTIONS.LOGIN_FAILURE:
      return {
        ...state,
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload,
      };
    case AUTH_ACTIONS.LOGOUT:
      // Clear all stored data
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      return {
        ...state,
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      };
    case AUTH_ACTIONS.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload,
      };
    case AUTH_ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null,
      };
    case AUTH_ACTIONS.UPDATE_USER:
      return {
        ...state,
        user: { ...state.user, ...action.payload },
      };
    default:
      return state;
  }
};

// Context
const AuthContext = createContext();

// Provider component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Check if user is authenticated on mount with better persistence
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      const refreshToken = localStorage.getItem('refreshToken');
      const storedUser = getStoredUser();
      
      console.log('AuthContext: Checking auth on mount:', {
        hasToken: !!token,
        hasRefreshToken: !!refreshToken,
        hasStoredUser: !!storedUser
      });
      
      // If we have all the data needed, set as authenticated immediately
      if (token && storedUser) {
        console.log('AuthContext: Found stored auth data, setting as authenticated');
        
        // Set the token in axios headers
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        
        // Dispatch login success with stored data immediately
        dispatch({
          type: AUTH_ACTIONS.LOGIN_SUCCESS,
          payload: {
            user: storedUser,
            accessToken: token,
            refreshToken: refreshToken,
          },
        });
        
        // Verify token in background (non-blocking)
        verifyTokenInBackground(token, refreshToken, storedUser);
      } else {
        console.log('AuthContext: No complete auth data found, setting as unauthenticated');
        dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
      }
    };

    // Background token verification (doesn't affect UI immediately)
    const verifyTokenInBackground = async (token, refreshToken, user) => {
      try {
        console.log('AuthContext: Verifying token in background...');
        const response = await api.get('/auth/profile');
        console.log('AuthContext: Background token verification successful');
        
        // Update user data if it changed on server
        if (JSON.stringify(response.data.user) !== JSON.stringify(user)) {
          console.log('AuthContext: User data updated from server');
          dispatch({
            type: AUTH_ACTIONS.UPDATE_USER,
            payload: response.data.user,
          });
          localStorage.setItem('user', JSON.stringify(response.data.user));
        }
      } catch (error) {
        console.log('AuthContext: Background token verification failed:', error.response?.status);
        
        // Only try refresh if we got a 401 (token expired)
        if (error.response?.status === 401 && refreshToken) {
          console.log('AuthContext: Attempting silent token refresh...');
          try {
            const refreshResponse = await api.post('/auth/refresh', { refreshToken });
            const { token: newToken } = refreshResponse.data;
            
            // Store new token
            localStorage.setItem('token', newToken);
            api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
            
            console.log('AuthContext: Silent token refresh successful');
            
            // Update state with new token
            dispatch({
              type: AUTH_ACTIONS.LOGIN_SUCCESS,
              payload: {
                user: user,
                accessToken: newToken,
                refreshToken: refreshToken,
              },
            });
          } catch (refreshError) {
            console.log('AuthContext: Silent token refresh failed:', refreshError.message, 'logging out');
            // Only logout if refresh also fails
            dispatch({ type: AUTH_ACTIONS.LOGOUT });
          }
        } else if (error.response?.status === 401) {
          // No refresh token or other 401 error, logout
          console.log('AuthContext: No refresh token available, logging out');
          dispatch({ type: AUTH_ACTIONS.LOGOUT });
        }
        // For other errors (network, 500, etc.), keep user logged in
        // They might just have temporary connectivity issues
      }
    };

    checkAuth();
  }, []);

  // Login function
  const login = async (credentials) => {
    console.log('AuthContext: Starting login with:', credentials.email);
    dispatch({ type: AUTH_ACTIONS.LOGIN_START });

    try {
      console.log('AuthContext: Making login request to API...');
      const response = await api.post('/auth/login', credentials);
      console.log('AuthContext: Login response received:', response.status);
      
      const { user, accessToken, refreshToken } = response.data;
      console.log('AuthContext: User data received:', user.email, user.role);

      // Store tokens and user data
      localStorage.setItem('token', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(user));
      console.log('AuthContext: Tokens and user data stored in localStorage');

      // Set authorization header
      api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;

      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: {
          user,
          accessToken,
          refreshToken,
        },
      });

      console.log('AuthContext: Login successful, state updated');
      // Return success - don't throw here, let the component handle success
    } catch (error) {
      console.error('AuthContext: Login error:', error);
      console.error('AuthContext: Error response:', error.response?.data);
      console.error('AuthContext: Error status:', error.response?.status);
      
      const message = error.response?.data?.message || 'Login failed';
      
      dispatch({
        type: AUTH_ACTIONS.LOGIN_FAILURE,
        payload: message,
      });

      // Re-throw the error so the component can catch it
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      
      if (refreshToken) {
        await api.post('/auth/logout', { refreshToken });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear storage and headers
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      delete api.defaults.headers.common['Authorization'];

      dispatch({ type: AUTH_ACTIONS.LOGOUT });
    }
  };

  // Refresh token function
  const refreshAccessToken = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await api.post('/auth/refresh', { refreshToken });
      const { accessToken, refreshToken: newRefreshToken } = response.data;

      // Update tokens
      localStorage.setItem('token', accessToken);
      localStorage.setItem('refreshToken', newRefreshToken);

      // Update authorization header
      api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;

      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: {
          user: state.user,
          accessToken,
          refreshToken: newRefreshToken,
        },
      });

      return accessToken;
    } catch (error) {
      // Refresh failed, logout user
      logout();
      throw error;
    }
  };

  // Change password function
  const changePassword = async (passwordData) => {
    try {
      await api.put('/auth/change-password', passwordData);
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Password change failed';
      return { success: false, error: message };
    }
  };

  // Clear error function
  const clearError = () => {
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });
  };

  // Update user function
  const updateUser = (userData) => {
    dispatch({
      type: AUTH_ACTIONS.UPDATE_USER,
      payload: userData,
    });
  };

  // Check if user has required role
  const hasRole = (requiredRole) => {
    if (!state.user) return false;
    if (Array.isArray(requiredRole)) {
      return requiredRole.includes(state.user.role);
    }
    return state.user.role === requiredRole;
  };

  // Helper functions for role checking
  const isAdmin = () => hasRole('admin');
  const isTeacher = () => hasRole('teacher');

  // Helper function to check if JWT token is expired
  const isTokenExpired = (token) => {
    if (!token) return true;
    
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));

      const payload = JSON.parse(jsonPayload);
      const currentTime = Date.now() / 1000;
      
      // Add 5 minute buffer before actual expiration
      return payload.exp < (currentTime + 300);
    } catch (error) {
      console.log('Error checking token expiration:', error);
      return true;
    }
  };

  const value = {
    ...state,
    login,
    logout,
    refreshAccessToken,
    changePassword,
    clearError,
    updateUser,
    hasRole,
    isAdmin,
    isTeacher,
    isTokenExpired,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
