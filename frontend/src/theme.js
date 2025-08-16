import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: { main: '#2563EB', dark: '#1D4ED8' },
    secondary: { main: '#06B6D4' },
    success: { main: '#16A34A' },
    warning: { main: '#D97706' },
    error: { main: '#DC2626' },
    info: { main: '#0284C7' },
    background: { default: '#F8FAFC', paper: '#FFFFFF' },
    divider: '#E2E8F0',
    text: { primary: '#0F172A', secondary: '#475569' }
  },
  typography: {
    fontFamily: 'Inter, Roboto, Helvetica, Arial, sans-serif',
    h1: { fontSize: '28px', lineHeight: '36px', fontWeight: 600 },
    h2: { fontSize: '22px', lineHeight: '32px', fontWeight: 600 },
    h3: { fontSize: '18px', lineHeight: '28px', fontWeight: 600 },
    body1: { fontSize: '14px', lineHeight: '20px' },
    body2: { fontSize: '12px', lineHeight: '18px' }
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none', borderRadius: 8 }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: { borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid #E2E8F0' }
      }
    },
    MuiTableHead: {
      styleOverrides: {
        root: { backgroundColor: '#F8FAFC' }
      }
    },
    MuiChip: {
      defaultProps: { size: 'small' }
    }
  }
});

export default theme;
