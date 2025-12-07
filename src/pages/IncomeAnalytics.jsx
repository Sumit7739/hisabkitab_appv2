import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, TrendingUp, DollarSign, Calendar, PieChart as PieChartIcon, BarChart3, Activity } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import toast from 'react-hot-toast';

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#f97316'];

export default function IncomeAnalytics() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);

    useEffect(() => {
        const user = OfflineStore.getUser();
        if (!user) {
            navigate('/login');
            return;
        }
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const { data: analyticsData } = await endpoints.getIncomeAnalytics();
            setData(analyticsData);
        } catch (error) {
            console.error("Failed to load income analytics", error);
            toast.error("Failed to load income analytics");
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount) => {
        return `₹${parseFloat(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    const { summary, daily_income, category_breakdown, recent_transactions } = data;

    // Prepare data for charts - use actual daily data
    const lineChartData = daily_income.map(d => ({
        day: d.day_label,
        income: parseFloat(d.total),
        count: parseInt(d.count)
    }));

    const pieChartData = category_breakdown.slice(0, 6).map(cat => ({
        name: cat.category,
        value: parseFloat(cat.total)
    }));

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate('/analytics')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Income Analytics</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Comprehensive income breakdown</p>
                    </div>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
                {/* Summary Card - Single Gradient */}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-gradient-to-br from-green-500 via-emerald-600 to-teal-600 rounded-3xl p-6 shadow-lg">
                    {/* Main Total */}
                    <div className="mb-6">
                        <div className="flex items-center gap-2 mb-2 opacity-90">
                            <DollarSign className="w-5 h-5 text-gray-900 dark:text-white" />
                            <p className="text-sm font-medium text-gray-900 dark:text-white">Total Income</p>
                        </div>
                        <p className="text-5xl font-bold mb-1 text-gray-900 dark:text-white">{formatCurrency(summary.total_income)}</p>
                        <p className="text-sm text-gray-800 dark:text-gray-100">{summary.transaction_count} transactions this month</p>
                    </div>

                    {/* Breakdown */}
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-800/20 dark:border-white/20">
                        <div>
                            <p className="text-xs text-gray-700 dark:text-gray-200 mb-1">Wallet Income</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(summary.wallet_income)}</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-700 dark:text-gray-200 mb-1">Chat Credits</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(summary.chat_credits)}</p>
                        </div>
                    </div>
                </motion.div>

                {/* AREA CHART - Daily Income Trend */}
                {lineChartData.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
                                <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900 dark:text-white text-lg">Daily Income Trend (This Month)</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Track your income day by day</p>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <AreaChart data={lineChartData}>
                                <defs>
                                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="day" stroke="#6b7280" style={{ fontSize: '12px' }} />
                                <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} tickFormatter={(value) => `₹${(value/1000).toFixed(0)}k`} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '12px' }}
                                    formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, 'Income']}
                                />
                                <Area type="monotone" dataKey="income" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorIncome)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </motion.div>
                )}

                {/* PIE CHART - Income Distribution */}
                {pieChartData.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                                <PieChartIcon className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900 dark:text-white text-lg">Income Distribution</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Top income categories</p>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={pieChartData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {pieChartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value) => formatCurrency(value)} />
                            </PieChart>
                        </ResponsiveContainer>
                    </motion.div>
                )}

                {/* BAR CHART - Category Breakdown */}
                {category_breakdown && category_breakdown.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                                <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900 dark:text-white text-lg">Income by Category</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Detailed breakdown</p>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={category_breakdown.slice(0, 8)}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="category" stroke="#6b7280" style={{ fontSize: '12px' }} />
                                <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} tickFormatter={(value) => `₹${(value/1000).toFixed(0)}k`} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '12px' }}
                                    formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, 'Amount']}
                                />
                                <Bar dataKey="total" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                        {/* Detailed Numbers */}
                        <div className="mt-6 space-y-2">
                            {category_breakdown.slice(0, 5).map((cat, idx) => (
                                <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                                    <div>
                                        <p className="text-sm font-bold text-gray-900 dark:text-white">{cat.category}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{cat.count} transactions</p>
                                    </div>
                                    <p className="text-lg font-bold text-green-600 dark:text-green-400">{formatCurrency(cat.total)}</p>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}

                {/* LINE CHART - Transaction Volume */}
                {lineChartData.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-cyan-100 dark:bg-cyan-900/30 rounded-xl">
                                <Calendar className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900 dark:text-white text-lg">Transaction Volume</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Number of income transactions per day</p>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={250}>
                            <LineChart data={lineChartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="day" stroke="#6b7280" style={{ fontSize: '12px' }} />
                                <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '12px' }}
                                    formatter={(value) => [value, 'Transactions']}
                                />
                                <Line type="monotone" dataKey="count" stroke="#06b6d4" strokeWidth={3} dot={{ fill: '#06b6d4', r: 5 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </motion.div>
                )}

                {/* Recent Transactions List */}
                {recent_transactions && recent_transactions.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-xl">
                                <Activity className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                            </div>
                            <h2 className="font-bold text-gray-900 dark:text-white text-lg">Recent Income</h2>
                        </div>
                        <div className="space-y-2">
                            {recent_transactions.slice(0, 10).map((txn, idx) => (
                                <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                                    <div>
                                        <p className="text-sm font-medium text-gray-900 dark:text-white">{txn.source}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{txn.category}</p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            {new Date(txn.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </p>
                                    </div>
                                    <p className="text-sm font-bold text-green-600 dark:text-green-400">+{formatCurrency(txn.amount)}</p>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </main>
        </div>
    );
}
