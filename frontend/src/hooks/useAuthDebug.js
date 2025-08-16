// Debug Authentication Hook
import { useAuth } from './useAuth';

export const useAuthDebug = () => {
  const auth = useAuth();

  const debugInfo = {
    isAuthenticated: auth.isAuthenticated,
    isLoading: auth.isLoading,
    hasUser: !!auth.user,
    hasToken: !!auth.token,
    userEmail: auth.user?.email,
    userRole: auth.user?.role,
    error: auth.error,
  };

  const logAuthState = () => {
    console.log('🔐 Current Auth State:', debugInfo);
    console.log('📱 LocalStorage:', {
      token: localStorage.getItem('token') ? 'exists' : 'none',
      refreshToken: localStorage.getItem('refreshToken') ? 'exists' : 'none',
      user: localStorage.getItem('user') ? 'exists' : 'none',
    });
  };

  const clearAuth = () => {
    console.log('🧹 Clearing authentication data...');
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    window.location.reload();
  };

  const testRefresh = () => {
    console.log('🔄 Testing page refresh...');
    window.location.reload();
  };

  return {
    ...debugInfo,
    logAuthState,
    clearAuth,
    testRefresh,
  };
};
