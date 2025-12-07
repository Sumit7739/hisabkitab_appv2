import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, TrendingUp, TrendingDown, Download, Wallet, Calendar as CalendarIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { 
    PieChart, Pie, Cell, ResponsiveContainer, 
    LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
    Legend
} from 'recharts';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import toast from 'react-hot-toast';
import BottomDock from '../components/BottomDock';

const EXPENSE_COLORS = {
    'Food & Dining': '#ef4444',
    'Travel & Transport': '#f59e0b',
    'Rent & Utilities': '#8b5cf6',
    'Education & Books': '#3b82f6',
    'Entertainment': '#ec4899',
    'Shopping': '#10b981',
    'Health & Medical': '#14b8a6',
    'Phone & Internet': '#f97316',
    'Clothing': '#6366f1',
    'Others': '#64748b'
};

const INCOME_COLORS = {
    'Initial Balance': '#fbbf24',
    'Family Support': '#10b981',
    'Part-time Job': '#3b82f6',
    'Scholarship': '#8b5cf6',
    'Gift': '#ec4899',
    'Other Income': '#64748b'
};

export default function AnalyticsPage() {
    const navigate = useNavigate();
    const [transactions, setTransactions] = useState([]);
    const [balance, setBalance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [viewMode, setViewMode] = useState('expense'); // 'expense' or 'income'

    useEffect(() => {
        fetchData();
    }, [selectedMonth, selectedYear]);

    const fetchData = async () => {
        try {
            const [balanceRes, transactionsRes] = await Promise.all([
                endpoints.getWalletBalance(),
                endpoints.getWalletTransactions({ limit: 1000 })
            ]);
            
            setBalance(balanceRes.data);
            setTransactions(transactionsRes.data.transactions || []);
        } catch (error) {
            console.error('Failed to load analytics data', error);
            const cached = OfflineStore.getWalletTransactions();
            if (cached.length > 0) {
                setTransactions(cached);
                toast('Using offline data', { icon: '📴' });
            }
        } finally {
            setLoading(false);
        }
    };

    // Filter transactions by selected month/year
    const filteredTransactions = transactions.filter(txn => {
        const date = new Date(txn.transaction_date);
        return date.getMonth() === selectedMonth && date.getFullYear() === selectedYear;
    });

    // Calculate category breakdown
    const getCategoryBreakdown = (type) => {
        const categoryMap = {};
        filteredTransactions
            .filter(txn => txn.type === type)
            .forEach(txn => {
                if (!categoryMap[txn.category]) {
                    categoryMap[txn.category] = 0;
                }
                categoryMap[txn.category] += parseFloat(txn.amount);
            });
        
        const breakdown = Object.entries(categoryMap)
            .map(([name, value]) => ({
                name,
                value: parseFloat(value.toFixed(2))
            }))
            .sort((a, b) => b.value - a.value);

        // Add initial balance to income breakdown if it exists
        if (type === 'income' && balance?.initial_balance > 0) {
            breakdown.unshift({
                name: 'Initial Balance',
                value: parseFloat(balance.initial_balance)
            });
        }

        return breakdown;
    };

    const expenseBreakdown = getCategoryBreakdown('expense');
    const incomeBreakdown = getCategoryBreakdown('income');
    const currentBreakdown = viewMode === 'expense' ? expenseBreakdown : incomeBreakdown;
    const currentColors = viewMode === 'expense' ? EXPENSE_COLORS : INCOME_COLORS;

    // Calculate weekly trend
    const getWeeklyTrend = () => {
        const weeks = [
            { name: 'Week 1', days: [1, 7] },
            { name: 'Week 2', days: [8, 14] },
            { name: 'Week 3', days: [15, 21] },
            { name: 'Week 4+', days: [22, 31] }
        ];

        return weeks.map(week => {
            const weekTransactions = filteredTransactions.filter(txn => {
                const day = new Date(txn.transaction_date).getDate();
                return day >= week.days[0] && day <= week.days[1];
            });

            const income = weekTransactions
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + parseFloat(t.amount), 0);
            
            const expense = weekTransactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + parseFloat(t.amount), 0);

            return {
                name: week.name,
                Income: parseFloat(income.toFixed(2)),
                Expense: parseFloat(expense.toFixed(2))
            };
        });
    };

    const weeklyTrend = getWeeklyTrend();

    // Calculate totals
    const totalIncome = filteredTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    const totalExpense = filteredTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    const initialBalance = balance?.initial_balance || 0;
    const currentBalance = initialBalance + totalIncome - totalExpense;
    const monthlyChange = totalIncome - totalExpense;

    // Export to CSV
    const exportToCSV = () => {
        const headers = ['Date', 'Type', 'Category', 'Amount', 'Description'];
        const rows = filteredTransactions.map(txn => [
            new Date(txn.transaction_date).toLocaleDateString(),
            txn.type,
            txn.category,
            txn.amount,
            txn.description || ''
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `wallet-${selectedYear}-${selectedMonth + 1}.csv`;
        a.click();
        toast.success('Exported successfully!');
    };

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
                <div className="max-w-md mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate('/wallet')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                        <ArrowLeft className="w-6 h-6 text-gray-700 dark:text-gray-300" />
                    </button>
                    <div className="flex-1">
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Analytics</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Financial Insights</p>
                    </div>
                    <button
                        onClick={exportToCSV}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
                        title="Export CSV"
                    >
                        <Download className="w-6 h-6 text-gray-700 dark:text-gray-300" />
                    </button>
                </div>
            </header>

            <main className="max-w-md mx-auto px-4 py-6 space-y-6">
                {/* Month Selector */}
                <div className="flex gap-2">
                    <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                        className="flex-1 p-3 rounded-xl bg-white dark:bg-gray-800 border-none shadow-sm focus:ring-2 focus:ring-primary text-gray-900 dark:text-white font-medium"
                    >
                        {monthNames.map((month, index) => (
                            <option key={index} value={index}>{month} {selectedYear}</option>
                        ))}
                    </select>
                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                        className="p-3 rounded-xl bg-white dark:bg-gray-800 border-none shadow-sm focus:ring-2 focus:ring-primary text-gray-900 dark:text-white font-medium"
                    >
                        {[2024, 2025, 2026].map(year => (
                            <option key={year} value={year}>{year}</option>
                        ))}
                    </select>
                </div>

                {/* Balance Overview Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-primary to-blue-600 rounded-3xl p-6 text-white shadow-xl"
                >
                    <div className="flex items-center gap-2 mb-2">
                        <Wallet className="w-5 h-5" />
                        <span className="text-sm opacity-90">Current Balance</span>
                    </div>
                    <h2 className="text-4xl font-bold mb-4">
                        ₹{currentBalance.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </h2>
                    
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/20">
                        <div>
                            <p className="text-xs opacity-75 mb-1">Monthly Change</p>
                            <p className={`text-lg font-semibold ${monthlyChange >= 0 ? 'text-green-200' : 'text-red-200'}`}>
                                {monthlyChange >= 0 ? '+' : ''}₹{monthlyChange.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs opacity-75 mb-1">Transactions</p>
                            <p className="text-lg font-semibold">{filteredTransactions.length}</p>
                        </div>
                    </div>
                </motion.div>

                {/* Income vs Expense */}
                <div className="grid grid-cols-2 gap-3">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm"
                    >
                        <div className="flex items-center gap-2 mb-2">
                            <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                                <TrendingUp className="w-4 h-4 text-green-600 dark:text-green-400" />
                            </div>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Income</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">
                            ₹{totalIncome.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm"
                    >
                        <div className="flex items-center gap-2 mb-2">
                            <div className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                                <TrendingDown className="w-4 h-4 text-red-600 dark:text-red-400" />
                            </div>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Expense</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">
                            ₹{totalExpense.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </p>
                    </motion.div>
                </div>

                {/* Category Breakdown */}
                {currentBreakdown.length > 0 && (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Category Breakdown</h3>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setViewMode('expense')}
                                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                                        viewMode === 'expense'
                                            ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                                            : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                    }`}
                                >
                                    Expense
                                </button>
                                <button
                                    onClick={() => setViewMode('income')}
                                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                                        viewMode === 'income'
                                            ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                                            : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                    }`}
                                >
                                    Income
                                </button>
                            </div>
                        </div>

                        {/* Donut Chart */}
                        <ResponsiveContainer width="100%" height={200}>
                            <PieChart>
                                <Pie
                                    data={currentBreakdown}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={2}
                                    dataKey="value"
                                >
                                    {currentBreakdown.map((entry, index) => (
                                        <Cell 
                                            key={`cell-${index}`} 
                                            fill={currentColors[entry.name] || '#64748b'}
                                            stroke={currentColors[entry.name] || '#64748b'}
                                            strokeWidth={2}
                                        />
                                    ))}
                                </Pie>
                                <Tooltip 
                                    formatter={(value) => `₹${value.toLocaleString('en-IN')}`}
                                    contentStyle={{
                                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                                        border: 'none',
                                        borderRadius: '8px',
                                        color: 'white'
                                    }}
                                />
                            </PieChart>
                        </ResponsiveContainer>

                        {/* Category List */}
                        <div className="mt-4 space-y-2">
                            {currentBreakdown.map((item) => {
                                const total = currentBreakdown.reduce((sum, cat) => sum + cat.value, 0);
                                const percentage = ((item.value / total) * 100).toFixed(1);
                                return (
                                    <div key={item.name} className="flex items-center gap-3">
                                        <div 
                                            className="w-3 h-3 rounded-full flex-shrink-0" 
                                            style={{ backgroundColor: currentColors[item.name] || '#64748b' }}
                                        ></div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                                {item.name}
                                            </p>
                                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mt-1">
                                                <div 
                                                    className="h-1.5 rounded-full transition-all"
                                                    style={{ 
                                                        width: `${percentage}%`,
                                                        backgroundColor: currentColors[item.name] || '#64748b'
                                                    }}
                                                ></div>
                                            </div>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                                ₹{item.value.toLocaleString('en-IN')}
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">{percentage}%</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Weekly Trend */}
                {weeklyTrend.some(w => w.Income > 0 || w.Expense > 0) && (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Weekly Trend</h3>
                        <ResponsiveContainer width="100%" height={220}>
                            <LineChart data={weeklyTrend}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
                                <XAxis 
                                    dataKey="name" 
                                    stroke="#9ca3af" 
                                    style={{ fontSize: '12px' }}
                                />
                                <YAxis 
                                    stroke="#9ca3af" 
                                    style={{ fontSize: '12px' }}
                                />
                                <Tooltip 
                                    formatter={(value) => `₹${value.toLocaleString('en-IN')}`}
                                    contentStyle={{
                                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                                        border: 'none',
                                        borderRadius: '8px',
                                        color: 'white'
                                    }}
                                />
                                <Legend />
                                <Line 
                                    type="monotone" 
                                    dataKey="Income" 
                                    stroke="#10b981" 
                                    strokeWidth={3}
                                    dot={{ fill: '#10b981', r: 4 }}
                                    activeDot={{ r: 6 }}
                                />
                                <Line 
                                    type="monotone" 
                                    dataKey="Expense" 
                                    stroke="#ef4444" 
                                    strokeWidth={3}
                                    dot={{ fill: '#ef4444', r: 4 }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                )}

                {/* No Data State */}
                {filteredTransactions.length === 0 && (
                    <div className="text-center py-10 text-gray-500">
                        <CalendarIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                        <p className="font-medium">No transactions this month</p>
                        <p className="text-sm mt-2">Start tracking your expenses!</p>
                    </div>
                )}
            </main>

            <BottomDock />
        </div>
    );
}
