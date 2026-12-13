import axios from 'axios';

const isLocalBrowser =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1');

const API_BASE_URL = isLocalBrowser
  ? 'http://localhost:4000/api/v1'
  : import.meta.env.VITE_API_URL?.trim() || 'http://localhost:4000/api/v1';

export const apiService = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
});

// Tự động đính kèm JWT Token vào header Authorization
apiService.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('zattend_access_token');
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

export default apiService;
