// src/services/issueService.js

const API_URL = `${import.meta.env.VITE_API_URL}/issues`;

// Helper function to pull the JWT token strictly from sessionStorage
const getAuthHeader = () => {
    const token = sessionStorage.getItem('token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
};

// 1. Fetch all public issues
export const getAllIssues = async () => {
    const response = await fetch(API_URL);
    if (!response.ok) {
        throw new Error('Failed to fetch issues');
    }
    return await response.json();
};

// 2. Fetch issues reported by the logged-in user
export const getMyReports = async () => {
    const response = await fetch(`${API_URL}/my-reports`, {
        headers: { ...getAuthHeader() }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch user reports');
    }
    return await response.json();
};

// Alias for getMyReports (Fixes: issueService.getUserReports is not a function)
export const getUserReports = getMyReports;

// 3. Create a new issue
export const createIssue = async (issueData) => {
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
        },
        body: JSON.stringify(issueData)
    });
    if (!response.ok) {
        throw new Error('Failed to create issue');
    }
    return await response.json();
};

// 4. Update an issue status or admin note (Admin function)
export const updateIssueStatus = async (issueId, updateData) => {
    const payload = typeof updateData === 'string' ? { status: updateData } : updateData;

    const response = await fetch(`${API_URL}/${issueId}`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error('Failed to update issue status');
    }
    return await response.json();
};

// Named Export Object
export const issueService = {
    getAllIssues,
    getMyReports,
    getUserReports,
    createIssue,
    updateIssueStatus
};

// Default Export Object
export default issueService;
