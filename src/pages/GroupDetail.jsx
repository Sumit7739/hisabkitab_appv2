import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Plus, Users, Settings, X, TrendingUp, TrendingDown, Calendar, AlertTriangle } from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import BottomDock from '../components/BottomDock';
import toast from 'react-hot-toast';

export default function GroupDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [group, setGroup] = useState(null);
    const [members, setMembers] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState(null);

    // Modals
    const [isAddExpenseModalOpen, setIsAddExpenseModal] = useState(false);
    const [expenseData, setExpenseData] = useState({
        amount: '',
        description: '',
        paid_by: null,
        split_among: []
    });
    const [userBalance, setUserBalance] = useState(null);
    const [selectedTransaction, setSelectedTransaction] = useState(null);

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
                description: expenseData.description,
                paid_by: expenseData.paid_by,
                split_among: expenseData.split_among
            });

            toast.success("Expense added successfully!");
            setIsAddExpenseModalOpen(false);
            setExpenseData({
                amount: '',
                description: '',
                paid_by: currentUser?.id,
                split_among: []
            });
            fetchGroupDetails(currentUser?.id);
        } catch (error) {
            console.error("Failed to add expense", error);
            toast.error(error.response?.data?.message || "Failed to add expense");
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
                            <p className="text-xs text-gray-500 dark:text-gray-400">{members.length} members</p>
                        </div>
                    </div>
                    <button
                        onClick={() => navigate(`/group/${id}/settings`)}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                        title="Group Settings"
                    >
                        <Settings className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                    </button >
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
                {/* Members Section */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700"
                >
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <Users className="w-5 h-5 text-primary" />
                            Group Members
                        </h2>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{members.length} total</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {members.map((member) => (
                            <div
                                key={member.user_id}
                                className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700 px-3 py-2 rounded-full"
                            >
                                <div className="w-8 h-8 bg-gradient-to-br from-primary to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                    {member.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="text-sm font-medium text-gray-900 dark:text-white">{member.name}</span>
                            </div>
                        ))}
                    </div>
                </motion.div>

                {/* Balance Summary - Split into Credits and Debits */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="space-y-3"
                >
                    {/* Net Balance Card */}
                    <div className={`rounded-2xl p-6 text-white shadow-lg ${!userBalance || userBalance.net_balance === 0
                        ? 'bg-gradient-to-br from-green-500 to-emerald-600'
                        : userBalance.net_balance > 0
                            ? 'bg-gradient-to-br from-blue-500 to-indigo-600'
                            : 'bg-gradient-to-br from-orange-500 to-red-600'
                        }`}>
                        <div className="text-center">
                            <p className="text-sm opacity-90 mb-2">Your Net Balance</p>
                            <p className="text-4xl font-bold mb-1">
                                {userBalance ? formatCurrency(Math.abs(userBalance.net_balance)) : '₹0.00'}
                            </p>
                            <p className="text-xs opacity-75">
                                {!userBalance || userBalance.net_balance === 0
                                    ? 'All settled up! 🎉'
                                    : userBalance.net_balance > 0
                                        ? 'You are owed'
                                        : 'You owe'}
                            </p>
                        </div>
                    </div>

                    {/* Credits - Who owes me */}
                    {userBalance && userBalance.owed_by && userBalance.owed_by.length > 0 && (
                        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                                    <TrendingUp className="w-4 h-4 text-green-600 dark:text-green-400" />
                                </div>
                                <h3 className="font-bold text-gray-900 dark:text-white">You are owed</h3>
                                <span className="ml-auto text-sm font-bold text-green-600 dark:text-green-400">
                                    +{formatCurrency(userBalance.total_owed_to_me)}
                                </span>
                            </div>
                            <div className="space-y-2">
                                {userBalance.owed_by.map((debt) => (
                                    <div key={debt.user_id} className="flex justify-between items-center p-3 bg-green-50 dark:bg-green-900/10 rounded-xl">
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                                {debt.name.charAt(0).toUpperCase()}
                                            </div>
                                            <span className="text-sm font-medium text-gray-900 dark:text-white">{debt.name}</span>
                                        </div>
                                        <span className="font-bold text-green-600 dark:text-green-400">{formatCurrency(debt.amount)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Debits - Who I owe */}
                    {userBalance && userBalance.owes_to && userBalance.owes_to.length > 0 && (
                        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                                    <TrendingDown className="w-4 h-4 text-red-600 dark:text-red-400" />
                                </div>
                                <h3 className="font-bold text-gray-900 dark:text-white">You owe</h3>
                                <span className="ml-auto text-sm font-bold text-red-600 dark:text-red-400">
                                    -{formatCurrency(userBalance.total_i_owe)}
                                </span>
                            </div>
                            <div className="space-y-2">
                                {userBalance.owes_to.map((debt) => (
                                    <div key={debt.user_id} className="flex justify-between items-center p-3 bg-red-50 dark:bg-red-900/10 rounded-xl">
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-orange-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                                {debt.name.charAt(0).toUpperCase()}
                                            </div>
                                            <span className="text-sm font-medium text-gray-900 dark:text-white">{debt.name}</span>
                                        </div>
                                        <span className="font-bold text-red-600 dark:text-red-400">{formatCurrency(debt.amount)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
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
                            {transactions.map((txn, i) => (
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
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                                                {txn.paid_by_name?.charAt(0).toUpperCase() || '?'}
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-medium text-gray-900 dark:text-white">{txn.description || 'No description'}</p>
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
                            ))}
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
                            className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md p-8 shadow-2xl"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add Expense</h2>
                                <button onClick={() => setIsAddExpenseModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <form onSubmit={handleAddExpense} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Amount</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-400">₹</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            required
                                            value={expenseData.amount}
                                            onChange={(e) => setExpenseData({ ...expenseData, amount: e.target.value })}
                                            className="w-full pl-12 pr-4 py-4 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white text-2xl font-bold"
                                            placeholder="0.00"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                                    <input
                                        type="text"
                                        required
                                        value={expenseData.description}
                                        onChange={(e) => setExpenseData({ ...expenseData, description: e.target.value })}
                                        className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                        placeholder="e.g., Dinner at restaurant"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Split among</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {members.map((member) => (
                                            <button
                                                key={member.user_id}
                                                type="button"
                                                onClick={() => toggleSplitMember(member.user_id)}
                                                className={`p-3 rounded-xl border-2 transition-all flex items-center gap-2 ${expenseData.split_among.includes(member.user_id)
                                                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                                                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                                                    }`}
                                            >
                                                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${expenseData.split_among.includes(member.user_id)
                                                    ? 'border-green-500 bg-green-500'
                                                    : 'border-gray-300 dark:border-gray-600'
                                                    }`}>
                                                    {expenseData.split_among.includes(member.user_id) && (
                                                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                        </svg>
                                                    )}
                                                </div>
                                                <span className={`text-sm font-medium ${expenseData.split_among.includes(member.user_id)
                                                    ? 'text-green-600 dark:text-green-400'
                                                    : 'text-gray-700 dark:text-gray-300'
                                                    }`}>
                                                    {member.user_id === currentUser?.id ? 'You' : member.name}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                    {expenseData.split_among.length > 0 && expenseData.amount > 0 && (
                                        <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                                            <p className="text-sm text-blue-900 dark:text-blue-100">
                                                <span className="font-bold">₹{calculateSplitAmount()}</span> per person
                                                <span className="text-xs text-blue-700 dark:text-blue-300 ml-2">
                                                    ({expenseData.split_among.length} {expenseData.split_among.length === 1 ? 'person' : 'people'})
                                                </span>
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={!expenseData.amount || expenseData.split_among.length === 0}
                                    className="w-full py-4 bg-primary text-white rounded-xl font-bold text-lg shadow-lg shadow-primary/30 hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Add Expense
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

            <BottomDock />
        </div >
    );
}
