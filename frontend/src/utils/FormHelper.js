import React from 'react';
import { Alert, Box, Typography } from '@mui/material';

export const fieldHelper = (error, hint) => ({
  error: Boolean(error),
  helperText: error || hint || ''
});

export const ErrorSummary = ({ errors = [] }) => {
  if (!errors.length) return null;
  return (
    <Alert severity="error" sx={{ mb: 2 }}>
      <Box>
        <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>Please fix the following:</Typography>
        <ul style={{ margin: 0, paddingLeft: 16 }}>
          {errors.map((e, idx) => (
            <li key={idx}><Typography variant="body2">{e}</Typography></li>
          ))}
        </ul>
      </Box>
    </Alert>
  );
};
