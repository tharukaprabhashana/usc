import React from 'react';
import { Box, Breadcrumbs, Typography } from '@mui/material';

const PageHeader = ({ title, breadcrumbs = [], actions = null }) => {
  return (
    <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <Box>
        {breadcrumbs.length > 0 && (
          <Breadcrumbs aria-label="breadcrumb" sx={{ mb: 1 }}>
            {breadcrumbs.map((crumb, idx) => (
              <Typography key={idx} color={idx === breadcrumbs.length - 1 ? 'text.primary' : 'text.secondary'}>
                {crumb}
              </Typography>
            ))}
          </Breadcrumbs>
        )}
        <Typography variant="h2">{title}</Typography>
      </Box>
      <Box sx={{ display: 'flex', gap: 1 }}>{actions}</Box>
    </Box>
  );
};

export default PageHeader;
