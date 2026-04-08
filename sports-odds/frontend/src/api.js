import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const api = axios.create({ baseURL: API_BASE });

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auth
export const register = (data) => api.post('/auth/register', data);
export const login = (data) => api.post('/auth/login', data);
export const getMe = () => api.get('/auth/me');

// Matches
export const getMatches = (params) => api.get('/matches', { params });
export const getMatch = (id) => api.get(`/matches/${id}`);

// Favorites
export const getFavorites = () => api.get('/favorites');
export const addFavorite = (matchId) => api.post(`/favorites/${matchId}`);
export const removeFavorite = (matchId) => api.delete(`/favorites/${matchId}`);

// Agent
export const queryAgent = (query) => api.post('/agent/query', { query });

export default api;
