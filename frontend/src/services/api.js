import axios from 'axios';

// Base URL dibaca dari environment variable sesuai kriteria Issue #24
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
});

// Request Interceptor: Pasang Bearer Token untuk request admin
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Format error terpusat
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const responseData = error.response?.data;
    if (
      error.response?.status === 401 &&
      error.config?.url !== '/auth/login' &&
      window.location.pathname !== '/admin/login'
    ) {
      localStorage.removeItem('admin_token');
      window.location.assign('/admin/login');
    }
    return Promise.reject(responseData || {
      status: 'error',
      code: 'NETWORK_ERROR',
      message: 'Tidak dapat terhubung ke server backend.',
    });
  }
);

export { apiClient, API_BASE_URL };
export default apiClient;
