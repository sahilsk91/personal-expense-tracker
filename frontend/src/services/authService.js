import api from './api.js';

const register = (name, email, password) => api.post('/auth/register', { name, email, password });
const login = (email, password) => api.post('/auth/login', { email, password });
const me = () => api.get('/auth/me');

export default { register, login, me };
