import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, ArrowUpRight, ArrowDownLeft, LogOut, RefreshCw } from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import AddExpenseModal from '../components/AddExpenseModal';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
    const navigate = useNavigate();
    const [transactions, setTransactions] = useState([]);
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [stats, setStats] = useState({ youOwe: 0, owedToYou: 0 });
    const [currentUser, setCurrentUser] = useState(null);

    useEffect(() => {
        const user = OfflineStore.getUser();
        if (!user) {
            navigate('/login');
            return;
        }
        setCurrentUser(user);
        fetchData();
    }, [navigate]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [transRes, membersRes] = await Promise.all([
                endpoints.getTransactions(),
                endpoints.getMembers()
            ]);

            setTransactions(transRes.data.transactions || []);
            setMembers(membersRes.data.members || []);
            calculateStats(transRes.data.transactions || [], OfflineStore.getUser().id);
        } catch (error) {
            console.error("Failed to fetch data", error);
            // Fallback to offline data if needed
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = (txs, userId) => {
        let owedToYou = 0;
        let youOwe = 0;

        txs.forEach(t => {
            // If I paid
            if (t.user_id === userId) {
                // Sum up amounts from splits that are NOT me
                // (Assuming backend returns splits or we calculate it. 
                // For now, let's assume simple logic: if I paid, the total amount is owed to me minus my share? 
                // Or simpler: The API should ideally return pre-calculated balances.
                // Let's implement a basic client-side calc for now based on the schema we discussed)

                // If the transaction has splits
                if (t.splits && t.splits.length > 0) {
                    t.splits.forEach(split => {
                        if (split.user_id !== userId) {
                            owedToYou += parseFloat(split.amount);
                        }
                    });
                } else {
                    // Fallback if no splits returned yet (1-on-1 logic)
                    // owedToYou += parseFloat(t.amount); 
                }
            } else {
                // Someone else paid
                // Check if I am in the splits
                if (t.splits && t.splits.length > 0) {
                    const mySplit = t.splits.find(s => s.user_id === userId);
                    if (mySplit) {
                        youOwe += parseFloat(mySplit.amount);
                    }
                }
            }
        });

        setStats({ youOwe, owedToYou });
    };

    const handleAddExpense = async (expenseData) => {
        try {
            // Optimistic Update
            const newTx = {
                ...expenseData,
                id: Date.now(), // Temp ID
                created_at: new Date().toISOString(),
                user_id: currentUser.id,
                payer_name: currentUser.name,
                splits: expenseData.split_between.map(uid => ({
                    user_id: uid,
                    amount: expenseData.amount / expenseData.split_between.length
                }))
            };

            setTransactions([newTx, ...transactions]);
            calculateStats([newTx, ...transactions], currentUser.id);

            // API Call
            await endpoints.addTransaction(expenseData);

            // Refresh to get real IDs and server state
            fetchData();
        } catch (error) {
            console.error("Failed to add expense", error);
            alert("Failed to save expense. It will be queued when offline support is fully active.");
        }
    };

    const handleLogout = () => {
        OfflineStore.removeToken();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
            {/* Header */}
            <header className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-10">
                <div className="max-w-md mx-auto px-4 py-4 flex justify-between items-center">
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Welcome, {currentUser?.name}</p>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={fetchData} className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                        <button onClick={handleLogout} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full">
                            <LogOut className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-md mx-auto px-4 py-6 space-y-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-2 gap-4">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="bg-gradient-to-br from-red-500 to-pink-600 rounded-2xl p-4 text-white shadow-lg shadow-red-500/20"
                    >
                        <div className="flex items-center gap-2 mb-2 opacity-90">
                            <ArrowDownLeft className="w-4 h-4" />
                            <span className="text-sm font-medium">You Owe</span>
                        </div>
                        <div className="text-2xl font-bold">₹{stats.youOwe.toFixed(0)}</div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-4 text-white shadow-lg shadow-green-500/20"
                    >
                        <div className="flex items-center gap-2 mb-2 opacity-90">
                            <ArrowUpRight className="w-4 h-4" />
                            <span className="text-sm font-medium">Owed to You</span>
                        </div>
                        <div className="text-2xl font-bold">₹{stats.owedToYou.toFixed(0)}</div>
                    </motion.div>
                </div>

                {/* Recent Transactions */}
                <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Recent Activity</h2>
                    <div className="space-y-3">
                        {transactions.length === 0 && !loading ? (
                            <div className="text-center py-10 text-gray-500">No transactions yet.</div>
                        ) : (
                            transactions.map((t, i) => (
                                <motion.div
                                    key={t.transaction_id || t.id || i}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex justify-between items-center"
                                >
                                    <div>
                                        <div className="font-semibold text-gray-900 dark:text-white">{t.description}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                            Paid by {t.user_id === currentUser.id ? 'You' : t.payer_name}
                                        </div>
                                    </div>
                                    <div className={`font-bold ${t.user_id === currentUser.id ? 'text-green-600' : 'text-red-500'}`}>
                                        ₹{parseFloat(t.amount).toFixed(2)}
                                    </div>
                                </motion.div>
                            ))
                        )}
                    </div>
                </div>
            </main>

            {/* Floating Add Button */}
            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsModalOpen(true)}
                className="fixed bottom-6 right-6 w-14 h-14 bg-primary text-white rounded-full shadow-xl shadow-primary/40 flex items-center justify-center z-20"
            >
                <Plus className="w-8 h-8" />
            </motion.button>

            {/* Add Expense Modal */}
            <AddExpenseModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                members={members} // Pass real members
                onSave={handleAddExpense}
            />
        </div>
    );
}
