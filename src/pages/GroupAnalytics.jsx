import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, TrendingUp, TrendingDown, PieChart, Users, Calendar, DollarSign, ArrowRight, Utensils, Plane, Home, Ticket, ShoppingBag, MoreHorizontal } from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import toast from 'react-hot-toast';

const CATEGORY_ICONS = {
    Food: Utensils,
    Travel: Plane,
    Stay: Home,
    Fun: Ticket,
    Shop: ShoppingBag,
    Other: MoreHorizontal,
};

const CATEGORY_COLORS = {
    Food: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-600 dark:text-orange-400', bar: 'from-orange-500 to-red-500' },
    Travel: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-600 dark:text-blue-400', bar: 'from-blue-500 to-cyan-500' },
    Stay: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-600 dark:text-purple-400', bar: 'from-purple-500 to-pink-500' },
    Fun: { bg: 'bg-pink-100 dark:bg-pink-900/30', text: 'text-pink-600 dark:text-pink-400', bar: 'from-pink-500 to-rose-500' },
    Shop: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-600 dark:text-green-400', bar: 'from-green-500 to-emerald-500' },
    Other: { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-600 dark:text-gray-400', bar: 'from-gray-500 to-gray-600' },
};

export default function GroupAnalytics() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [group, setGroup] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [members, setMembers] = useState([]);
    const [userBalance, setUserBalance] = useState(null);
    const [currentUser, setCurrentUser] = useState(null);
    const [analytics, setAnalytics] = useState(null);

    useEffect(() => {
        const user = OfflineStore.getUser();
        if (!user) {
            navigate('/login');
            return;
        }
        setCurrentUser(user);
        fetchData();
    }, [id]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [detailsRes, balanceRes] = await Promise.all([
                endpoints.getGroupDetails(id),
                endpoints.getGroupBalance(id)
            ]);
            
            setGroup(detailsRes.data.group);
            setTransactions(detailsRes.data.transactions || []);
            setMembers(detailsRes.data.members || []);
            setUserBalance(balanceRes.data);
            
            calculateAnalytics(detailsRes.data.transactions || [], detailsRes.data.members || [], balanceRes.data);
        } catch (error) {
            console.error("Failed to load analytics", error);
            toast.error("Failed to load analytics");
        } finally {
            setLoading(false);
        }
    };

    const calculateAnalytics = (txns, mems, balance) => {
        console.log('=== ANALYTICS DEBUG ===');
        console.log('Transactions:', txns);
        console.log('Members:', mems);
        console.log('Sample transaction:', txns[0]);
        console.log('Sample member:', mems[0]);
        
        // Total spend
        const totalSpend = txns.reduce((sum, t) => sum + parseFloat(t.amount), 0);
        
        // Category breakdown
        const categoryTotals = {};
        txns.forEach(t => {
            let cat = 'Other';
            if (t.description && t.description.includes(':')) {
                cat = t.description.split(':')[0].trim();
            }
            categoryTotals[cat] = (categoryTotals[cat] || 0) + parseFloat(t.amount);
        });

        // Member spending (who paid what) - BUILD BY USER_ID FIRST
        const memberSpendingById = {};
        const memberTransactionCountById = {};
        
        txns.forEach(t => {
            const payerId = t.paid_by;  // FIX: Use paid_by instead of user_id
            console.log(`Transaction ${t.transaction_id}: paid_by=${payerId}, amount=${t.amount}`);
            memberSpendingById[payerId] = (memberSpendingById[payerId] || 0) + parseFloat(t.amount);
            memberTransactionCountById[payerId] = (memberTransactionCountById[payerId] || 0) + 1;
        });

        console.log('Member spending by ID:', memberSpendingById);
        console.log('Member transaction count by ID:', memberTransactionCountById);

        // Individual balances (who owes whom)
        const settlements = [];
        if (balance?.owed_by && balance?.owes_to) {
            // People who owe me
            balance.owed_by.forEach(debt => {
                settlements.push({
                    from: debt.name,
                    to: 'You',
                    amount: parseFloat(debt.amount),
                    type: 'receive'
                });
            });
            
            // People I owe
            balance.owes_to.forEach(debt => {
                settlements.push({
                    from: 'You',
                    to: debt.name,
                    amount: parseFloat(debt.amount),
                    type: 'pay'
                });
            });
        }

        // Calculate individual total spending (what each person paid)
        const individualSpending = mems.map(member => {
            const spent = memberSpendingById[member.user_id] || 0;
            const txnCount = memberTransactionCountById[member.user_id] || 0;
            console.log(`Member ${member.name} (ID: ${member.user_id}): spent=${spent}, txnCount=${txnCount}`);
            return {
                name: member.name,
                user_id: member.user_id,
                spent,
                txnCount,
                percentage: totalSpend > 0 ? (spent / totalSpend * 100) : 0
            };
        }).sort((a, b) => b.spent - a.spent);

        console.log('Individual spending:', individualSpending);

        setAnalytics({
            totalSpend,
            categoryTotals,
            settlements,
            individualSpending,
            transactionCount: txns.length,
            avgTransaction: txns.length > 0 ? totalSpend / txns.length : 0,
        });
    };

    const formatCurrency = (amount) => {
        return `₹${parseFloat(amount).toFixed(2)}`;
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-md mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate(`/group/${id}`)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Analytics</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{group?.name}</p>
                    </div>
                </div>
            </header>

            <main className="max-w-md mx-auto px-4 py-6 space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-2 gap-4">
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-3xl p-5 text-white shadow-lg"
                    >
                        <div className="flex items-center gap-2 mb-2">
                            <DollarSign className="w-5 h-5 opacity-80" />
                            <p className="text-xs opacity-80">Total Spend</p>
                        </div>
                        <p className="text-3xl font-bold">{formatCurrency(analytics?.totalSpend || 0)}</p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-3xl p-5 text-white shadow-lg"
                    >
                        <div className="flex items-center gap-2 mb-2">
                            <Calendar className="w-5 h-5 opacity-80" />
                            <p className="text-xs opacity-80">Transactions</p>
                        </div>
                        <p className="text-3xl font-bold">{analytics?.transactionCount || 0}</p>
                    </motion.div>
                </div>

                {/* Settlement Suggestions */}
                {analytics?.settlements && analytics.settlements.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700"
                    >
                        <div className="flex items-center gap-3 mb-5">
                            <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl">
                                <ArrowRight className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                            </div>
                            <h2 className="font-bold text-gray-900 dark:text-white text-lg">Settlements</h2>
                        </div>
                        <div className="space-y-3">
                            {analytics.settlements.map((settlement, idx) => (
                                <div key={idx} className={`flex items-center justify-between p-4 rounded-2xl ${settlement.type === 'receive' ? 'bg-green-50 dark:bg-green-900/10' : 'bg-red-50 dark:bg-red-900/10'}`}>
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${settlement.type === 'receive' ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
                                            {settlement.type === 'receive' ? (
                                                <TrendingUp className={`w-5 h-5 ${settlement.type === 'receive' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`} />
                                            ) : (
                                                <TrendingDown className={`w-5 h-5 ${settlement.type === 'receive' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`} />
                                            )}
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-gray-900 dark:text-white">
                                                {settlement.from} → {settlement.to}
                                            </p>
                                            <p className={`text-xs ${settlement.type === 'receive' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                                {settlement.type === 'receive' ? 'Will receive' : 'Need to pay'}
                                            </p>
                                        </div>
                                    </div>
                                    <p className={`text-lg font-bold ${settlement.type === 'receive' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                        {formatCurrency(settlement.amount)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}

                {/* Individual Spending */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700"
                >
                    <div className="flex items-center gap-3 mb-5">
                        <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-xl">
                            <Users className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                        </div>
                        <h2 className="font-bold text-gray-900 dark:text-white text-lg">Individual Spending</h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400 ml-auto">Who paid what</p>
                    </div>
                    <div className="space-y-4">
                        {analytics?.individualSpending?.map((person) => (
                            <div key={person.user_id} className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-200 to-red-300 dark:from-orange-600 dark:to-red-700 flex items-center justify-center text-white font-bold shadow-sm">
                                            {person.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-gray-900 dark:text-white">{person.name}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">{person.txnCount} transactions</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(person.spent)}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{person.percentage.toFixed(1)}%</p>
                                    </div>
                                </div>
                                {/* Bar graph */}
                                <div className="h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-r from-orange-500 to-red-600 rounded-full transition-all duration-500"
                                        style={{ width: `${person.percentage}%` }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </motion.div>

                {/* Category Breakdown */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700"
                >
                    <div className="flex items-center gap-3 mb-5">
                        <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
                            <PieChart className="w-5 h-5 text-green-600 dark:text-green-400" />
                        </div>
                        <h2 className="font-bold text-gray-900 dark:text-white text-lg">Category Breakdown</h2>
                    </div>
                    
                    {/* Donut Chart Visualization */}
                    <div className="flex justify-center mb-6">
                        <div className="relative w-48 h-48">
                            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                                {Object.entries(analytics?.categoryTotals || {})
                                    .sort(([, a], [, b]) => b - a)
                                    .reduce((acc, [category, amount], idx, arr) => {
                                        const percentage = (amount / analytics?.totalSpend) * 100;
                                        const strokeDasharray = `${percentage * 2.51} ${251 - percentage * 2.51}`;
                                        const rotation = acc.offset;
                                        const colors = ['#f97316', '#3b82f6', '#a855f7', '#ec4899', '#10b981', '#6b7280'];
                                        
                                        acc.elements.push(
                                            <circle
                                                key={category}
                                                cx="50"
                                                cy="50"
                                                r="40"
                                                fill="none"
                                                stroke={colors[idx % colors.length]}
                                                strokeWidth="20"
                                                strokeDasharray={strokeDasharray}
                                                strokeDashoffset={-acc.offset}
                                                className="transition-all duration-500"
                                            />
                                        );
                                        
                                        acc.offset += percentage * 2.51;
                                        return acc;
                                    }, { elements: [], offset: 0 }).elements
                                }
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{Object.keys(analytics?.categoryTotals || {}).length}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">Categories</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {Object.entries(analytics?.categoryTotals || {})
                            .sort(([, a], [, b]) => b - a)
                            .map(([category, amount]) => {
                                const Icon = CATEGORY_ICONS[category] || MoreHorizontal;
                                const colors = CATEGORY_COLORS[category] || CATEGORY_COLORS.Other;
                                const percentage = ((amount / analytics?.totalSpend) * 100).toFixed(1);
                                return (
                                    <div key={category} className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${colors.bg}`}>
                                            <Icon className={`w-5 h-5 ${colors.text}`} />
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex justify-between items-center mb-1">
                                                <p className="text-sm font-bold text-gray-900 dark:text-white">{category}</p>
                                                <p className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(amount)}</p>
                                            </div>
                                            <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full bg-gradient-to-r ${colors.bar} rounded-full transition-all duration-500`}
                                                    style={{ width: `${percentage}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">{percentage}%</span>
                                    </div>
                                );
                            })}
                    </div>
                </motion.div>

                {/* Average Transaction */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-3xl p-6 text-white shadow-lg"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm opacity-80 mb-1">Average Transaction</p>
                            <p className="text-3xl font-bold">{formatCurrency(analytics?.avgTransaction || 0)}</p>
                        </div>
                        <TrendingUp className="w-12 h-12 opacity-30" />
                    </div>
                </motion.div>
            </main>
        </div>
    );
}
