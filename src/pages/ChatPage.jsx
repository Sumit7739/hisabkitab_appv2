import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, MoreVertical, X, Trash2, Calendar, User, Info, ArrowUpRight, ArrowDownLeft, RefreshCw } from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import toast from 'react-hot-toast';

export default function ChatPage() {
    const { id } = useParams();
    const chatId = String(id); // Normalize ID
    const navigate = useNavigate();
    const [chat, setChat] = useState(null);
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [transactionToDelete, setTransactionToDelete] = useState(null);
    const [transactionType, setTransactionType] = useState('credit'); // 'credit' or 'debit'
    const [transactionData, setTransactionData] = useState({ amount: '', description: '', date: '' });

    const messagesEndRef = useRef(null);

    useEffect(() => {
        fetchChatDetails();

        // Poll for updates every 60 seconds
        const intervalId = setInterval(fetchChatDetails, 60000);

        if (localStorage.getItem('theme') === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            document.documentElement.classList.add('dark');
            setIsDarkMode(true);
        } else {
            document.documentElement.classList.remove('dark');
            setIsDarkMode(false);
        }

        return () => clearInterval(intervalId);
    }, [chatId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const fetchChatDetails = async () => {
        if (!chatId) return;
        try {
            const { data } = await endpoints.getChatDetails(chatId);
            setChat(data.chat);

            const serverTxs = data.transactions || [];

            // Deduplicate transactions
            const uniqueTxs = Array.from(new Map(serverTxs.map(tx => [String(tx.transaction_id), tx])).values());

            const sorted = uniqueTxs.sort((a, b) => {
                const dateA = new Date(a.transaction_date || a.created_at);
                const dateB = new Date(b.transaction_date || b.created_at);
                return dateA - dateB;
            });
            setMessages(sorted);
        } catch (error) {
            console.error("Failed to load chat data", error);
            toast.error("Failed to load chat data");
        } finally {
            setLoading(false);
        }
    };

    const openTransactionModal = (type) => {
        setTransactionType(type);
        setTransactionData({
            amount: '',
            description: '',
            date: new Date().toISOString().split('T')[0]
        });
        setIsTransactionModalOpen(true);
    };

    const handleAddTransaction = async (e) => {
        e.preventDefault();
        if (!transactionData.amount) return;

        let dateToSend = transactionData.date;
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];

        if (dateToSend === todayStr) {
            dateToSend = now.toISOString().slice(0, 19).replace('T', ' ');
        }

        const newTransaction = {
            chat_id: chatId,
            amount: transactionData.amount,
            transaction_type: transactionType,
            description: transactionData.description,
            transaction_date: dateToSend,
            user_id: OfflineStore.getUser()?.id,
        };

        try {
            await endpoints.addTransaction(newTransaction);
            setIsTransactionModalOpen(false);
            fetchChatDetails(); // Refresh from server
            toast.success("Transaction added");
        } catch (error) {
            console.error("Failed to add transaction", error);
            toast.error("Failed to add transaction");
        }
    };

    const confirmDeleteTransaction = (transactionId) => {
        setTransactionToDelete(transactionId);
        setIsDeleteModalOpen(true);
    };

    const handleDeleteTransaction = async () => {
        if (!transactionToDelete) return;

        try {
            await endpoints.deleteTransaction(transactionToDelete);
            setIsDeleteModalOpen(false);
            setTransactionToDelete(null);
            fetchChatDetails(); // Refresh
            toast.success("Transaction deleted");
        } catch (error) {
            console.error("Failed to delete transaction", error);
            toast.error("Failed to delete transaction");
        }
    };

    const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
    const [breakdown, setBreakdown] = useState({ totalGiven: 0, totalGot: 0, balance: 0 });

    useEffect(() => {
        if (messages.length > 0) {
            let given = 0;
            let got = 0;
            messages.forEach(msg => {
                const amount = parseFloat(msg.amount);
                if (msg.transaction_type === 'credit') {
                    given += amount;
                } else {
                    got += amount;
                }
            });
            setBreakdown({
                totalGiven: given,
                totalGot: got,
                balance: given - got
            });
        }
    }, [messages]);

    if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-md mx-auto px-4 py-3 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                            <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                        </button>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">
                                {chat?.chat_name?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h1 className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{chat?.chat_name}</h1>
                                {chat?.phone_number && <p className="text-xs text-gray-500 dark:text-gray-400">{chat.phone_number}</p>}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => window.location.reload()}
                            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                            title="Reload Page"
                        >
                            <RefreshCw className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        </button>
                        <button onClick={() => setIsBreakdownOpen(true)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                            <Info className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        </button>
                        <button onClick={() => navigate(`/chat/${id}/settings`)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                            <MoreVertical className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        </button>
                    </div>
                </div>
            </header>

            {/* Chat Area */}
            <main className="flex-1 overflow-y-auto p-4 pb-32 space-y-4">
                {messages.map((msg, i) => {
                    const isCreator = msg.user_id == chat?.creator_user_id;
                    const isCurrentUser = msg.user_id == OfflineStore.getUser()?.id;
                    const addedBy = isCurrentUser ? 'You' : (isCreator ? 'Owner' : 'Partner');

                    return (
                        <motion.div
                            key={msg.transaction_id || i}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex ${msg.transaction_type === 'credit' ? 'justify-end' : 'justify-start'} group`}
                        >
                            <div className={`relative max-w-[80%] p-4 rounded-2xl shadow-sm ${msg.transaction_type === 'credit'
                                ? 'bg-green-100 dark:bg-green-900/30 text-green-900 dark:text-green-100 rounded-tr-none'
                                : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-tl-none border border-gray-100 dark:border-gray-700'
                                }`}>
                                <div className="flex justify-between items-start gap-4 mb-1">
                                    <span className="font-bold text-lg">₹{parseFloat(msg.amount).toFixed(2)}</span>
                                    <span className="text-[10px] opacity-70 uppercase tracking-wider font-medium bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded">
                                        {msg.transaction_type === 'credit' ? 'You Gave' : 'You Got'}
                                    </span>
                                </div>
                                {msg.description && (
                                    <p className="text-sm opacity-80 mb-2">{msg.description}</p>
                                )}
                                <div className="flex justify-between items-center text-[10px] opacity-60 gap-4">
                                    <span>
                                        {(() => {
                                            const dateStr = msg.transaction_date || msg.created_at;
                                            const dateObj = new Date(dateStr.endsWith('Z') ? dateStr : dateStr + 'Z');
                                            return dateObj.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' ' +
                                                dateObj.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
                                        })()}
                                    </span>
                                    <span className="font-medium flex items-center gap-1">
                                        {addedBy === 'You' ? <User className="w-3 h-3" /> : null}
                                        Added by {addedBy}
                                    </span>
                                </div>

                                {/* Delete Button (Visible on Hover/Focus) */}
                                <button
                                    onClick={() => confirmDeleteTransaction(msg.transaction_id)}
                                    className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                                    title="Delete Transaction"
                                >
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            </div>
                        </motion.div>
                    );
                })}
                <div ref={messagesEndRef} />
            </main>

            {/* Input Area (Buttons) */}
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 pb-safe z-20">
                <div className="max-w-md mx-auto flex gap-3">
                    {(() => {
                        const currentUser = OfflineStore.getUser();
                        // Use loose equality (==) to handle string/number mismatch between API response and local storage
                        const isCreator = currentUser?.id == chat?.creator_user_id;
                        const hasPermission = chat?.permission == 1;
                        const canAddTransaction = isCreator || hasPermission;

                        return (
                            <>
                                <button
                                    onClick={() => canAddTransaction && openTransactionModal('credit')}
                                    disabled={!canAddTransaction}
                                    className={`flex-1 py-4 bg-green-600 text-white rounded-2xl font-bold shadow-lg shadow-green-600/20 transition-all flex items-center justify-center gap-2 active:scale-95 ${!canAddTransaction ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:bg-green-700'}`}
                                >
                                    <ArrowUpRight className="w-5 h-5" />
                                    You Gave
                                </button>
                                <button
                                    onClick={() => canAddTransaction && openTransactionModal('debit')}
                                    disabled={!canAddTransaction}
                                    className={`flex-1 py-4 bg-red-600 text-white rounded-2xl font-bold shadow-lg shadow-red-600/20 transition-all flex items-center justify-center gap-2 active:scale-95 ${!canAddTransaction ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:bg-red-700'}`}
                                >
                                    <ArrowDownLeft className="w-5 h-5" />
                                    You Got
                                </button>
                            </>
                        );
                    })()}
                </div>
            </div>

            {/* Transaction Modal */}
            <AnimatePresence>
                {isTransactionModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, y: 100 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 100 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl"
                        >
                            <div className="flex justify-between items-center mb-4">
                                <h2 className={`text-xl font-bold ${transactionType === 'credit' ? 'text-green-600' : 'text-red-500'}`}>
                                    {transactionType === 'credit' ? 'You Gave' : 'You Got'}
                                </h2>
                                <button onClick={() => setIsTransactionModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <form onSubmit={handleAddTransaction} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Amount</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            required
                                            autoFocus
                                            value={transactionData.amount}
                                            onChange={(e) => setTransactionData({ ...transactionData, amount: e.target.value })}
                                            className="w-full pl-8 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-lg font-bold text-gray-900 dark:text-white"
                                            placeholder="0.00"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
                                    <div className="relative">
                                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <input
                                            type="date"
                                            required
                                            value={transactionData.date}
                                            onChange={(e) => setTransactionData({ ...transactionData, date: e.target.value })}
                                            className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description (Optional)</label>
                                    <input
                                        type="text"
                                        value={transactionData.description}
                                        onChange={(e) => setTransactionData({ ...transactionData, description: e.target.value })}
                                        className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                        placeholder="What was this for?"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className={`w-full py-3 text-white rounded-xl font-bold shadow-lg transition-all ${transactionType === 'credit'
                                        ? 'bg-green-600 hover:bg-green-700 shadow-green-600/30'
                                        : 'bg-red-500 hover:bg-red-600 shadow-red-500/30'
                                        }`}
                                >
                                    Save Transaction
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Balance Breakdown Modal */}
            <AnimatePresence>
                {isBreakdownOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Balance Breakdown</h2>
                                <button onClick={() => setIsBreakdownOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                                    <X className="w-5 h-5 text-gray-500" />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div className="bg-green-50 dark:bg-green-900/10 p-4 rounded-xl flex justify-between items-center">
                                    <div>
                                        <p className="text-sm text-green-600 dark:text-green-400 font-medium">Total You Gave</p>
                                        <p className="text-xs text-green-600/70 dark:text-green-400/70">Total Credits</p>
                                    </div>
                                    <p className="text-xl font-bold text-green-700 dark:text-green-300">₹{breakdown.totalGiven.toLocaleString()}</p>
                                </div>

                                <div className="bg-red-50 dark:bg-red-900/10 p-4 rounded-xl flex justify-between items-center">
                                    <div>
                                        <p className="text-sm text-red-600 dark:text-red-400 font-medium">Total You Got</p>
                                        <p className="text-xs text-red-600/70 dark:text-red-400/70">Total Debits</p>
                                    </div>
                                    <p className="text-xl font-bold text-red-700 dark:text-red-300">₹{breakdown.totalGot.toLocaleString()}</p>
                                </div>

                                <div className="border-t border-gray-100 dark:border-gray-700 pt-4 mt-2">
                                    <div className="flex justify-between items-center">
                                        <p className="text-lg font-bold text-gray-900 dark:text-white">Net Balance</p>
                                        <p className={`text-2xl font-bold ${breakdown.balance >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                            ₹{Math.abs(breakdown.balance).toLocaleString()}
                                            <span className="text-xs font-normal text-gray-500 ml-1">
                                                {breakdown.balance >= 0 ? '(You will get)' : '(You will give)'}
                                            </span>
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Delete Confirmation Modal */}
            <AnimatePresence>
                {isDeleteModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl text-center"
                        >
                            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
                            </div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete Transaction?</h2>
                            <p className="text-gray-500 dark:text-gray-400 mb-6">Are you sure you want to delete this transaction? This action cannot be undone.</p>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setIsDeleteModalOpen(false)}
                                    className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleDeleteTransaction}
                                    className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold shadow-lg shadow-red-500/30"
                                >
                                    Delete
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
