import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Wallet as WalletIcon, TrendingUp, TrendingDown, Plus, X, Calendar, Trash2, BarChart3, Target,
    Users, Briefcase, GraduationCap, Gift, DollarSign,
    UtensilsCrossed, Car, Home, BookOpen, Gamepad2, ShoppingBag, 
    Heart, Smartphone, Shirt, Coins, Edit2
} from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import BottomDock from '../components/BottomDock';

const INCOME_CATEGORIES = [
    { id: 'family', name: 'Family Support', icon: Users },
    { id: 'job', name: 'Part-time Job', icon: Briefcase },
    { id: 'scholarship', name: 'Scholarship', icon: GraduationCap },
    { id: 'gift', name: 'Gift', icon: Gift },
    { id: 'other_income', name: 'Other Income', icon: DollarSign },
];

const EXPENSE_CATEGORIES = [
    { id: 'food', name: 'Food & Dining', icon: UtensilsCrossed },
    { id: 'travel', name: 'Travel & Transport', icon: Car },
    { id: 'rent', name: 'Rent & Utilities', icon: Home },
    { id: 'education', name: 'Education & Books', icon: BookOpen },
    { id: 'entertainment', name: 'Entertainment', icon: Gamepad2 },
    { id: 'shopping', name: 'Shopping', icon: ShoppingBag },
    { id: 'health', name: 'Health & Medical', icon: Heart },
    { id: 'phone', name: 'Phone & Internet', icon: Smartphone },
    { id: 'clothing', name: 'Clothing', icon: Shirt },
    { id: 'other', name: 'Others', icon: Coins },
];

