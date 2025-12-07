import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
    TrendingUp, TrendingDown, DollarSign, ArrowRight, Zap,
    ArrowUpRight, ArrowDownRight, Users, Wallet, Activity
} from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import BottomDock from '../components/BottomDock';
import toast from 'react-hot-toast';

export default function GlobalAnalytics() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);

    useEffect(() => {
        const user = OfflineStore.getUser();
        if (!user) {
            navigate('/login');
            return;
        }
        fetchAnalytics();
    }, []);

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            const { data: analyticsData } = await endpoints.getGlobalAnalytics();
            setData(analyticsData);
        } catch (error) {
            console.error("Failed to load analytics", error);
            toast.error("Failed to load analytics");
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount) => {
        return `₹${parseFloat(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    const { summary } = data;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-32">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-2xl mx-auto px-4 py-4">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics Hub</h1>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Deep insights into your finances</p>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
                {/* Net Worth Hero Card */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-3xl p-8 text-white shadow-2xl shadow-purple-500/30 relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl"></div>
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-black/10 rounded-full -ml-16 -mb-16 blur-2xl"></div>
                    
                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-3 opacity-90">
                            <Zap className="w-5 h-5" />
                            <p className="text-sm font-medium">Net Worth</p>
                        </div>
                        <p className="text-5xl font-bold mb-6">{formatCurrency(summary.net_worth)}</p>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
                                <div className="flex items-center gap-2 mb-2">
                                    <ArrowUpRight className="w-4 h-4 text-green-300" />
                                    <p className="text-xs opacity-80">Income</p>
                                </div>
                                <p className="text-xl font-bold">{formatCurrency(summary.total_income)}</p>
                            </div>
                            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
                                <div className="flex items-center gap-2 mb-2">
                                    <ArrowDownRight className="w-4 h-4 text-red-300" />
                                    <p className="text-xs opacity-80">Expenses</p>
                                </div>
                                <p className="text-xl font-bold">{formatCurrency(summary.total_expenses)}</p>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Deep Link Cards */}
                <div className="space-y-4">
                    {/* Income Analytics Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        onClick={() => navigate('/analytics/income')}
                        className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 cursor-pointer hover:shadow-lg transition-all group"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl">
                                    <TrendingUp className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Income Analytics</h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Detailed income breakdown</p>
                                </div>
                            </div>
                            <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                        </div>
                        <div className="flex items-end justify-between">
                            <div>
                                <p className="text-3xl font-bold text-green-600 dark:text-green-400">{formatCurrency(summary.total_income)}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Total earned</p>
                            </div>
                            <div className="text-right">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">{summary.total_transactions}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">transactions</p>
                            </div>
                        </div>
                    </motion.div>

                    {/* Expense Analytics Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        onClick={() => navigate('/analytics/expenses')}
                        className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 cursor-pointer hover:shadow-lg transition-all group"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-gradient-to-br from-red-500 to-rose-600 rounded-2xl">
                                    <TrendingDown className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Expense Analytics</h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Spending habits & trends</p>
                                </div>
                            </div>
                            <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                        </div>
                        <div className="flex items-end justify-between">
                            <div>
                                <p className="text-3xl font-bold text-red-600 dark:text-red-400">{formatCurrency(summary.total_expenses)}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Total spent</p>
                            </div>
                            <div className="text-right">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">{summary.total_transactions}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">transactions</p>
                            </div>
                        </div>
                    </motion.div>

                    {/* Debt Analytics Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        onClick={() => navigate('/analytics/debts')}
                        className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 cursor-pointer hover:shadow-lg transition-all group"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-gradient-to-br from-orange-500 to-amber-600 rounded-2xl">
                                    <Users className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Debt Analytics</h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Who owes whom & trends</p>
                                </div>
                            </div>
                            <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">You'll receive</p>
                                <p className="text-xl font-bold text-green-600 dark:text-green-400">{formatCurrency(summary.total_owed_to_me || 0)}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">You need to pay</p>
                                <p className="text-xl font-bold text-red-600 dark:text-red-400">{formatCurrency(summary.total_i_owe || 0)}</p>
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-2 gap-4">
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700"
                    >
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                                <Wallet className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Wallet</p>
                        </div>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(data.wallet.balance)}</p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.45 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700"
                    >
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                                <Activity className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                            </div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Groups</p>
                        </div>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{data.groups.total_groups}</p>
                    </motion.div>
                </div>
            </main>

            <BottomDock />
        </div>
    );
}
