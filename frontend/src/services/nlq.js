import api from './api';

const nlqApi = {
  chat: async (text, options = {}) => {
    const payload = { text, includeTrace: true, includeDebug: true, includeAnswer: true, history: [], ...options };
    const res = await api.post('/nlq/chat', payload);
    return res.data;
  },
  schema: async () => {
    const res = await api.get('/nlq/schema');
    return res.data;
  }
};

export default nlqApi;
