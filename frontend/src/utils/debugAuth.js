import { useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';

export const useAuthDebug = () => {
  const auth = useAuth();

  useEffect(() => {
    console.log('🔍 Auth Debug Info:', {
      user: auth.user,
      isAuthenticated: auth.isAuthenticated,
      isLoading: auth.isLoading,
      token: auth.token ? 'Present' : 'Missing',
      error: auth.error
    });
  }, [auth.user, auth.isAuthenticated, auth.isLoading, auth.token, auth.error]);

  return auth;
};
