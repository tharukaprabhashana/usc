import React, { useEffect, useRef, useState } from 'react';
import { Box, Paper, Typography, TextField, Button, Grid, Chip, Stack, Collapse, IconButton, GlobalStyles } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SendIcon from '@mui/icons-material/Send';
import PageHeader from '../components/PageHeader';
import nlqApi from '../services/nlq';

const DbChat = () => {
  const [text, setText] = useState('');
  const [messages, setMessages] = useState([]); // {role: 'user'|'assistant', content, rows?, columns?, generatedQuery?, open?}
  const [phase, setPhase] = useState('idle'); // 'idle' | 'thinking' | 'retrieving'
  const scrollRef = useRef(null);

  // Auto-scroll to latest content
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, phase]);

  const onSend = async () => {
    if (!text.trim()) return;
    const userMsg = { role: 'user', content: text };
    const next = [...messages, userMsg];
    setMessages(next);
    setPhase('thinking');
    const phaseTimer = setTimeout(() => setPhase((p) => (p === 'thinking' ? 'retrieving' : p)), 1200);
    try {
      const hist = next.slice(-10).map(m => ({ role: m.role, content: m.content }));
      const res = await nlqApi.chat(text, { includeTrace: false, includeDebug: false, includeAnswer: true, history: hist });
      const assistantMsg = {
        role: 'assistant',
        content: res?.answerText || `Returned ${Array.isArray(res?.rows) ? res.rows.length : 0} rows.`,
        rows: res?.rows || [],
        columns: res?.columns || [],
        generatedQuery: res?.generatedQuery,
        open: false
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (e) {
      const errMsg = e?.response?.data?.message || e.message || 'Failed to process query';
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${errMsg}` }]);
    } finally {
      clearTimeout(phaseTimer);
      setPhase('idle');
      setText('');
    }
  };

  return (
    <>
      <GlobalStyles styles={{
        '@keyframes pulse': {
          '0%': { opacity: 1 },
          '50%': { opacity: 0.5 },
          '100%': { opacity: 1 }
        }
      }} />
      <Box sx={{ width: '100%', textAlign: 'initial', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)' }}>
        <PageHeader title="Database Chat" breadcrumbs={["Home", "DB Chat"]} />

        {/* Chat container (messages + input) */}
        <Paper sx={{ 
          flex: 1, 
          display: 'flex', 
          flexDirection: 'column', 
          overflow: 'hidden', 
          width: '100%',
          minHeight: 0,
          borderRadius: 2,
          boxShadow: '0 2px 12px rgba(0,0,0,0.08)'
        }}>
          {/* Messages area */}
          <Box ref={scrollRef} sx={{ 
            p: { xs: 2, md: 4 }, 
            flex: 1, 
            overflowY: 'scroll',
            background: 'linear-gradient(to bottom, #fafafa, #f5f5f5)',
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column'
          }}>
            <Stack spacing={3} sx={{ minHeight: '100%', justifyContent: messages.length === 0 ? 'center' : 'flex-start' }}>
              {messages.length === 0 && (
                <Box sx={{ textAlign: 'center', py: 8 }}>
                  <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                    Welcome to Database Chat
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Ask questions about your database in natural language
                  </Typography>
                </Box>
              )}
          {messages.map((m, idx) => (
            <Box key={idx} sx={{ 
              display: 'flex', 
              justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
              mb: 1
            }}>
              <Box sx={{
                maxWidth: { xs: '85%', md: '75%' },
                p: 2,
                borderRadius: m.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                bgcolor: m.role === 'user' ? 'primary.main' : '#ffffff',
                color: m.role === 'user' ? 'primary.contrastText' : 'text.primary',
                boxShadow: m.role === 'user' 
                  ? '0 2px 8px rgba(25, 118, 210, 0.3)' 
                  : '0 2px 8px rgba(0,0,0,0.1)',
                border: m.role === 'assistant' ? '1px solid #e0e0e0' : 'none',
                position: 'relative'
              }}>
                <Typography sx={{ 
                  whiteSpace: 'pre-wrap',
                  fontSize: '0.95rem',
                  lineHeight: 1.5
                }}>{m.content}</Typography>
                {m.role === 'assistant' && (Array.isArray(m.columns) || m.generatedQuery) && (
                  <Box sx={{ mt: 2 }}>
                    <Button 
                      size="small" 
                      variant="outlined" 
                      endIcon={<ExpandMoreIcon />} 
                      onClick={() => {
                        setMessages(prev => prev.map((pm, i) => i === idx ? { ...pm, open: !pm.open } : pm));
                      }}
                      sx={{
                        borderRadius: 2,
                        textTransform: 'none',
                        fontSize: '0.85rem',
                        borderColor: 'primary.light',
                        '&:hover': {
                          borderColor: 'primary.main',
                          backgroundColor: 'primary.light',
                          color: 'white'
                        }
                      }}
                    >
                      {m.open ? 'Hide Details' : 'View Table & Query'}
                    </Button>
                    <Collapse in={!!m.open}>
                      <Box sx={{ mt: 2, p: 2, borderRadius: 2, bgcolor: 'grey.50', border: '1px solid #e0e0e0' }}>
                        {Array.isArray(m.columns) && Array.isArray(m.rows) && (
                          <Box sx={{ mb: 2 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, color: 'text.secondary', fontWeight: 600 }}>
                              Query Results
                            </Typography>
                            <DataGrid
                              autoHeight
                              disableRowSelectionOnClick
                              density="compact"
                              getRowId={(row) => row._id || row.id}
                              rows={(m.rows || []).map((r, i) => ({ id: r._id || i, ...r }))}
                              columns={(m.columns || []).map((c) => ({
                                field: c,
                                headerName: c,
                                flex: 1,
                                minWidth: 140,
                                renderCell: (params) => {
                                  const v = params.row[c];
                                  if (v === null || v === undefined) return '';
                                  return typeof v === 'object' ? JSON.stringify(v) : String(v);
                                }
                              }))}
                              sx={{ 
                                '& .MuiDataGrid-columnHeaders': { backgroundColor: 'grey.200' },
                                '& .MuiDataGrid-root': { border: 'none' },
                                borderRadius: 1
                              }}
                            />
                          </Box>
                        )}
                        {m.generatedQuery && (
                          <Box>
                            <Typography variant="subtitle2" sx={{ mb: 1, color: 'text.secondary', fontWeight: 600 }}>
                              Generated Query
                            </Typography>
                            <Box sx={{ 
                              p: 2, 
                              borderRadius: 1, 
                              bgcolor: '#f8f9fa', 
                              border: '1px solid #e9ecef',
                              overflow: 'auto'
                            }}>
                              <pre style={{ 
                                whiteSpace: 'pre-wrap', 
                                margin: 0, 
                                fontSize: '0.85rem',
                                fontFamily: 'Monaco, Consolas, monospace'
                              }}>
                                {JSON.stringify(m.generatedQuery, null, 2)}
                              </pre>
                            </Box>
                          </Box>
                        )}
                      </Box>
                    </Collapse>
                  </Box>
                )}
              </Box>
            </Box>
          ))}

          {phase !== 'idle' && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 1 }}>
              <Box sx={{ 
                p: 2, 
                px: 3, 
                borderRadius: '18px 18px 18px 4px', 
                bgcolor: '#ffffff', 
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                border: '1px solid #e0e0e0'
              }}>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box sx={{ 
                    width: 8, 
                    height: 8, 
                    borderRadius: '50%', 
                    bgcolor: 'primary.main',
                    animation: 'pulse 1.5s ease-in-out infinite'
                  }} />
                  <Typography variant="body2" sx={{ fontSize: '0.95rem', fontStyle: 'italic' }}>
                    {phase === 'thinking' ? 'Thinking…' : 'Retrieving data…'}
                  </Typography>
                </Stack>
              </Box>
            </Box>
          )}
          </Stack>
        </Box>

        {/* Input area */}
        <Box sx={{ 
          p: { xs: 2, md: 3 }, 
          borderTop: '1px solid', 
          borderColor: 'divider',
          bgcolor: '#ffffff'
        }}>
          <TextField
            fullWidth
            multiline
            minRows={1}
            maxRows={6}
            placeholder="Ask your database... (Enter to send, Shift+Enter for newline)"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
            sx={{ 
              '& .MuiOutlinedInput-root': { 
                borderRadius: 3,
                bgcolor: '#f8f9fa',
                '&:hover': {
                  bgcolor: '#ffffff'
                },
                '&.Mui-focused': {
                  bgcolor: '#ffffff'
                }
              }
            }}
            InputProps={{
              endAdornment: (
                <IconButton 
                  onClick={onSend} 
                  disabled={phase !== 'idle'} 
                  edge="end" 
                  color="primary"
                  sx={{
                    bgcolor: phase !== 'idle' ? 'grey.300' : 'primary.main',
                    color: 'white',
                    '&:hover': {
                      bgcolor: phase !== 'idle' ? 'grey.300' : 'primary.dark'
                    },
                    '&.Mui-disabled': {
                      bgcolor: 'grey.300',
                      color: 'grey.500'
                    }
                  }}
                >
                  <SendIcon />
                </IconButton>
              )
            }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, fontSize: '0.8rem' }}>
            Enter to send • Shift+Enter for newline
          </Typography>
        </Box>
      </Paper>
    </Box>
    </>
  );
};

export default DbChat;
