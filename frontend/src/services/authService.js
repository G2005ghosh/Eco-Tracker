import apiClient from './apiClient';

export const authService = {
  /**
   * Log in user & store JWT token
   */
  login: async (credentials) => {
    const data = await apiClient.post('/auth/login', credentials);
    if (data.token) {
      sessionStorage.setItem('token', data.token);
    }
    return data;
  },

  /**
   * Register a new citizen account
   */
  register: async (userData) => {
    const data = await apiClient.post('/auth/register', userData);
    if (data.token) {
      sessionStorage.setItem('token', data.token);
    }
    return data;
  },

  /**
   * Clear auth session on logout
   */
  logout: () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('eco_tracker_user');
  },

  /**
   * Fetch current authenticated user's profile
   */
  getCurrentUser: async () => {
    return await apiClient.get('/auth/me');
  },
};

export default authService;
