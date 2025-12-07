import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, TrendingUp, TrendingDown, Users, BarChart3, ArrowRight, PieChart as PieChartIcon } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart } from 'recharts';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import toast from 'react-hot-toast';

const COLORS_POSITIVE = ['#10b981', '#059669', '#047857', '#065f46'];
const COLORS_NEGATIVE = ['#ef4444', '#dc2626', '#b91c1c', '#991b1b'];

export default function DebtAnalytics() {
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
            const { data: analyticsData } = await endpoints.getDebtAnalytics();
            setData(analyticsData);
        } catch (error) {
            console.error("Failed to load debt analytics", error);
            toast.error("Failed to load debt analytics");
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

    const { summary, people_who_owe_me, people_i_owe, groups_owe_me, groups_i_owe, debt_trends } = data;

    // Prepare chart data - use actual data only (no zero-filling)
    const trendChartData = debt_trends.map(t => ({
        day: t.day_label,
        credits: parseFloat(t.credits),
        debits: parseFloat(t.debits),
        net: parseFloat(t.net_change)
    }));

    // Pie chart for people who owe me
    const owesMePieData = people_who_owe_me.slice(0, 4).map(p => ({
        name: p.person,
        value: parseFloat(p.amount_owed)
    }));

    // Pie chart for people I owe
    const iOwePieData = people_i_owe.slice(0, 4).map(p => ({
        name: p.person,
        value: parseFloat(p.amount_owed)
    }));

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate('/analytics')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Debt Analytics</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Track who owes whom</p>
                    </div>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
                {/* Summary Card - Single Gradient */}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`bg-gradient-to-br ${summary.net_position >= 0 ? 'from-green-500 via-emerald-600 to-teal-600' : 'from-red-500 via-rose-600 to-pink-600'} rounded-3xl p-6 shadow-lg`}>
                    {/* Main Net Position */}
                    <div className="mb-6">
                        <div className="flex items-center gap-2 mb-2 opacity-90">
                            <TrendingUp className="w-5 h-5 text-gray-900 dark:text-white" />
                            <p className="text-sm font-medium text-gray-900 dark:text-white">Net Position</p>
                        </div>
                        <p className="text-5xl font-bold mb-1 text-gray-900 dark:text-white">{formatCurrency(Math.abs(summary.net_position))}</p>
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-gray-800 dark:text-gray-100">{summary.net_position >= 0 ? 'You are owed' : 'You owe'}</p>
                            {summary.is_increasing && <span className="text-xs text-gray-700 dark:text-gray-200 flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Increasing</span>}
                            {summary.is_decreasing && <span className="text-xs text-gray-700 dark:text-gray-200 flex items-center gap-1"><TrendingDown className="w-3 h-3" /> Decreasing</span>}
                        </div>
                    </div>

                    {/* Breakdown */}
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-800/20 dark:border-white/20">
                        <div>
                            <p className="text-xs text-gray-700 dark:text-gray-200 mb-1">You'll Receive</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(summary.total_owed_to_me)}</p>
                            <p className="text-xs text-gray-700 dark:text-gray-200 mt-1">{people_who_owe_me.length + groups_owe_me.length} sources</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-700 dark:text-gray-200 mb-1">You Need to Pay</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(summary.total_i_owe)}</p>
                            <p className="text-xs text-gray-700 dark:text-gray-200 mt-1">{people_i_owe.length + groups_i_owe.length} sources</p>
                        </div>
                    </div>
                </motion.div>

                {/* AREA CHART - Debt Trends */}
                {trendChartData.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                                <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900 dark:text-white text-lg">Debt Trend (This Month)</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Daily credits vs debits</p>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <ComposedChart data={trendChartData}>
                                <defs>
                                    <linearGradient id="colorCredits" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                    </linearGradient>
                                    <linearGradient id="colorDebits" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="day" stroke="#6b7280" style={{ fontSize: '12px' }} />
                                <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} tickFormatter={(value) => `₹${(value/1000).toFixed(0)}k`} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '12px' }}
                                    formatter={(value, name) => [`₹${value.toLocaleString('en-IN')}`, name === 'credits' ? 'Credits' : name === 'debits' ? 'Debits' : 'Net']}
                                />
                                <Area type="monotone" dataKey="credits" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorCredits)" />
                                <Area type="monotone" dataKey="debits" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorDebits)" />
                                <Line type="monotone" dataKey="net" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 5 }} />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </motion.div>
                )}

                {/* PIE CHARTS - Who Owes Me & Who I Owe - Full Width */}
                {/* People Who Owe Me Pie */}
                {owesMePieData.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
                                <PieChartIcon className="w-5 h-5 text-green-600 dark:text-green-400" />
                            </div>
                            <div>
                                <h3 className="font-bold text-gray-900 dark:text-white text-lg">Who Owes You</h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Distribution of people who owe you</p>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={owesMePieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={110}
                                    labelLine={false}
                                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {owesMePieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS_POSITIVE[index % COLORS_POSITIVE.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value) => formatCurrency(value)} />
                            </PieChart>
                        </ResponsiveContainer>
                    </motion.div>
                )}

                {/* People I Owe Pie */}
                {iOwePieData.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-xl">
                                <PieChartIcon className="w-5 h-5 text-red-600 dark:text-red-400" />
                            </div>
                            <div>
                                <h3 className="font-bold text-gray-900 dark:text-white text-lg">Who You Owe</h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Distribution of people you owe</p>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={iOwePieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={110}
                                    labelLine={false}
                                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {iOwePieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS_NEGATIVE[index % COLORS_NEGATIVE.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value) => formatCurrency(value)} />
                            </PieChart>
                        </ResponsiveContainer>
                    </motion.div>
                )}

                {/* People Who Owe Me - ORIGINAL DETAILED LIST */}
                {people_who_owe_me && people_who_owe_me.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
                                <Users className="w-5 h-5 text-green-600 dark:text-green-400" />
                            </div>
                            <h2 className="font-bold text-gray-900 dark:text-white text-lg">People Who Owe You</h2>
                        </div>
                        <div className="space-y-2">
                            {people_who_owe_me.map((person, idx) => (
                                <div key={idx} onClick={() => navigate(`/chat/${person.chat_id}`)} className="flex items-center justify-between p-4 bg-green-50 dark:bg-green-900/10 rounded-xl cursor-pointer hover:bg-green-100 dark:hover:bg-green-900/20 transition-colors">
                                    <div>
                                        <p className="text-sm font-bold text-gray-900 dark:text-white">{person.person}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{person.transaction_count} transactions</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-lg font-bold text-green-600 dark:text-green-400">{formatCurrency(person.amount_owed)}</p>
                                        <ArrowRight className="w-4 h-4 text-gray-400 ml-auto mt-1" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}

                {/* People I Owe - ORIGINAL DETAILED LIST */}
                {people_i_owe && people_i_owe.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-xl">
                                <Users className="w-5 h-5 text-red-600 dark:text-red-400" />
                            </div>
                            <h2 className="font-bold text-gray-900 dark:text-white text-lg">People You Owe</h2>
                        </div>
                        <div className="space-y-2">
                            {people_i_owe.map((person, idx) => (
                                <div key={idx} onClick={() => navigate(`/chat/${person.chat_id}`)} className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-900/10 rounded-xl cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors">
                                    <div>
                                        <p className="text-sm font-bold text-gray-900 dark:text-white">{person.person}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{person.transaction_count} transactions</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-lg font-bold text-red-600 dark:text-red-400">{formatCurrency(person.amount_owed)}</p>
                                        <ArrowRight className="w-4 h-4 text-gray-400 ml-auto mt-1" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </main>
        </div>
    );
}
