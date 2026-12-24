import api from './api.js';

const category = (params) => api.get('/analytics/category', { params });
const trends = (params) => api.get('/analytics/trends', { params });
const reports = (params) => api.get('/analytics/reports', { params });

/** Downloads the filtered CSV as a Blob (keeps the axios error shape). */
const exportCSV = async (params) => {
  const res = await api.get('/analytics/export', { params, responseType: 'blob' });
  return res.data;
};

export default { category, trends, reports, exportCSV };
