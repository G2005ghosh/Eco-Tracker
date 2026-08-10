import API from './api';

export const getAdminStats = async () => {
  const response = await API.get('/admin/stats');
  return response.data;
};

export const getAllUsers = async () => {
  const response = await API.get('/admin/users');
  return response.data;
};

export const updateUserRole = async (userId, role) => {
  const response = await API.patch(`/admin/users/${userId}`, { role });
  return response.data;
};

export const getAllIssuesAdmin = async () => {
  const response = await API.get('/admin/issues');
  return response.data;
};

export const updateIssueStatusAdmin = async (issueId, status) => {
  const response = await API.patch(`/admin/issues/${issueId}`, { status });
  return response.data;
};

export const deleteIssueAdmin = async (issueId) => {
  const response = await API.delete(`/admin/issues/${issueId}`);
  return response.data;
};