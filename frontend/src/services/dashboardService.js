import api from './api.js';

const summary = (params) => api.get('/dashboard/summary', { params });

export default { summary };
