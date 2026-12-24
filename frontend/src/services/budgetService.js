import api from './api.js';

const list = (params) => api.get('/budgets', { params });
const create = (data) => api.post('/budgets', data);
const update = (id, data) => api.put(`/budgets/${id}`, data);
const remove = (id) => api.delete(`/budgets/${id}`);

export default { list, create, update, remove };
