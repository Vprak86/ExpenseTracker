import api from './api';

/**
 * Udhari API service module.
 * Reuses the existing axios client (api.js) with its base URL,
 * authentication headers and error-handling behaviour.
 */
export const udhariApi = {
    // Get authenticated user's Udhari records (with optional filters)
    getRecords: (params = {}) => api.get('/udhari', { params }),

    // Get a single Udhari record with payment history
    getRecord: (id) => api.get(`/udhari/${id}`),

    // Create a new Udhari record
    createRecord: (data) => api.post('/udhari', data),

    // Update a Udhari record
    updateRecord: (id, data) => api.put(`/udhari/${id}`, data),

    // Delete a Udhari record
    deleteRecord: (id) => api.delete(`/udhari/${id}`),

    // Record a payment / repayment against a Udhari record
    recordPayment: (id, data) => api.post(`/udhari/${id}/payments`, data),

    // Get Udhari-specific analytics
    getAnalytics: (params = {}) => api.get('/udhari/analytics', { params })
};

export default udhariApi;
