import axios from 'axios';

export const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';
export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('lecturer_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url: string = error?.config?.url || '';
    const isAuthEndpoint =
      url.includes('/auth/lecturer/login') ||
      url.includes('/auth/lecturer/register');

    if (status === 401 && !isAuthEndpoint && typeof window !== 'undefined') {
      localStorage.removeItem('lecturer_token');
      window.dispatchEvent(new CustomEvent('zattend:unauthorized'));
    }
    return Promise.reject(error);
  },
);

export default apiClient;
