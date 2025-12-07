// Simple offline-first store using localStorage
// In production, this would be replaced by SQLite (tauri-plugin-sql)

const STORAGE_KEYS = {
    TOKEN: 'auth_token',
    USER: 'user_data',
    OFFLINE_QUEUE: 'offline_queue',
    TRANSACTIONS: 'local_transactions',
    MEMBERS: 'local_members'
};

export const OfflineStore = {
    getToken: () => localStorage.getItem(STORAGE_KEYS.TOKEN),
    setToken: (token) => localStorage.setItem(STORAGE_KEYS.TOKEN, token),
    removeToken: () => localStorage.removeItem(STORAGE_KEYS.TOKEN),

    getUser: () => JSON.parse(localStorage.getItem(STORAGE_KEYS.USER) || 'null'),
    setUser: (user) => localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user)),

    // Queue actions when offline
    queueAction: (action) => {
        const queue = JSON.parse(localStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE) || '[]');
        queue.push({ ...action, timestamp: Date.now() });
        localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(queue));
    },

    getQueue: () => JSON.parse(localStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE) || '[]'),
    clearQueue: () => localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, '[]'),

    // Local cache for instant UI
    getTransactions: () => JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS) || '[]'),
    saveTransaction: (transaction) => {
        const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS) || '[]');
        list.unshift(transaction); // Add to top
        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(list));
    },

    // Mock Data Seeder (for development)
    seedMockData: () => {
        if (!localStorage.getItem(STORAGE_KEYS.MEMBERS)) {
            const members = [
                { id: 1, name: 'You', email: 'you@example.com' },
                { id: 2, name: 'Sumit', email: 'sumit@example.com' },
                { id: 3, name: 'Rahul', email: 'rahul@example.com' },
                { id: 4, name: 'Priya', email: 'priya@example.com' },
            ];
            localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));
        }
    },

    // Wallet Storage
    getWalletBalance: () => JSON.parse(localStorage.getItem('wallet_balance') || 'null'),
    setWalletBalance: (balance) => localStorage.setItem('wallet_balance', JSON.stringify(balance)),
    
    getWalletTransactions: () => JSON.parse(localStorage.getItem('wallet_transactions') || '[]'),
    setWalletTransactions: (transactions) => localStorage.setItem('wallet_transactions', JSON.stringify(transactions)),
    
    addWalletTransaction: (transaction) => {
        const transactions = JSON.parse(localStorage.getItem('wallet_transactions') || '[]');
        transactions.unshift({ ...transaction, synced: false, local_id: Date.now() });
        localStorage.setItem('wallet_transactions', JSON.stringify(transactions));
        return transactions[0];
    },
    
    removeWalletTransaction: (id) => {
        const transactions = JSON.parse(localStorage.getItem('wallet_transactions') || '[]');
        const filtered = transactions.filter(t => t.id !== id && t.local_id !== id);
        localStorage.setItem('wallet_transactions', JSON.stringify(filtered));
    },

    getMembers: () => JSON.parse(localStorage.getItem(STORAGE_KEYS.MEMBERS) || '[]')
};
