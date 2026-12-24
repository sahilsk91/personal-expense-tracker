import api from './api.js';

const list = (params) => api.get('/expenses', { params });
const get = (id) => api.get(`/expenses/${id}`);
const create = (data) => api.post('/expenses', data);
const update = (id, data) => api.put(`/expenses/${id}`, data);
const remove = (id) => api.delete(`/expenses/${id}`);

export default { list, get, create, update, remove };
