import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Plus, Users, Settings, X, TrendingUp, TrendingDown, Calendar, AlertTriangle, Utensils, Plane, Home, Ticket, MoreHorizontal, ShoppingBag, BarChart3 } from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import BottomDock from '../components/BottomDock';
import toast from 'react-hot-toast';

const CATEGORIES = [
    { id: 'Food', icon: Utensils, color: 'bg-orange-100 text-orange-600', label: 'Food' },
    { id: 'Travel', icon: Plane, color: 'bg-blue-100 text-blue-600', label: 'Travel' },
    { id: 'Stay', icon: Home, color: 'bg-purple-100 text-purple-600', label: 'Stay' },
    { id: 'Entertainment', icon: Ticket, color: 'bg-pink-100 text-pink-600', label: 'Fun' },
    { id: 'Shopping', icon: ShoppingBag, color: 'bg-green-100 text-green-600', label: 'Shop' },
    { id: 'Other', icon: MoreHorizontal, color: 'bg-gray-100 text-gray-600', label: 'Other' }
];

export default function GroupDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [group, setGroup] = useState(null);
    const [members, setMembers] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState(null);

    // Modals
    const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
    const [expenseData, setExpenseData] = useState({
        amount: '',
        description: '',
        category: 'Food',
        paid_by: null,
        split_among: []
    });
    const [userBalance, setUserBalance] = useState(null);
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const [isSettleUpModalOpen, setIsSettleUpModalOpen] = useState(false);
    const [settleData, setSettleData] = useState({
        to_user: null,
        amount: '',
        to_user_name: ''
    });

    useEffect(() => {
        const user = OfflineStore.getUser();
        if (!user) {
            navigate('/login');
            return;
        }
        setCurrentUser(user);
        setExpenseData(prev => ({ ...prev, paid_by: user.id }));
        fetchGroupDetails(user.id);
    }, [id, navigate]);

    const fetchGroupDetails = async (userId) => {
        setLoading(true);
        try {
            const { data } = await endpoints.getGroupDetails(id);
            setGroup(data.group);
            setMembers(data.members || []);
            setTransactions(data.transactions || []);

            // Fetch balance with userId
            const balanceData = await endpoints.getGroupBalance(id);
            const myBalance = balanceData.data.balances.find(b => b.user_id == userId);
            console.log('Balance data:', balanceData.data.balances);
            console.log('My balance for user', userId, ':', myBalance);
            setUserBalance(myBalance);
        } catch (error) {
            console.error("Failed to load group", error);
            toast.error("Failed to load group details");
            navigate('/groups');
        } finally {
            setLoading(false);
        }
    };

    const handleAddExpense = async (e) => {
        e.preventDefault();

        if (!expenseData.amount || expenseData.amount <= 0) {
            toast.error("Please enter a valid amount");
            return;
        }

        if (expenseData.split_among.length === 0) {
            toast.error("Please select at least one person to split with");
            return;
        }

        try {
            await endpoints.addGroupTransaction({
                group_id: id,
                amount: parseFloat(expenseData.amount),
                description: expenseData.description || expenseData.category,
                category: expenseData.category,
                paid_by: expenseData.paid_by,
                split_among: expenseData.split_among
            });

            toast.success("Expense added successfully!");
            setIsAddExpenseModalOpen(false);
            setExpenseData({
                amount: '',
                description: '',
                category: 'Food',
                paid_by: currentUser?.id,
                split_among: []
            });
            fetchGroupDetails(currentUser?.id);
        } catch (error) {
            console.error("Failed to add expense", error);
            toast.error(error.response?.data?.message || "Failed to add expense");
        }
    };

    const handleSettleUp = async (e) => {
        e.preventDefault();
        if (!settleData.amount || settleData.amount <= 0) return;

        try {
            await endpoints.addGroupTransaction({
                group_id: id,
                amount: parseFloat(settleData.amount),
                description: 'Settlement',
                category: 'Other',
                paid_by: currentUser.id,
                split_among: [settleData.to_user]
            });

            toast.success("Settlement recorded!");
            setIsSettleUpModalOpen(false);
            fetchGroupDetails(currentUser.id);
        } catch (error) {
            console.error("Failed to settle up", error);
            toast.error(error.response?.data?.message || "Failed to settle up");
        }
    };

    const toggleSplitMember = (userId) => {
        setExpenseData(prev => {
            const isSelected = prev.split_among.includes(userId);
            return {
                ...prev,
                split_among: isSelected
                    ? prev.split_among.filter(id => id !== userId)
                    : [...prev.split_among, userId]
            };
        });
    };

    const calculateSplitAmount = () => {
        if (!expenseData.amount || expenseData.split_among.length === 0) return 0;
        return (parseFloat(expenseData.amount) / expenseData.split_among.length).toFixed(2);
    };

    const formatCurrency = (amount) => {
        return `₹${parseFloat(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} `;
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    const getNetBalances = () => {
        const balances = {};
        userBalance?.owed_by?.forEach(d => {
            balances[d.user_id] = { ...d, amount: parseFloat(d.amount), type: 'owed_by' };
        });
        userBalance?.owes_to?.forEach(d => {
            if (balances[d.user_id]) {
                balances[d.user_id].amount -= parseFloat(d.amount);
            } else {
                balances[d.user_id] = { ...d, amount: -parseFloat(d.amount), type: 'owes_to' };
            }
        });
        return Object.values(balances).filter(b => Math.abs(b.amount) > 0.01);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-32 relative">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-md mx-auto px-4 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate('/groups')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                            <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                        </button>
                        <div>
                            <h1 className="text-xl font-bold text-gray-900 dark:text-white">{group?.name}</h1>
                            <div className="flex items-center gap-1 mt-0.5">
                                <div className="flex -space-x-1.5">
                                    {members.slice(0, 3).map(m => (
                                        <div key={m.user_id} className="w-4 h-4 rounded-full bg-gray-200 border border-white dark:border-gray-800 flex items-center justify-center text-[8px] font-bold text-gray-600">
                                            {m.name.charAt(0)}
                                        </div>
                                    ))}
                                    {members.length > 3 && (
                                        <div className="w-4 h-4 rounded-full bg-gray-100 border border-white dark:border-gray-800 flex items-center justify-center text-[8px] font-bold text-gray-500">
                                            +{members.length - 3}
                                        </div>
                                    )}
                                </div>
                                <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">{members.length} members</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => navigate(`/group/${id}/analytics`)}
                            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                            title="Analytics"
                        >
                            <BarChart3 className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        </button>
                        <button
                            onClick={() => navigate(`/group/${id}/settings`)}
                            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                            title="Group Settings"
                        >
                            <Settings className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        </button>
                    </div>
                </div >
            </header >

            {/* Development Banner */}
            < div className="bg-yellow-50 dark:bg-yellow-900/20 border-b border-yellow-100 dark:border-yellow-900/50 px-4 py-2" >
                <div className="max-w-md mx-auto flex gap-2 items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-yellow-600 dark:text-yellow-500" />
                    <p className="text-xs font-medium text-yellow-800 dark:text-yellow-200 whitespace-nowrap">
                        Beta: This feature is still in development.
                    </p>
                </div>
            </div >

            <main className="max-w-md mx-auto px-4 py-6 space-y-6">
                {/* My Position Card */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700"
                >
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Your Net Balance</p>
                            <h2 className={`text-3xl font-bold ${!userBalance || userBalance.net_balance === 0 ? 'text-gray-900 dark:text-white' : userBalance.net_balance > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                {userBalance ? formatCurrency(Math.abs(userBalance.net_balance)) : '₹0.00'}
                            </h2>
                            <p className="text-xs text-gray-400 mt-1">
                                {!userBalance || userBalance.net_balance === 0 ? 'All settled' : userBalance.net_balance > 0 ? 'You are owed in total' : 'You owe in total'}
                            </p>
                        </div>
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${!userBalance || userBalance.net_balance === 0 ? 'bg-gray-100 text-gray-400' : userBalance.net_balance > 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                            {!userBalance || userBalance.net_balance === 0 ? <Users className="w-6 h-6" /> : userBalance.net_balance > 0 ? <TrendingUp className="w-6 h-6" /> : <TrendingDown className="w-6 h-6" />}
                        </div>
                    </div>

                    <div className="space-y-3">
                        {getNetBalances().length === 0 ? (
                            <div className="text-center py-4 text-sm text-gray-400">
                                No outstanding debts.
                            </div>
                        ) : (
                            getNetBalances().map((bal) => (
                                <div key={bal.user_id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-600 dark:to-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-200 font-bold">
                                            {bal.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900 dark:text-white">{bal.name}</p>
                                            <p className={`text-xs font-bold ${bal.amount > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                                {bal.amount > 0 ? 'Owes you' : 'You owe'} {formatCurrency(Math.abs(bal.amount))}
                                            </p>
                                        </div>
                                    </div>
                                    {bal.amount < 0 && (
                                        <button
                                            onClick={() => {
                                                setSettleData({
                                                    to_user: bal.user_id,
                                                    amount: Math.abs(bal.amount),
                                                    to_user_name: bal.name
                                                });
                                                setIsSettleUpModalOpen(true);
                                            }}
                                            className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black text-xs font-bold rounded-lg hover:opacity-90 transition-opacity"
                                        >
                                            Pay
                                        </button>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </motion.div>

                {/* Transactions */}
                <div>
                    <h2 className="font-bold text-gray-900 dark:text-white mb-3 px-1">Transactions</h2>
                    {transactions.length === 0 ? (
                        <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
                            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
                                <TrendingUp className="w-8 h-8 text-gray-400" />
                            </div>
                            <p className="text-gray-500 dark:text-gray-400 font-medium">No expenses yet</p>
                            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Add your first group expense!</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {transactions.map((txn, i) => {
                                    const categoryId = txn.category || (txn.description && txn.description.includes(':') ? txn.description.split(':')[0] : 'Other');
                                    const CategoryIcon = CATEGORIES.find(c => c.id === categoryId)?.icon || MoreHorizontal;
                                    const categoryColor = CATEGORIES.find(c => c.id === categoryId)?.color || 'bg-gray-100 text-gray-600';
                                    const displayDescription = txn.description && txn.description.includes(':') ? txn.description.split(':')[1].trim() : txn.description;

                                    return (
                                <motion.div
                                    key={txn.transaction_id}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    onClick={() => setSelectedTransaction(txn)}
                                    className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 cursor-pointer hover:shadow-md transition-shadow"
                                >
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex gap-3 flex-1">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${categoryColor} flex-shrink-0`}>
                                                <CategoryIcon className="w-5 h-5" />
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-medium text-gray-900 dark:text-white">{displayDescription || categoryId}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                    Paid by <span className="font-medium">{txn.paid_by === currentUser?.id ? 'You' : txn.paid_by_name}</span>
                                                </p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {formatDate(txn.transaction_date)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-bold text-lg text-gray-900 dark:text-white">
                                                {formatCurrency(txn.amount)}
                                            </div>
                                            {txn.splits && txn.splits.length > 0 && (
                                                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                    Split {txn.splits.length + 1} ways
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            ); })}
                        </div>
                    )}
                </div>
            </main>

            {/* Floating Add Expense Button */}
            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsAddExpenseModalOpen(true)}
                className="fixed bottom-24 right-6 w-16 h-16 bg-primary text-white rounded-full shadow-2xl shadow-primary/40 flex items-center justify-center z-20"
            >
                <Plus className="w-8 h-8" />
            </motion.button>


            {/* Add Expense Modal */}
            <AnimatePresence>
                {isAddExpenseModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-lg p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add Expense</h2>
                                <button onClick={() => setIsAddExpenseModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <form onSubmit={handleAddExpense} className="space-y-6">
                                {/* Amount Input */}
                                <div>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-400">₹</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            required
                                            value={expenseData.amount}
                                            onChange={(e) => setExpenseData({ ...expenseData, amount: e.target.value })}
                                            className="w-full pl-10 pr-4 py-4 rounded-2xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white text-3xl font-bold text-center placeholder-gray-300"
                                            placeholder="0"
                                            autoFocus
                                        />
                                    </div>
                                </div>

                                {/* Category Grid */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider">Category</label>
                                    <div className="grid grid-cols-3 gap-3">
                                        {CATEGORIES.map((cat) => (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => setExpenseData({ ...expenseData, category: cat.id })}
                                                className={`p-3 rounded-2xl flex flex-col items-center gap-2 transition-all ${expenseData.category === cat.id
                                                    ? 'bg-primary/10 ring-2 ring-primary'
                                                    : 'bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600'
                                                    }`}
                                            >
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${cat.color} ${expenseData.category === cat.id ? 'scale-110' : ''}`}>
                                                    <cat.icon className="w-5 h-5" />
                                                </div>
                                                <span className={`text-xs font-medium ${expenseData.category === cat.id ? 'text-primary' : 'text-gray-600 dark:text-gray-300'}`}>
                                                    {cat.label}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Description (Optional) */}
                                <div>
                                    <input
                                        type="text"
                                        value={expenseData.description}
                                        onChange={(e) => setExpenseData({ ...expenseData, description: e.target.value })}
                                        className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white text-sm"
                                        placeholder={`Description (optional, defaults to ${expenseData.category})`}
                                    />
                                </div>

                                {/* Paid By */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Paid By</label>
                                    {group?.created_by == currentUser?.id ? (
                                        <div className="grid grid-cols-2 gap-3">
                                            {members.map((member) => (
                                                <button
                                                    key={member.user_id}
                                                    type="button"
                                                    onClick={() => setExpenseData({ ...expenseData, paid_by: member.user_id })}
                                                    className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${expenseData.paid_by == member.user_id
                                                            ? 'bg-primary/10 border-primary text-primary'
                                                            : 'bg-gray-50 dark:bg-gray-700 border-transparent text-gray-600 dark:text-gray-300'
                                                        }`}
                                                >
                                                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white text-[10px] font-bold">
                                                        {member.name.charAt(0)}
                                                    </div>
                                                    <span className="text-sm font-medium truncate">
                                                        {member.user_id === currentUser?.id ? 'You' : member.name.split(' ')[0]}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-700 rounded-xl">
                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                                                {currentUser?.name?.charAt(0)}
                                            </div>
                                            <span className="text-sm text-gray-500 dark:text-gray-400">Paid by</span>
                                            <span className="font-bold text-gray-900 dark:text-white">You</span>
                                        </div>
                                    )}
                                </div>

                                {/* Split Among - Horizontal Scroll */}
                                <div>
                                    <div className="flex justify-between items-center mb-3">
                                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Split Between</label>
                                        <button
                                            type="button"
                                            onClick={() => setExpenseData(prev => ({ ...prev, split_among: members.map(m => m.user_id) }))}
                                            className="text-xs text-primary font-bold hover:underline"
                                        >
                                            Select All
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-4 gap-3">
                                        {members.map((member) => (
                                            <button
                                                key={member.user_id}
                                                type="button"
                                                onClick={() => toggleSplitMember(member.user_id)}
                                                className="flex flex-col items-center gap-2"
                                            >
                                                <div className={`w-14 h-14 rounded-full flex items-center justify-center transition-all border-2 ${expenseData.split_among.includes(member.user_id)
                                                    ? 'border-primary bg-primary text-white scale-105'
                                                    : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 text-gray-400'
                                                    }`}>
                                                    {expenseData.split_among.includes(member.user_id)
                                                        ? <Utensils className="w-6 h-6" />
                                                        : <span className="text-lg font-bold">{member.name.charAt(0)}</span>
                                                    }
                                                </div>
                                                <span className={`text-xs font-medium text-center truncate w-full ${expenseData.split_among.includes(member.user_id) ? 'text-primary' : 'text-gray-500'}`}>
                                                    {member.user_id === currentUser?.id ? 'You' : member.name.split(' ')[0]}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={!expenseData.amount || expenseData.split_among.length === 0}
                                    className="w-full py-4 bg-primary text-white rounded-xl font-bold text-lg shadow-lg shadow-primary/30 hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Save Expense
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Transaction Detail Modal */}
            <AnimatePresence>
                {selectedTransaction && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md p-8 shadow-2xl"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Transaction Details</h2>
                                <button onClick={() => setSelectedTransaction(null)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <div className="space-y-6">
                                {/* Amount */}
                                <div className="text-center p-6 bg-gradient-to-br from-primary to-purple-600 rounded-2xl text-white">
                                    <p className="text-sm opacity-80 mb-1">Total Amount</p>
                                    <p className="text-4xl font-bold">{formatCurrency(selectedTransaction.amount)}</p>
                                </div>

                                {/* Description */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Description</label>
                                    <p className="text-lg font-medium text-gray-900 dark:text-white">{selectedTransaction.description || 'No description'}</p>
                                </div>

                                {/* Paid By */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Paid By</label>
                                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-xl">
                                        <div className="w-10 h-10 bg-gradient-to-br from-primary to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                                            {selectedTransaction.paid_by_name?.charAt(0).toUpperCase()}
                                        </div>
                                        <span className="font-medium text-gray-900 dark:text-white">
                                            {selectedTransaction.paid_by === currentUser?.id ? 'You' : selectedTransaction.paid_by_name}
                                        </span>
                                    </div>
                                </div>

                                {/* Split Breakdown */}
                                {selectedTransaction.splits && selectedTransaction.splits.length > 0 && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                                            Split Breakdown ({selectedTransaction.splits.length + 1} people)
                                        </label>
                                        <div className="space-y-2">
                                            {/* Payer's share */}
                                            <div className="flex justify-between items-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                                        {selectedTransaction.paid_by_name?.charAt(0).toUpperCase()}
                                                    </div>
                                                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                                                        {selectedTransaction.paid_by === currentUser?.id ? 'You' : selectedTransaction.paid_by_name}
                                                    </span>
                                                </div>
                                                <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                                                    {formatCurrency(selectedTransaction.amount / (selectedTransaction.splits.length + 1))}
                                                </span>
                                            </div>

                                            {/* Others' shares */}
                                            {selectedTransaction.splits.map((split) => (
                                                <div key={split.user_id} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-xl">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-8 h-8 bg-gradient-to-br from-gray-500 to-gray-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                                            {split.name?.charAt(0).toUpperCase()}
                                                        </div>
                                                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                                                            {split.user_id === currentUser?.id ? 'You' : split.name}
                                                        </span>
                                                    </div>
                                                    <span className="text-sm font-bold text-gray-900 dark:text-white">
                                                        {formatCurrency(split.amount)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Date */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Date</label>
                                    <p className="text-sm text-gray-900 dark:text-white flex items-center gap-2">
                                        <Calendar className="w-4 h-4" />
                                        {formatDate(selectedTransaction.transaction_date)}
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>



            {/* Settle Up Modal */}
            <AnimatePresence>
                {isSettleUpModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md p-8 shadow-2xl"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Settle Up</h2>
                                <button onClick={() => setIsSettleUpModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <p className="text-gray-500 dark:text-gray-400 mb-6">
                                Paying <span className="font-bold text-gray-900 dark:text-white">{settleData.to_user_name}</span>
                            </p>

                            <form onSubmit={handleSettleUp} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Amount</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-400">₹</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            required
                                            value={settleData.amount}
                                            onChange={(e) => setSettleData({ ...settleData, amount: e.target.value })}
                                            className="w-full pl-12 pr-4 py-4 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white text-2xl font-bold"
                                            placeholder="0.00"
                                            autoFocus
                                        />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="w-full py-4 bg-green-600 text-white rounded-xl font-bold text-lg shadow-lg shadow-green-600/30 hover:bg-green-700 transition-all"
                                >
                                    Record Payment
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <BottomDock />
        </div >
    );
}
