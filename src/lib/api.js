import axios from 'axios';
import { OfflineStore } from './store';

// Configuration
const PRIMARY_URL = 'https://prospine.in/hisabkitab/server/v1';
const FALLBACK_URL = 'https://sumit11.serv00.net/hisabkitab/server/v1';

const apiClient = axios.create({
    baseURL: PRIMARY_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});


// Request Interceptor to add Token
apiClient.interceptors.request.use(async (config) => {
    const token = OfflineStore.getToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Response Interceptor for Error Handling and Fallback
apiClient.interceptors.response.use(
    (response) => response,
    async (error) => {
        // If it's our custom offline error or any error without config, just reject
        if (!error.config) {
            return Promise.reject(error);
        }

        const originalRequest = error.config;

        // Check if we should retry with fallback
        // Retry on network errors or 5xx server errors, but only once
        if (
            !originalRequest._retry &&
            (error.message === 'Network Error' || (error.response && error.response.status >= 500) || (error.code === 'ERR_NETWORK'))
        ) {
            originalRequest._retry = true;
            console.log(`Primary server failed. Switching to fallback: ${FALLBACK_URL}`);

            // Switch baseURL to fallback
            apiClient.defaults.baseURL = FALLBACK_URL;
            originalRequest.baseURL = FALLBACK_URL;

            return apiClient(originalRequest);
        }

        const { response } = error;
        if (response && response.status === 401) {
            // Token expired or invalid
            OfflineStore.removeToken();
            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export const api = {
    get: (url, params) => apiClient.get(url, { params }),
    post: (url, data) => apiClient.post(url, data),
    put: (url, data) => apiClient.put(url, data),
    delete: (url) => apiClient.delete(url),
};

export const endpoints = {
    login: (credentials) => api.post('/auth.php?action=login', credentials),
    register: (data) => api.post('/auth.php?action=register', data),
    getTransactions: () => api.get('/transactions.php'),
    getMembers: () => api.get('/group.php'),
    getClients: () => api.get('/clients.php'),
    addClient: (data) => api.post('/clients.php', data),
    getClient: (id) => api.get(`/client_details.php?id=${id}`),
    updateClient: (id, data) => api.put(`/client_details.php?id=${id}`, data),
    deleteClient: (id) => api.delete(`/client_details.php?id=${id}`),
    getChats: () => api.get('/chats.php'),
    createChat: (data) => api.post('/chats.php', data),
    getChatDetails: (id) => api.get(`/chat_details.php?id=${id}`),
    addTransaction: (data) => api.post('/transactions.php', data),
    deleteTransaction: (id) => api.delete(`/transactions.php?id=${id}`),

    // Chat Management
    updateChat: (id, data) => api.put(`/chat_details.php?id=${id}`, data),
    deleteChat: (id) => api.delete(`/chats.php?id=${id}`),
    disconnectChat: (data) => api.post('/disconnect_chat.php', data),

    // Permissions & OTP
    updatePermission: (data) => api.post('/update_permission.php', data),
    generateOtp: (data) => api.post('/generate_otp.php', data),
    fetchOtpStatus: (connectionId) => api.get(`/fetch_otp_status.php?connection_id=${connectionId}`),
    joinChat: (data) => api.post('/join_chat.php', data),

    // Notifications
    getNotifications: () => api.get('/notifications.php'),
    markNotificationsRead: (id = null) => api.put('/notifications.php', { id }),
    deleteNotification: (id = null) => api.delete(id ? `/notifications.php?id=${id}` : '/notifications.php'),

    // Settings
    changePassword: (data) => api.post('/change_password.php', data),
    updateProfile: (data) => api.post('/update_profile.php', data),

    // Admin - User Management
    getUsers: () => api.get('/users.php'),
    getUserDetails: (id) => api.get(`/user_details.php?id=${id}`),

    // Groups
    getGroups: () => api.get('/groups.php'),
    createGroup: (data) => api.post('/groups.php', data),
    deleteGroup: (id) => api.delete(`/groups.php?id=${id}`),
    getGroupInvite: (groupId) => api.get(`/group_invite.php?group_id=${groupId}`),
    generateGroupInvite: (data) => api.post('/group_invite.php?action=generate', data),
    regenerateGroupInvite: (data) => api.post('/group_invite.php?action=regenerate', data),
    joinGroup: (data) => api.post('/group_invite.php?action=join', data),
    getGroupDetails: (id) => api.get(`/group_details.php?id=${id}`),
    addGroupTransaction: (data) => api.post('/group_transaction.php', data),
    deleteGroupTransaction: (id) => api.delete(`/group_transaction.php?id=${id}`),
    getGroupBalance: (groupId) => api.get(`/group_balance.php?group_id=${groupId}`),
    addGuestMember: (data) => api.post('/group_guest.php', data),

    // Wallet
    getWalletBalance: () => api.get('/wallet.php'),
    initializeWallet: (data) => api.post('/wallet.php', data),
    getWalletTransactions: (params) => api.get('/wallet.php', params),
    addWalletTransaction: (data) => api.post('/wallet.php', data),
    deleteWalletTransaction: (id) => api.delete(`/wallet.php?id=${id}`),

    // Budgets & Goals
    getBudgets: () => api.get('/wallet_budgets.php?path=budgets'),
    setBudget: (data) => api.post('/wallet_budgets.php?path=budgets', data),
    deleteBudget: (category) => api.delete(`/wallet_budgets.php?path=budgets&category=${encodeURIComponent(category)}`),
    
    
    getGoals: () => api.get('/wallet_budgets.php?path=goals'),
    createGoal: (data) => api.post('/wallet_budgets.php?path=goals', data),
    updateGoal: (data) => api.put('/wallet_budgets.php?path=goals', data),
    deleteGoal: (id) => api.delete(`/wallet_budgets.php?path=goals&id=${id}`),

    // Global Analytics
    getGlobalAnalytics: () => api.get('/global_analytics.php'),
    getIncomeAnalytics: () => api.get('/analytics_income.php'),
    getExpenseAnalytics: () => api.get('/analytics_expenses.php'),
    getDebtAnalytics: () => api.get('/analytics_debts.php'),
};
