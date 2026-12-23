/**
 * One function per REST endpoint. Components never build URLs themselves.
 */
import client from './client';

// Unwraps the unified body { code, message, data } and returns data (undefined for 204 No Content)
const data = (request) => request.then((response) => response.data?.data);

export const publicApi = {
  stats: () => data(client.get('/public/stats')),
};

export const authApi = {
  register: (payload) => data(client.post('/auth/register', payload)),
  login: (payload) => data(client.post('/auth/login', payload)),
  logout: () => data(client.post('/auth/logout')),
  me: () => data(client.get('/auth/me')),
};

export const profileApi = {
  update: (payload) => data(client.put('/users/me', payload)),
  changePassword: (payload) => data(client.put('/users/me/password', payload)),
  deleteAccount: (password) => data(client.delete('/users/me', { data: { password } })),
  getUser: (id) => data(client.get(`/users/${id}`)),
  listLanguages: () => data(client.get('/users/me/languages')),
  addLanguage: (payload) => data(client.post('/users/me/languages', payload)),
  updateLanguage: (id, payload) => data(client.put(`/users/me/languages/${id}`, payload)),
  removeLanguage: (id) => data(client.delete(`/users/me/languages/${id}`)),
};

export const languageApi = {
  list: (q) => data(client.get('/languages', { params: { q } })),
  create: (payload) => data(client.post('/languages', payload)),
  update: (id, payload) => data(client.put(`/languages/${id}`, payload)),
  remove: (id) => data(client.delete(`/languages/${id}`)),
};

export const partnerApi = {
  search: (params) => data(client.get('/partners', { params })),
  dashboard: () => data(client.get('/dashboard')),
};

export const connectionApi = {
  list: (params) => data(client.get('/connections', { params })),
  send: (receiverId, introMessage) => data(client.post('/connections', { receiverId, introMessage })),
  respond: (id, status) => data(client.put(`/connections/${id}`, { status })),
  remove: (id) => data(client.delete(`/connections/${id}`)),
};

export const messageApi = {
  list: (connectionId, afterId) => data(client.get(`/connections/${connectionId}/messages`, { params: { afterId } })),
  send: (connectionId, content) => data(client.post(`/connections/${connectionId}/messages`, { content })),
  edit: (id, content) => data(client.put(`/messages/${id}`, { content })),
  remove: (id) => data(client.delete(`/messages/${id}`)),
};

export const reportApi = {
  create: (payload) => data(client.post('/reports', payload)),
};

export const adminApi = {
  stats: () => data(client.get('/admin/stats')),
  users: (params) => data(client.get('/admin/users', { params })),
  updateUser: (id, payload) => data(client.put(`/admin/users/${id}`, payload)),
  deleteUser: (id) => data(client.delete(`/admin/users/${id}`)),
  reports: (status) => data(client.get('/admin/reports', { params: { status } })),
  updateReport: (id, payload) => data(client.put(`/admin/reports/${id}`, payload)),
  deleteReport: (id) => data(client.delete(`/admin/reports/${id}`)),
};
