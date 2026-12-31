import { api } from './client.js';

export const getHello = (options) => api.get('/api/hello', options);

export const listTodos = (status = 'ALL', color = 'ALL', title = '', options = {}) => {
  const params = new URLSearchParams();
  if (status !== 'ALL') params.append('status', status);
  if (color !== 'ALL') params.append('color', color);
  if (title) params.append('title', title);
  const url = `/api/todos${params.toString() ? '?' + params : ''}`;
  return api.get(url, options);
};
export const createTodo = (title, color = null) => api.post('/api/todos', { title, color });
export const updateTodo = (id, changes) => api.patch(`/api/todos/${id}`, changes);
export const deleteTodo = (id) => api.delete(`/api/todos/${id}`);
