import React, { useEffect, useMemo, useState } from 'react';
import { Box, Paper, Typography, TextField, Button, CircularProgress, Tabs, Tab, Stepper, Step, StepLabel, Chip, Accordion, AccordionSummary, AccordionDetails, Grid } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PageHeader from '../components/PageHeader';
import nlqApi from '../services/nlq';

const DbChat = () => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]); // {role: 'user'|'assistant', content: string}
  const [tab, setTab] = useState(0);
  const [progressIdx, setProgressIdx] = useState(0);
  const steps = useMemo(() => [
    'schema_ready',
    'prompt_built',
    'llm_request',
    'llm_response',
    'json_parsed',
    'spec_validated',
    'executed',
    'done'
  ], []);

  // Memoized rows/columns for DataGrid (must be declared at top-level for hooks rule)
  const rowsMemo = useMemo(() => {
    const rows = Array.isArray(result?.rows) ? result.rows : [];
    return rows.map((r, i) => ({ id: r._id || i, ...r }));
  }, [result]);

  const columnsMemo = useMemo(() => {
    const cols = Array.isArray(result?.columns) ? result.columns : [];
    return cols.map((c) => ({
      field: c,
      headerName: c,
      flex: 1,
      minWidth: 150,
      renderCell: (params) => {
        const v = params.row[c];
        if (v === null || v === undefined) return '';
        return typeof v === 'object' ? JSON.stringify(v) : String(v);
      }
    }));
  }, [result]);

  useEffect(() => {
    if (!loading) return;
    // Simulate animated progress through known steps while waiting
    setProgressIdx(0);
    const interval = setInterval(() => {
      setProgressIdx((i) => (i < steps.length - 1 ? i + 1 : i));
    }, 500);
    return () => clearInterval(interval);
  }, [loading, steps]);

  const onSend = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const nextHistory = [...history, { role: 'user', content: text }];
      const res = await nlqApi.chat(text, { includeTrace: true, includeAnswer: true, history: nextHistory });
      setResult(res);
      // Append assistant natural-language answer (fallback to a brief summary)
      const assistantMsg = res?.answerText || `Returned ${Array.isArray(res?.rows) ? res.rows.length : 0} rows.`;
      setHistory([...nextHistory, { role: 'assistant', content: assistantMsg }]);
    } catch (e) {
      setResult({ error: e?.response?.data?.message || e.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', textAlign: 'initial' }}>
      <PageHeader title="Database Chat" breadcrumbs={["Home", "DB Chat"]} />
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="stretch">
          <Grid item xs={12} md={9}>
            <TextField
              fullWidth
              label="Ask your database"
              placeholder="e.g., users who signed up last week, show name & email"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) onSend(); }}
            />
          </Grid>
          <Grid item xs={12} md={3} display="flex" justifyContent={{ xs: 'flex-end', md: 'flex-start' }} alignItems="center">
            <Button variant="contained" onClick={onSend} disabled={loading} sx={{ minWidth: 140, height: 56 }}>Send</Button>
          </Grid>
        </Grid>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>Press Ctrl+Enter to send</Typography>
      </Paper>

      {loading && (
        <Paper sx={{ p: 2, mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom>Processing your request…</Typography>
          <Stepper activeStep={progressIdx} alternativeLabel>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label.replaceAll('_', ' ')}</StepLabel>
              </Step>
            ))}
          </Stepper>
          <Box display="flex" justifyContent="center" mt={2}><CircularProgress size={24} /></Box>
        </Paper>
      )}

      {result && (
        <Paper sx={{ p: 2 }}>
          {result.error ? (
            <Typography color="error">{result.error}</Typography>
          ) : (
            <>
              {result.answerText && (
                <Box sx={{ p: 1.5, mb: 1.5, borderRadius: 1, bgcolor: 'grey.50', border: '1px solid', borderColor: 'grey.200' }}>
                  <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Answer</Typography>
                  <Typography>{result.answerText}</Typography>
                </Box>
              )}
              <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ mb: 2 }}>
                <Tab label="Table" />
                <Tab label="Query Spec" />
                <Tab label="Process" />
              </Tabs>
              {tab === 0 && (
                <Box>
                  <DataGrid
                    autoHeight
                    disableRowSelectionOnClick
                    density="compact"
                    getRowId={(row) => row._id || row.id}
                    rows={rowsMemo}
                    columns={columnsMemo}
                    sx={{ '& .MuiDataGrid-columnHeaders': { backgroundColor: 'grey.100' } }}
                  />
                </Box>
              )}
              {tab === 1 && (
                <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(result.generatedQuery, null, 2)}</pre>
              )}
              {tab === 2 && (
                <Box>
                  <Typography variant="subtitle2" gutterBottom>Pipeline timeline</Typography>
                  {!result.trace?.length && (
                    <Typography color="text.secondary">No trace available.</Typography>
                  )}
                  {Array.isArray(result.trace) && result.trace.map((t, idx) => (
                    <Box key={idx} display="flex" alignItems="center" gap={1} sx={{ py: 0.5 }}>
                      <Chip size="small" label={`${t.t} ms`} />
                      <Typography sx={{ fontFamily: 'monospace' }}>{t.name}</Typography>
                      {t.duration != null && (
                        <Typography variant="caption" color="text.secondary">(took {t.duration} ms)</Typography>
                      )}
                      {t.rowCount != null && (
                        <Typography variant="caption" color="text.secondary">— rows: {t.rowCount}</Typography>
                      )}
                    </Box>
                  ))}

                  <Box mt={2}>
                    <Typography variant="subtitle2" gutterBottom>How the agent worked</Typography>
                    <Accordion defaultExpanded>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography>System Prompt</Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{result.debug?.systemPrompt || '—'}</pre>
                      </AccordionDetails>
                    </Accordion>
                    <Accordion>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography>Messages (preview)</Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{JSON.stringify(result.debug?.messages, null, 2) || '—'}</pre>
                      </AccordionDetails>
                    </Accordion>
                    <Accordion>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography>LLM Output (raw & cleaned)</Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{JSON.stringify(result.debug?.llmOutput, null, 2) || '—'}</pre>
                      </AccordionDetails>
                    </Accordion>
                    <Accordion>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography>Parsed Spec (before validation)</Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{JSON.stringify(result.debug?.parsedSpecBeforeValidation, null, 2) || '—'}</pre>
                      </AccordionDetails>
                    </Accordion>
                    <Accordion>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography>Spec After Validation (and changes)</Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{JSON.stringify(result.debug?.specAfterValidation, null, 2) || '—'}</pre>
                        {result.debug?.validationSummary && (
                          <>
                            <Typography variant="caption" color="text.secondary">Summary:</Typography>
                            <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{JSON.stringify(result.debug.validationSummary, null, 2)}</pre>
                          </>
                        )}
                      </AccordionDetails>
                    </Accordion>
                    <Accordion>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography>Executed Spec</Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{JSON.stringify(result.debug?.executedSpec || result.generatedQuery, null, 2)}</pre>
                      </AccordionDetails>
                    </Accordion>
                  </Box>
                </Box>
              )}
            </>
          )}
        </Paper>
      )}
    </Box>
  );
};

export default DbChat;
