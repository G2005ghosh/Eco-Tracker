import axios from 'axios';

// Create a central Axios instance
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
});

/**
 * Request Interceptor:
 * Automatically attaches the JWT auth token from sessionStorage to outgoing headers.
 */
apiClient.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor:
 * Extracts payload data directly and formats errors into friendly messages.
 */
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('eco_tracker_user');
      if (window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }

    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      'Network error. Please try again.';
      
    console.error('[API Error]:', errorMessage);
    return Promise.reject(new Error(errorMessage));
  }
);

export default apiClient;
