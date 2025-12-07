import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Mail, Phone, Calendar, TrendingUp, Activity, MessageSquare, DollarSign, Bell } from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import BottomDock from '../components/BottomDock';
import toast from 'react-hot-toast';

export default function UserActivity() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const currentUser = OfflineStore.getUser();
        if (!currentUser || currentUser.role !== 'admin') {
            navigate('/dashboard');
            return;
        }
        fetchUserDetails();
    }, [id, navigate]);

    const fetchUserDetails = async () => {
        setLoading(true);
        try {
            const { data } = await endpoints.getUserDetails(id);
            setUserData(data);
        } catch (error) {
            console.error("Failed to fetch user details", error);
            toast.error("Failed to load user details");
            navigate('/admin/users');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatCurrency = (amount) => {
        return `₹${parseFloat(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    const { user, chats, recent_transactions, summary } = userData;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-32">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate('/admin/users')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                    </button>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">User Activity</h1>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
                {/* User Profile Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-500/20 relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/10 rounded-full -ml-10 -mb-10 blur-xl"></div>

                    <div className="relative z-10">
                        <div className="flex items-center gap-6 mb-6">
                            <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center text-3xl font-bold border border-white/30">
                                {user.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold">{user.name}</h2>
                                <div className="flex items-center gap-2 mt-1 text-indigo-100">
                                    {user.is_guest == 1 ? (
                                        <div className="flex items-center gap-1">
                                            <User className="w-4 h-4" />
                                            <span className="text-sm">Guest User</span>
                                        </div>
                                    ) : (
                                        <>
                                            {user.email && (
                                                <div className="flex items-center gap-1">
                                                    <Mail className="w-4 h-4" />
                                                    <span className="text-sm">{user.email}</span>
                                                </div>
                                            )}
                                            {user.phone && (
                                                <div className="flex items-center gap-1">
                                                    <Phone className="w-4 h-4" />
                                                    <span className="text-sm">{user.phone}</span>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                                <div className="mt-3 inline-flex px-3 py-1 bg-white/20 rounded-lg text-xs font-medium backdrop-blur-sm border border-white/10 capitalize">
                                    {user.role} Account
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/20">
                                <div className="flex items-center gap-2 text-indigo-100 text-xs mb-1">
                                    <Calendar className="w-3 h-3" />
                                    Joined
                                </div>
                                <div className="font-bold text-sm">{formatDate(user.created_at)}</div>
                            </div>
                            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/20">
                                <div className="flex items-center gap-2 text-indigo-100 text-xs mb-1">
                                    <Activity className="w-3 h-3" />
                                    Last Active
                                </div>
                                <div className="font-bold text-sm">{formatDate(user.updated_at)}</div>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Statistics Grid */}
                <div className="grid grid-cols-2 gap-4">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700"
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                                <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">Total Chats</div>
                        </div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">{summary.total_chats || 0}</div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 }}
                        className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700"
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                                <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">Transactions</div>
                        </div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">{summary.total_transactions || 0}</div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700"
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
                                <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">Total Credits</div>
                        </div>
                        <div className="text-xl font-bold text-green-600 dark:text-green-400">{formatCurrency(summary.total_credits)}</div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.25 }}
                        className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700"
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-xl">
                                <DollarSign className="w-5 h-5 text-red-600 dark:text-red-400" />
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">Total Debits</div>
                        </div>
                        <div className="text-xl font-bold text-red-600 dark:text-red-400">{formatCurrency(summary.total_debits)}</div>
                    </motion.div>
                </div>

                {/* Chats Section */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700"
                >
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Active Chats ({chats.length})</h3>
                    <div className="space-y-3">
                        {chats.length === 0 ? (
                            <div className="text-center py-6 text-gray-500 text-sm">No chats created yet</div>
                        ) : (
                            chats.map((chat) => (
                                <div key={chat.chat_id} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <div className="font-semibold text-gray-900 dark:text-white">{chat.chat_name}</div>
                                            {chat.phone_number && (
                                                <div className="text-xs text-gray-500 dark:text-gray-400">{chat.phone_number}</div>
                                            )}
                                        </div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                            {chat.transaction_count} transactions
                                        </div>
                                    </div>
                                    <div className="flex gap-4 text-xs">
                                        <div className="text-green-600 dark:text-green-400">
                                            Credits: {formatCurrency(chat.total_credits)}
                                        </div>
                                        <div className="text-red-600 dark:text-red-400">
                                            Debits: {formatCurrency(chat.total_debits)}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </motion.div>

                {/* Recent Transactions */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 }}
                    className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700"
                >
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Recent Transactions</h3>
                    <div className="space-y-2">
                        {recent_transactions.length === 0 ? (
                            <div className="text-center py-6 text-gray-500 text-sm">No transactions yet</div>
                        ) : (
                            recent_transactions.map((txn) => (
                                <div key={txn.transaction_id} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                                    <div>
                                        <div className="font-medium text-gray-900 dark:text-white text-sm">{txn.chat_name}</div>
                                        {txn.description && (
                                            <div className="text-xs text-gray-500 dark:text-gray-400">{txn.description}</div>
                                        )}
                                        <div className="text-xs text-gray-400 mt-1">{formatDate(txn.transaction_date)}</div>
                                    </div>
                                    <div className={`font-bold ${txn.transaction_type === 'credit' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                        {txn.transaction_type === 'credit' ? '+' : '-'}{formatCurrency(txn.amount)}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </motion.div>
            </main>

            <BottomDock />
        </div>
    );
}
