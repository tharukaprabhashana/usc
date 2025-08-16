// Mock authentication for testing
export const mockAuthAPI = {
  login: async (credentials) => {
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate network delay
    
    if (credentials.email === 'admin@school.com' && credentials.password === 'admin123') {
      return {
        data: {
          user: {
            id: '1',
            name: 'Admin User',
            email: 'admin@school.com',
            role: 'admin'
          },
          accessToken: 'mock-access-token',
          refreshToken: 'mock-refresh-token'
        }
      };
    }
    
    if (credentials.email === 'teacher@school.com' && credentials.password === 'teacher123') {
      return {
        data: {
          user: {
            id: '2',
            name: 'Teacher User',
            email: 'teacher@school.com',
            role: 'teacher'
          },
          accessToken: 'mock-access-token',
          refreshToken: 'mock-refresh-token'
        }
      };
    }
    
    throw new Error('Invalid credentials');
  }
};
