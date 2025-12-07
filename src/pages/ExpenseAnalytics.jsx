import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, TrendingDown, DollarSign, PieChart as PieChartIcon, BarChart3, Activity, TrendingUp } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart } from 'recharts';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import toast from 'react-hot-toast';

const COLORS = ['#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#14b8a4'];

export default function ExpenseAnalytics() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [expandedDays, setExpandedDays] = useState({});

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
            const { data: analyticsData } = await endpoints.getExpenseAnalytics();
            setData(analyticsData);
        } catch (error) {
            console.error("Failed to load expense analytics", error);
            toast.error("Failed to load expense analytics");
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount) => {
        return `₹${parseFloat(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const toggleDay = (dayIndex) => {
        setExpandedDays(prev => ({
            ...prev,
            [dayIndex]: !prev[dayIndex]
        }));
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    const { summary, daily_expenses, category_breakdown } = data;

    // Prepare chart data - use actual daily data
    const lineChartData = daily_expenses.map(d => ({
        day: d.day_label,
        expenses: parseFloat(d.total),
        count: parseInt(d.count)
    }));

    // Calculate average and identify spikes
    const avgExpense = lineChartData.reduce((sum, m) => sum + m.expenses, 0) / (lineChartData.length || 1);
    const dataWithSpikes = lineChartData.map(m => ({
        ...m,
        isSpike: m.expenses > avgExpense * 1.2,
        average: avgExpense
    }));

    const pieChartData = category_breakdown.slice(0, 7).map(cat => ({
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
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Expense Analytics</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Spending patterns & insights</p>
                    </div>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
                {/* Summary Card - Single Gradient */}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-gradient-to-br from-red-500 via-rose-600 to-pink-600 rounded-3xl p-6 shadow-lg">
                    {/* Main Total */}
                    <div className="mb-6">
                        <div className="flex items-center gap-2 mb-2 opacity-90">
                            <DollarSign className="w-5 h-5 text-gray-900 dark:text-white" />
                            <p className="text-sm font-medium text-gray-900 dark:text-white">Total Expenses</p>
                        </div>
                        <p className="text-5xl font-bold mb-1 text-gray-900 dark:text-white">{formatCurrency(summary.total_expenses)}</p>
                        <p className="text-sm text-gray-800 dark:text-gray-100">{summary.transaction_count} transactions this month</p>
                    </div>

                    {/* Breakdown */}
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-800/20 dark:border-white/20">
                        <div>
                            <p className="text-xs text-gray-700 dark:text-gray-200 mb-1">Avg/Transaction</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(summary.avg_per_transaction)}</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-700 dark:text-gray-200 mb-1">Avg/Day</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(summary.avg_per_day)}</p>
                        </div>
                    </div>
                </motion.div>

                {/* AREA CHART - Monthly Expense Trend with Spikes */}
                {dataWithSpikes.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-xl">
                                <TrendingDown className="w-5 h-5 text-red-600 dark:text-red-400" />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900 dark:text-white text-lg">Daily Spending Trend (This Month)</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Red dots indicate spending spikes (20% above average)</p>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <ComposedChart data={dataWithSpikes}>
                                <defs>
                                    <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="day" stroke="#6b7280" style={{ fontSize: '12px' }} />
                                <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} tickFormatter={(value) => `₹${(value/1000).toFixed(0)}k`} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '12px' }}
                                    formatter={(value, name) => {
                                        if (name === 'expenses') return [`₹${value.toLocaleString('en-IN')}`, 'Expenses'];
                                        if (name === 'average') return [`₹${value.toLocaleString('en-IN')}`, 'Average'];
                                        return [value, name];
                                    }}
                                />
                                <Area type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={3} fillOpacity={1} fill="url(#colorExpense)" />
                                <Line type="monotone" dataKey="average" stroke="#9ca3af" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                                <Line 
                                    type="monotone" 
                                    dataKey="expenses" 
                                    stroke="transparent" 
                                    dot={(props) => {
                                        const { cx, cy, payload } = props;
                                        if (payload.isSpike) {
                                            return <circle cx={cx} cy={cy} r={6} fill="#dc2626" stroke="#fff" strokeWidth={2} />;
                                        }
                                        return null;
                                    }}
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </motion.div>
                )}

                {/* Daily Expense Breakdown - PREMIUM DESIGN */}
                {daily_expenses && daily_expenses.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-xl">
                                <BarChart3 className="w-5 h-5 text-red-600 dark:text-red-400" />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900 dark:text-white text-lg">Recent Expenses</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Tap to view details</p>
                            </div>
                        </div>
                        <div className="space-y-3">
                            {daily_expenses.slice(0, 10).map((day, idx) => (
                                <div key={idx} className="border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden">
                                    {/* Day Header - Clickable */}
                                    <button
                                        onClick={() => toggleDay(idx)}
                                        className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                                                <p className="text-lg font-bold text-red-600 dark:text-red-400">{day.day_label.split(' ')[0]}</p>
                                            </div>
                                            <div className="text-left">
                                                <p className="text-sm font-semibold text-gray-900 dark:text-white">{day.day_label}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">{day.count} {day.count === 1 ? 'transaction' : 'transactions'}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <p className="text-lg font-bold text-red-600 dark:text-red-400">{formatCurrency(day.total)}</p>
                                            <motion.div
                                                animate={{ rotate: expandedDays[idx] ? 180 : 0 }}
                                                transition={{ duration: 0.2 }}
                                            >
                                                <TrendingDown className="w-4 h-4 text-gray-400" />
                                            </motion.div>
                                        </div>
                                    </button>

                                    {/* Transactions - Expandable */}
                                    {expandedDays[idx] && day.transactions && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.2 }}
                                            className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30"
                                        >
                                            <div className="p-4 space-y-3">
                                                {day.transactions.map((txn, tidx) => (
                                                    <div key={tidx} className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3 flex-1">
                                                            {/* Icon based on type */}
                                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${
                                                                txn.type === 'wallet' ? 'bg-blue-50 dark:bg-blue-900/20' :
                                                                txn.type === 'chat' ? 'bg-purple-50 dark:bg-purple-900/20' :
                                                                'bg-orange-50 dark:bg-orange-900/20'
                                                            }`}>
                                                                {txn.type === 'wallet' && '💳'}
                                                                {txn.type === 'chat' && '💬'}
                                                                {txn.type === 'group' && '👥'}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{txn.description}</p>
                                                                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                                                    {txn.type === 'wallet' ? 'Wallet' : txn.source}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <p className="text-sm font-semibold text-gray-900 dark:text-white ml-3">{formatCurrency(txn.amount)}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </motion.div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}

                {/* DONUT CHART - Spending Distribution */}
                {pieChartData.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-xl">
                                <PieChartIcon className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900 dark:text-white text-lg">Spending Distribution</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Where your money goes</p>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={pieChartData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    labelLine={false}
                                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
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

                {/* Category Breakdown - ORIGINAL DETAILED NUMBERS */}
                {category_breakdown && category_breakdown.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                                <PieChartIcon className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                            </div>
                            <h2 className="font-bold text-gray-900 dark:text-white text-lg">Spending by Category</h2>
                        </div>
                        <div className="space-y-3">
                            {category_breakdown.map((cat, idx) => {
                                const maxAmount = parseFloat(category_breakdown[0].total);
                                const percentage = (parseFloat(cat.total) / maxAmount * 100);
                                const colors = ['from-red-500 to-orange-500', 'from-purple-500 to-pink-500', 'from-blue-500 to-cyan-500', 'from-green-500 to-emerald-500', 'from-yellow-500 to-amber-500'];
                                
                                return (
                                    <div key={idx}>
                                        <div className="flex justify-between items-center mb-2">
                                            <p className="text-sm font-bold text-gray-900 dark:text-white">{cat.category}</p>
                                            <div className="text-right">
                                                <p className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(cat.total)}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">{cat.count} txns • Avg {formatCurrency(cat.average)}</p>
                                            </div>
                                        </div>
                                        <div className="h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                            <div className={`h-full bg-gradient-to-r ${colors[idx % colors.length]} rounded-full transition-all duration-500`} style={{ width: `${percentage}%` }}></div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </motion.div>
                )}

                {/* LINE CHART - Transaction Frequency */}
                {lineChartData.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                                <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900 dark:text-white text-lg">Transaction Frequency</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Number of expense transactions per day</p>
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
                                <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 5 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </motion.div>
                )}
            </main>
        </div>
    );
}
