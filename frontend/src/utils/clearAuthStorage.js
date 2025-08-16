// Clear Authentication Storage Utility
// This script can be run in the browser console to clear auth data

function clearAuthStorage() {
  console.log('🧹 Clearing authentication storage...');
  
  // Clear localStorage auth data
  const authKeys = ['token', 'refreshToken', 'user'];
  authKeys.forEach(key => {
    if (localStorage.getItem(key)) {
      console.log(`Removing localStorage.${key}`);
      localStorage.removeItem(key);
    }
  });
  
  // Clear sessionStorage auth data (if any)
  authKeys.forEach(key => {
    if (sessionStorage.getItem(key)) {
      console.log(`Removing sessionStorage.${key}`);
      sessionStorage.removeItem(key);
    }
  });
  
  console.log('✅ Authentication storage cleared');
  console.log('🔄 Please refresh the page and try logging in again');
}

// Auto-run if this script is loaded directly
if (typeof window !== 'undefined') {
  clearAuthStorage();
}

export default clearAuthStorage;
