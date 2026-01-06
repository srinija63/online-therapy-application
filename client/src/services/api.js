import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (profileData) => api.put('/auth/profile', profileData),
  changePassword: (currentPassword, newPassword) => 
    api.put('/auth/change-password', { currentPassword, newPassword }),
  deactivateAccount: () => api.delete('/auth/deactivate'),
};

// Journal API
export const journalAPI = {
  getEntries: (params) => api.get('/journal/entries', { params }),
  getEntry: (id) => api.get(`/journal/entries/${id}`),
  createEntry: (entryData) => api.post('/journal/entries', entryData),
  updateEntry: (id, entryData) => api.put(`/journal/entries/${id}`, entryData),
  deleteEntry: (id) => api.delete(`/journal/entries/${id}`),
  toggleHighlight: (id) => api.patch(`/journal/entries/${id}/highlight`),
  getStats: (params) => api.get('/journal/stats', { params }),
  searchEntries: (params) => api.get('/journal/search', { params }),
};

// Chat API
export const chatAPI = {
  startSession: () => api.post('/chat/start'),
  sendMessage: (messageData) => api.post('/chat/send', messageData),
  getHistory: (params) => api.get('/chat/history', { params }),
  getSession: (sessionId) => api.get(`/chat/session/${sessionId}`),
  endSession: (sessionId) => api.put(`/chat/end/${sessionId}`),
  getStats: (params) => api.get('/chat/stats', { params }),
};

// Mood API
export const moodAPI = {
  getAnalysis: (params) => api.get('/mood/analysis', { params }),
  getCharts: (params) => api.get('/mood/charts', { params }),
  generateChart: (chartData) => api.post('/mood/charts/generate', chartData),
  getSavedCharts: (params) => api.get('/mood/charts/saved', { params }),
};

// Home API (static content)
export const homeAPI = {
  getItems: (params) => api.get('/home', { params }),
  getItem: (slug) => api.get(`/home/${slug}`),
};

// User API
export const userAPI = {
  getDashboard: () => api.get('/user/dashboard'),
  answerDailyQuestion: (responseData) => api.post('/user/daily-questions/answer', responseData),
  getDailyQuestionsHistory: (params) => api.get('/user/daily-questions/history', { params }),
  getStats: (params) => api.get('/user/stats', { params }),
};

export default api;