export default function WalletPage() {
    const navigate = useNavigate();
    const [balance, setBalance] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [chatBalances, setChatBalances] = useState({ youllGet: 0, youllGive: 0, chatsCount: 0 });
    const [chats, setChats] = useState([]); // Store full list of chats
    const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
    const [isInitialBalanceModalOpen, setIsInitialBalanceModalOpen] = useState(false);
    const [initialBalanceAmount, setInitialBalanceAmount] = useState('');
    const [transactionType, setTransactionType] = useState('expense');
    const [transactionData, setTransactionData] = useState({
        amount: '',
        category: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
        chatId: '' // For linking to chat
    });
    const [deleteConfirmation, setDeleteConfirmation] = useState({ isOpen: false, id: null });
    
    // Pagination
    const [offset, setOffset] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const LIMIT = 20;

    useEffect(() => {
        fetchWalletData();
        fetchChatBalances();
    }, []);

    const fetchChatBalances = async () => {
        try {
            const response = await endpoints.getChats();
            
            // Handle different response structures
            let chatsList = [];
            if (Array.isArray(response.data)) {
                chatsList = response.data;
            } else if (response.data && Array.isArray(response.data.chats)) {
                chatsList = response.data.chats;
            } else if (response.data && typeof response.data === 'object') {
                // If it's an object, convert to array
                chatsList = Object.values(response.data);
            }
            
            setChats(chatsList); // Store for dropdown

            let youllGet = 0;
            let youllGive = 0;
            
            chatsList.forEach(chat => {
                const balance = parseFloat(chat.balance || 0);
                if (balance > 0) {
                    youllGet += balance;
                } else if (balance < 0) {
                    youllGive += Math.abs(balance);
                }
            });
            
            setChatBalances({
                youllGet,
                youllGive,
                chatsCount: chatsList.length
            });
        } catch (error) {
            console.error('Failed to fetch chat balances', error);
            // Set empty state on error
            setChatBalances({ youllGet: 0, youllGive: 0, chatsCount: 0 });
            setChats([]);
        }
    };

    const fetchWalletData = async (isLoadMore = false) => {
        // Load from cache first for instant UI (only on initial load)
        const cachedBalance = OfflineStore.getWalletBalance();
        const cachedTransactions = OfflineStore.getWalletTransactions();

        if (!isLoadMore && cachedBalance && cachedTransactions && transactions.length === 0) {
            setBalance(cachedBalance);
            setTransactions(cachedTransactions);
            setLoading(false);
        }

        try {
            const currentOffset = isLoadMore ? offset : 0;

            const [balanceRes, transactionsRes] = await Promise.all([
                endpoints.getWalletBalance(),
                endpoints.getWalletTransactions({ limit: LIMIT, offset: currentOffset })
            ]);
            
            const serverBalance = balanceRes.data;
            const newTransactions = transactionsRes.data.transactions || [];
            
            setBalance(serverBalance);
            
            if (isLoadMore) {
                setTransactions(prev => [...prev, ...newTransactions]);
                setOffset(prev => prev + LIMIT);
            } else {
                setTransactions(newTransactions);
                setOffset(LIMIT);
            }
            
            setHasMore(newTransactions.length === LIMIT);
            
            // Cache for offline use (only initial load)
            if (!isLoadMore) {
                OfflineStore.setWalletBalance(serverBalance);
                OfflineStore.setWalletTransactions(newTransactions);
            }

            // Show initial balance modal if balance is 0 and no transactions
            if (!isLoadMore && serverBalance.current_balance === 0 && serverBalance.initial_balance === 0 && newTransactions.length === 0) {
                setIsInitialBalanceModalOpen(true);
            }
        } catch (error) {
            console.error('Failed to load wallet data', error);
            // If offline and we have cache, that's okay
            if (!cachedBalance) {
                toast.error('Failed to load wallet data');
            } else {
                toast('Using offline data', { icon: '📴' });
            }
        } finally {
            setLoading(false);
        }
    };

    const openTransactionModal = (type) => {
        setTransactionType(type);
        setTransactionData({
            amount: '',
            category: '',
            description: '',
            date: new Date().toISOString().split('T')[0],
            chatId: ''
        });
        setIsTransactionModalOpen(true);
    };

    const handleSetInitialBalance = async (e) => {
        e.preventDefault();
        
        const amount = parseFloat(initialBalanceAmount);
        if (isNaN(amount) || amount < 0) {
            toast.error('Please enter a valid amount');
            return;
        }

        try {
            await endpoints.initializeWallet({ initial_balance: amount });
            setIsInitialBalanceModalOpen(false);
            setInitialBalanceAmount('');
            fetchWalletData();
            toast.success('Initial balance set successfully!');
        } catch (error) {
            console.error('Failed to set initial balance', error);
            toast.error('Failed to set initial balance');
        }
    };

    const handleAddTransaction = async (e) => {
        e.preventDefault();
        
        if (!transactionData.amount || !transactionData.category) {
            toast.error('Please fill in all required fields');
            return;
        }

        const amount = parseFloat(transactionData.amount);
        if (isNaN(amount) || amount <= 0) {
            toast.error('Please enter a valid amount');
            return;
        }

        try {
            // 1. Add to Wallet
            await endpoints.addWalletTransaction({
                amount: amount,
                type: transactionType,
                category: transactionData.category,
                description: transactionData.description,
                transaction_date: transactionData.date
            });

            // 2. Add to Chat (if selected)
            if (transactionData.chatId) {
                // Map Wallet Type to Chat Type
                // Wallet Income -> Chat Credit (You Got)
                // Wallet Expense -> Chat Debit (You Gave)
                const chatType = transactionType === 'income' ? 'credit' : 'debit';
                
                await endpoints.addTransaction({
                    chat_id: transactionData.chatId,
                    amount: amount,
                    transaction_type: chatType,
                    description: transactionData.description || transactionData.category,
                    transaction_date: transactionData.date,
                    user_id: OfflineStore.getUser()?.id
                });
                
                toast.success('Added to Wallet & Chat!');
                fetchChatBalances(); // Refresh chat balances
            } else {
                toast.success('Transaction added successfully!');
            }

            setIsTransactionModalOpen(false);
            fetchWalletData();
        } catch (error) {
            console.error('Failed to add transaction', error);
            toast.error('Failed to add transaction');
        }
    };

    const confirmDelete = async () => {
        try {
            await endpoints.deleteWalletTransaction(deleteConfirmation.id);
            setDeleteConfirmation({ isOpen: false, id: null });
            fetchWalletData();
            toast.success('Transaction deleted');
        } catch (error) {
            console.error('Failed to delete transaction', error);
            toast.error('Failed to delete transaction');
        }
    };

    const getCategoryIcon = (category, type) => {
        const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        const found = categories.find(c => c.id === category || c.name === category);
        return found ? found.icon : Coins;
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-32">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30 pt-safe">
                <div className="max-w-md mx-auto px-4 py-4 flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">My Wallet</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Track your income and expenses</p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => navigate('/wallet/budget-goals')}
                            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                            title="Budget & Goals"
                        >
                            <Target className="w-6 h-6 text-gray-700 dark:text-gray-300" />
                        </button>
                        <button
                            onClick={() => navigate('/wallet/analytics')}
                            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                            title="View Analytics"
                        >
                            <BarChart3 className="w-6 h-6 text-gray-700 dark:text-gray-300" />
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-md mx-auto px-4 py-6 space-y-6">
                {/* Balance Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-primary to-blue-600 rounded-3xl p-6 text-white shadow-xl"
                >
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <WalletIcon className="w-5 h-5" />
                            <span className="text-sm opacity-90">Current Balance</span>
                        </div>
                        <button 
                            onClick={() => {
                                setInitialBalanceAmount(balance?.initial_balance?.toString() || '');
                                setIsInitialBalanceModalOpen(true);
                            }}
                            className="p-1.5 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                            title="Edit Initial Balance"
                        >
                            <Edit2 className="w-4 h-4" />
                        </button>
                    </div>
                    <h2 className="text-4xl font-bold mb-4">
                        ₹{balance?.current_balance?.toLocaleString() || '0.00'}
                    </h2>
                    
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/20">
                        <div>
                            <p className="text-xs opacity-75">This Month Income</p>
                            <p className="text-lg font-semibold text-green-200">
                                +₹{balance?.month_income?.toLocaleString() || '0'}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs opacity-75">This Month Expense</p>
                            <p className="text-lg font-semibold text-red-200">
                                -₹{balance?.month_expense?.toLocaleString() || '0'}
                            </p>
                        </div>
                    </div>
                </motion.div>



                {/* Quick Actions */}
                <div className="grid grid-cols-2 gap-4">
                    <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => openTransactionModal('income')}
                        className="bg-green-600 text-white p-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 font-semibold"
                    >
                        <TrendingUp className="w-5 h-5" />
                        Add Income
                    </motion.button>
                    <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => openTransactionModal('expense')}
                        className="bg-red-600 text-white p-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 font-semibold"
                    >
                        <TrendingDown className="w-5 h-5" />
                        Add Expense
                    </motion.button>
                </div>

                {/* Recent Transactions */}
                <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Recent Transactions</h3>
                    <div className="space-y-3">
                        {transactions.length === 0 ? (
                            <div className="text-center py-10 text-gray-500">
                                <WalletIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                <p>No transactions yet</p>
                                <p className="text-sm mt-2">Start by adding your first transaction</p>
                            </div>
                        ) : (
                            transactions.map((txn) => (
                                <motion.div
                                    key={txn.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 group"
                                >
                                    <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                                        {(() => {
                                            const IconComponent = getCategoryIcon(txn.category, txn.type);
                                            return <IconComponent className={`w-6 h-6 ${txn.type === 'income' ? 'text-green-600' : 'text-red-600'}`} />;
                                        })()}
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-semibold text-gray-900 dark:text-white">{txn.category}</h4>
                                        {txn.description && (
                                            <p className="text-sm text-gray-500 dark:text-gray-400">{txn.description}</p>
                                        )}
                                        <p className="text-xs text-gray-400 mt-1">
                                            {new Date(txn.transaction_date).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div className="text-right flex items-center gap-2">
                                        <span className={`text-lg font-bold ${txn.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                            {txn.type === 'income' ? '+' : '-'}₹{parseFloat(txn.amount).toLocaleString()}
                                        </span>
                                        <button
                                            onClick={() => setDeleteConfirmation({ isOpen: true, id: txn.id })}
                                            className="p-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </motion.div>
                            ))
                        )}
                    </div>
                    {hasMore && transactions.length > 0 && (
                        <button
                            onClick={() => fetchWalletData(true)}
                            className="w-full py-3 mt-4 text-primary font-medium hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
                        >
                            Load More
                        </button>
                    )}
                </div>
            </main>

            {/* Add Transaction Modal */}
            <AnimatePresence>
                {isTransactionModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, y: 100 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 100 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl"
                        >
                            <div className="flex justify-between items-center mb-4">
                                <h2 className={`text-xl font-bold ${transactionType === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                    Add {transactionType === 'income' ? 'Income' : 'Expense'}
                                </h2>
                                <button onClick={() => setIsTransactionModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <form onSubmit={handleAddTransaction} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Amount *</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            required
                                            autoFocus
                                            value={transactionData.amount}
                                            onChange={(e) => setTransactionData({ ...transactionData, amount: e.target.value })}
                                            className="w-full pl-8 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-lg font-bold text-gray-900 dark:text-white"
                                            placeholder="0.00"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Category *</label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {(transactionType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((cat) => (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => setTransactionData({ ...transactionData, category: cat.name })}
                                                className={`p-3 rounded-xl border-2 transition-all ${
                                                    transactionData.category === cat.name
                                                        ? 'border-primary bg-primary/10'
                                                        : 'border-gray-200 dark:border-gray-700 hover:border-primary/50'
                                                }`}
                                            >
                                                <cat.icon className="w-6 h-6 mx-auto mb-1 text-gray-600 dark:text-gray-400" />
                                                <div className="text-[10px] font-medium text-gray-600 dark:text-gray-400 leading-tight">
                                                    {cat.name.split(' ')[0]}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
                                    <div className="relative">
                                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <input
                                            type="date"
                                            required
                                            value={transactionData.date}
                                            onChange={(e) => setTransactionData({ ...transactionData, date: e.target.value })}
                                            className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Link to Chat (Optional)</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">
                                            <Users className="w-5 h-5" />
                                        </span>
                                        <select
                                            value={transactionData.chatId}
                                            onChange={(e) => setTransactionData({ ...transactionData, chatId: e.target.value })}
                                            className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white appearance-none"
                                        >
                                            <option value="">None</option>
                                            {chats.map(chat => (
                                                <option key={chat.chat_id} value={chat.chat_id}>
                                                    {chat.chat_name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                        {transactionType === 'income' 
                                            ? 'Will also add as "Credit" in chat' 
                                            : 'Will also add as "Debit" in chat'}
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description (Optional)</label>
                                    <input
                                        type="text"
                                        value={transactionData.description}
                                        onChange={(e) => setTransactionData({ ...transactionData, description: e.target.value })}
                                        className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                        placeholder="What was this for?"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className={`w-full py-3 text-white rounded-xl font-bold shadow-lg transition-all ${
                                        transactionType === 'income'
                                            ? 'bg-green-600 hover:bg-green-700'
                                            : 'bg-red-600 hover:bg-red-700'
                                    }`}
                                >
                                    Add {transactionType === 'income' ? 'Income' : 'Expense'}
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Delete Confirmation Modal */}
            <AnimatePresence>
                {deleteConfirmation.isOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl text-center"
                        >
                            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
                            </div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete Transaction?</h2>
                            <p className="text-gray-500 dark:text-gray-400 mb-6">
                                This action cannot be undone. Your balance will be updated accordingly.
                            </p>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setDeleteConfirmation({ isOpen: false, id: null })}
                                    className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmDelete}
                                    className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold shadow-lg shadow-red-500/30"
                                >
                                    Delete
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Initial Balance Modal */}
            <AnimatePresence>
                {isInitialBalanceModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl"
                        >
                            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                <WalletIcon className="w-6 h-6 text-primary" />
                            </div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 text-center">Welcome to Wallet!</h2>
                            <p className="text-gray-500 dark:text-gray-400 mb-6 text-center">
                                Set your starting balance to begin tracking your finances.
                            </p>

                            <form onSubmit={handleSetInitialBalance} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Starting Balance</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            required
                                            autoFocus
                                            value={initialBalanceAmount}
                                            onChange={(e) => setInitialBalanceAmount(e.target.value)}
                                            className="w-full pl-8 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-lg font-bold text-gray-900 dark:text-white"
                                            placeholder="0.00"
                                        />
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                                        This could be money from family, savings, or any amount you currently have.
                                    </p>
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsInitialBalanceModalOpen(false);
                                            setInitialBalanceAmount('0');
                                            handleSetInitialBalance({ preventDefault: () => {} });
                                        }}
                                        className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium"
                                    >
                                        Skip
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/30"
                                    >
                                        Set Balance
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <BottomDock />
        </div>
    );
}
