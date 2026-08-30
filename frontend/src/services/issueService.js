// src/services/issueService.js

const API_URL = `${import.meta.env.VITE_API_URL}/issues`;

// Helper function to pull the JWT token strictly from localStorage
const getAuthHeader = () => {
    const token = localStorage.getItem('token');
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
    const data = await response.json();
    if (response.status === 409) {
        const error = new Error(data.message);
        error.duplicate = data.duplicate;
        throw error;
    }
    if (!response.ok) {
        throw new Error(data.message || 'Failed to create issue');
    }
    return data;
};

export const getPublicImpact = async () => {
    const response = await fetch(`${API_URL}/impact`);
    if (!response.ok) throw new Error('Failed to load public impact data');
    return response.json();
};

export const uploadImage = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const response = await fetch(`${API_URL}/upload-image`, {
        method: 'POST',
        headers: getAuthHeader(),
        body: formData,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to upload image');
    return data.imageUrl;
};

export const findDuplicates = async ({ title, category, lat, lng }) => {
    const query = new URLSearchParams({ title, category, lat: String(lat), lng: String(lng) });
    const response = await fetch(`${API_URL}/duplicates?${query}`, { headers: getAuthHeader() });
    if (!response.ok) throw new Error('Failed to check for similar reports');
    return response.json();
};

export const followIssue = async (issueId) => {
    const response = await fetch(`${API_URL}/${issueId}/follow`, {
        method: 'POST',
        headers: getAuthHeader(),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to follow report');
    return data;
};

export const getNotifications = async () => {
    const response = await fetch(`${API_URL}/notifications`, { headers: getAuthHeader() });
    if (!response.ok) throw new Error('Failed to load report updates');
    return response.json();
};

export const deleteIssue = async (issueId) => {
    const response = await fetch(`${API_URL}/${issueId}`, {
        method: 'DELETE',
        headers: getAuthHeader(),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to delete report');
    return data;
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

export const upvoteIssue = async (issueId) => {
    const response = await fetch(`${API_URL}/${issueId}/upvote`, {
        method: 'POST',
        headers: getAuthHeader(),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to upvote');
    return data;
};

export const addComment = async (issueId, text) => {
    const response = await fetch(`${API_URL}/${issueId}/comments`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
        },
        body: JSON.stringify({ text })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to add comment');
    return data;
};

export const getUserStats = async () => {
    const response = await fetch(`${API_URL}/user-stats`, { headers: getAuthHeader() });
    if (!response.ok) throw new Error('Failed to load user stats');
    return response.json();
};

// AI Feature Endpoints
export const getSentiment = async (issueId) => {
    const response = await fetch(`${API_URL}/${issueId}/sentiment`, { headers: getAuthHeader() });
    if (!response.ok) throw new Error('Failed to load sentiment analysis');
    return response.json();
};

export const aiDuplicateCheck = async (data) => {
    const response = await fetch(`${API_URL}/ai-duplicate-check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Failed semantic duplicate check');
    return response.json();
};

export const getSpamFlagged = async () => {
    const response = await fetch(`${API_URL}/spam-flagged`, { headers: getAuthHeader() });
    if (!response.ok) throw new Error('Failed to load spam queue');
    return response.json();
};

export const getByDepartment = async (dept) => {
    const response = await fetch(`${API_URL}/by-department?dept=${dept}`, { headers: getAuthHeader() });
    if (!response.ok) throw new Error('Failed to load department issues');
    return response.json();
};

export const getWorkOrder = async (issueId) => {
    const response = await fetch(`${API_URL}/${issueId}/work-order`, { headers: getAuthHeader() });
    if (!response.ok) throw new Error('Failed to generate work order');
    return response.json();
};

export const getPredictiveHazards = async () => {
    const response = await fetch(`${API_URL}/predictive-hazards`);
    if (!response.ok) throw new Error('Failed to load predictive hazard layer');
    return response.json();
};

export const runSlaWatchdog = async () => {
    const response = await fetch(`${API_URL.replace('/issues', '/admin')}/run-sla-watchdog`, {
        method: 'POST',
        headers: getAuthHeader()
    });
    if (!response.ok) throw new Error('Failed to run SLA watchdog');
    return response.json();
};

export const getSlaStatus = async () => {
    const response = await fetch(`${API_URL.replace('/issues', '/admin')}/sla-status`, { headers: getAuthHeader() });
    if (!response.ok) throw new Error('Failed to load SLA status');
    return response.json();
};

const parseVoiceReport = async (transcript) => {
    const response = await fetch(`${API_URL}/parse-voice`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
        },
        body: JSON.stringify({ transcript })
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to parse voice report');
    }
    return response.json();
};

const getIoTSensors = async () => {
    const response = await fetch(`${API_URL}/iot-sensors`, { headers: getAuthHeader() });
    if (!response.ok) throw new Error('Failed to fetch IoT sensors');
    return response.json();
};

export const getLeaderboard = async () => {
    const response = await fetch(`${API_URL}/leaderboard`, {
        headers: { ...getAuthHeader() }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch leaderboard');
    }
    return await response.json();
};

export const analyzeImage = async (imageUrl) => {
    const response = await fetch(`${API_URL}/ai-analyze`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
        },
        body: JSON.stringify({ imageUrl })
    });
    if (!response.ok) {
        throw new Error('Failed to analyze image');
    }
    return await response.json();
};

// Named Export Object
export const issueService = {
    getAllIssues,
    getPublicImpact,
    uploadImage,
    getMyReports,
    getUserReports,
    createIssue,
    findDuplicates,
    followIssue,
    getNotifications,
    deleteIssue,
    updateIssueStatus,
    upvoteIssue,
    addComment,
    getUserStats,
    getSentiment,
    aiDuplicateCheck,
    getSpamFlagged,
    getByDepartment,
    getWorkOrder,
    getPredictiveHazards,
    runSlaWatchdog,
    getSlaStatus,
    parseVoiceReport,
    getIoTSensors,
    getLeaderboard,
    analyzeImage
};

// Default Export Object
export default issueService;

