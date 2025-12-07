import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Calendar, UserPlus, RefreshCw, User, Trash2, Bell } from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import { useNavigate } from 'react-router-dom';
import BottomDock from '../components/BottomDock';
import toast from 'react-hot-toast';

export default function UserDashboard() {
    const navigate = useNavigate();
    const [chats, setChats] = useState([]);
    const [filteredChats, setFilteredChats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentUser, setCurrentUser] = useState(null);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newChatData, setNewChatData] = useState({ name: '', phone: '' });
    const [deleteConfirmation, setDeleteConfirmation] = useState({ isOpen: false, chatId: null, chatName: '' });

    // Notifications State
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const lastNotifiedId = useRef(null);

    useEffect(() => {
        const user = OfflineStore.getUser();
        if (!user) {
            navigate('/login');
            return;
        }
        setCurrentUser(user);
        fetchChats();
        fetchNotifications();

        // Poll for notifications every 60 seconds
        const intervalId = setInterval(fetchNotifications, 60000);

        // Request Notification Permission
        if ('Notification' in window && Notification.permission !== 'granted') {
            Notification.requestPermission();
        }

        if (document.documentElement.classList.contains('dark')) {
            setIsDarkMode(true);
        }

        return () => clearInterval(intervalId);
    }, [navigate]);

    const fetchNotifications = async () => {
        try {
            const { data } = await endpoints.getNotifications();
            const allNotifications = data.notifications || [];
            const newUnreadCount = data.unread_count || 0;

            // Check for new notifications to alert
            if (newUnreadCount > unreadCount && allNotifications.length > 0) {
                const latest = allNotifications[0];
                // Prevent duplicate alerts for the same notification ID
                if (!latest.is_read && latest.id !== lastNotifiedId.current) {
                    showSystemNotification(latest.title, latest.message);
                    lastNotifiedId.current = latest.id;
                }
            }

            setNotifications(allNotifications);
            setUnreadCount(newUnreadCount);
        } catch (error) {
            console.error("Failed to load notifications", error);
        }
    };

    const showSystemNotification = (title, body) => {
        if ('Notification' in window && Notification.permission === 'granted') {
            const notification = new Notification(title, { body, icon: '/vite.svg' });
            notification.onclick = () => {
                window.focus();
                navigate('/notifications');
            };
        }
    };

    const handleMarkRead = async (id = null) => {
        try {
            await endpoints.markNotificationsRead(id);
            fetchNotifications();
        } catch (error) {
            console.error("Failed to mark notifications read", error);
        }
    };

    const fetchChats = async () => {
        setLoading(true);
        try {
            const { data } = await endpoints.getChats();
            const serverChats = data.chats || [];

            // Deduplicate chats by chat_id
            const uniqueChats = Array.from(new Map(serverChats.map(chat => [String(chat.chat_id), chat])).values());

            // Sort by updated_at or created_at desc
            const sortedChats = uniqueChats.sort((a, b) => {
                return new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at);
            });

            setChats(sortedChats);
            setFilteredChats(sortedChats);
        } catch (error) {
            console.error("Failed to load chats", error);
            toast.error("Failed to load chats");
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteChat = (e, chat) => {
        e.stopPropagation();
        setDeleteConfirmation({
            isOpen: true,
            chatId: chat.chat_id,
            chatName: chat.chat_name
        });
    };

    const confirmDelete = async () => {
        try {
            await endpoints.deleteChat(deleteConfirmation.chatId);
            toast.success("Chat deleted");
            setDeleteConfirmation({ isOpen: false, chatId: null, chatName: '' });
            fetchChats();
        } catch (error) {
            console.error("Failed to delete chat", error);
            if (error.response && error.response.status === 403) {
                toast.error("You don't have the permission to delete the Ledger");
            } else {
                toast.error("Failed to delete chat");
            }
            // Close modal even on error? Maybe better to keep it open or close it. 
            // User usually expects it to close or show error. 
            // Let's keep it open so they can cancel, or close it. 
            // Actually, if permission denied, no point trying again.
            setDeleteConfirmation({ isOpen: false, chatId: null, chatName: '' });
        }
    };

    const handleSearch = (e) => {
        const query = e.target.value.toLowerCase();
        setSearchQuery(query);
        const filtered = chats.filter(chat =>
            chat.chat_name.toLowerCase().includes(query)
        );
        setFilteredChats(filtered);
    };

    const handleCreateChat = async (e) => {
        e.preventDefault();
        try {
            await endpoints.createChat(newChatData);
            setIsModalOpen(false);
            setNewChatData({ name: '', phone: '' });
            fetchChats();
            toast.success("Chat created successfully");
        } catch (error) {
            console.error("Failed to create chat", error);
            toast.error("Failed to create chat");
        }
    };

    const getBalanceColor = (balance) => {
        if (balance > 0) return 'text-green-600 dark:text-green-400';
        if (balance < 0) return 'text-red-600 dark:text-red-400';
        return 'text-yellow-600 dark:text-yellow-400';
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-32 relative">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30 pt-safe">
                <div className="max-w-md mx-auto px-4 py-4 flex justify-between items-center">
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Hisab Kitab</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Welcome, {currentUser?.name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <button
                                onClick={() => {
                                    setIsNotifOpen(!isNotifOpen);
                                    if (!isNotifOpen && unreadCount > 0) handleMarkRead();
                                }}
                                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-600 dark:text-gray-300 relative"
                            >
                                <Bell className="w-5 h-5" />
                                {unreadCount > 0 && (
                                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-gray-800"></span>
                                )}
                            </button>

                            {/* Notifications Dropdown */}
                            <AnimatePresence>
                                {isNotifOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                        className="fixed top-16 right-4 w-80 max-w-[90vw] bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden z-50 sm:absolute sm:top-12 sm:right-0 sm:w-80 sm:max-w-none"

                                    >
                                        <div className="p-3 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                                            <h3 className="font-bold text-sm text-gray-900 dark:text-white">Notifications</h3>
                                            <button onClick={() => navigate('/notifications')} className="text-xs text-primary hover:underline">View All</button>
                                        </div>
                                        <div className="max-h-64 overflow-y-auto">
                                            {notifications.length === 0 ? (
                                                <div className="p-4 text-center text-gray-500 text-sm">No notifications</div>
                                            ) : (
                                                notifications.map(notif => (
                                                    <div
                                                        key={notif.id}
                                                        onClick={() => {
                                                            navigate('/notifications');
                                                            setIsNotifOpen(false);
                                                        }}
                                                        className={`p-3 border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer ${notif.is_read == 0 ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''}`}
                                                    >
                                                        <p className="text-sm font-medium text-gray-900 dark:text-white">{notif.title}</p>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{notif.message}</p>
                                                        <p className="text-[10px] text-gray-400 mt-1">{new Date(notif.created_at).toLocaleDateString()}</p>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <button
                            onClick={() => window.location.reload()}
                            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-600 dark:text-gray-300"
                            title="Reload Page"
                        >
                            <RefreshCw className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-md mx-auto px-4 py-6 space-y-6">
                {/* Summary Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-primary to-blue-600 rounded-3xl p-6 text-white shadow-xl"
                >
                    <h3 className="text-sm font-medium opacity-90 mb-4">Overview</h3>
                    <div className="grid grid-cols-3 gap-3">
                        <div className="text-center">
                            <p className="text-xs opacity-75 mb-2">Total Chats</p>
                            <p className="text-3xl font-bold">{chats.length}</p>
                        </div>
                        <div className="text-center border-l border-white/20 pl-3">
                            <p className="text-xs opacity-75 mb-2">You'll Get</p>
                            <p className="text-xl font-bold text-green-200">
                                ₹{chats.reduce((sum, chat) => {
                                    const balance = parseFloat(chat.balance || 0);
                                    return sum + (balance > 0 ? balance : 0);
                                }, 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </p>
                        </div>
                        <div className="text-center border-l border-white/20 pl-3">
                            <p className="text-xs opacity-75 mb-2">You'll Give</p>
                            <p className="text-xl font-bold text-red-200">
                                ₹{chats.reduce((sum, chat) => {
                                    const balance = parseFloat(chat.balance || 0);
                                    return sum + (balance < 0 ? Math.abs(balance) : 0);
                                }, 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </p>
                        </div>
                    </div>
                </motion.div>

                {/* Search Bar */}
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search transactions..."
                        value={searchQuery}
                        onChange={handleSearch}
                        className="w-full pl-12 pr-4 py-3 rounded-xl bg-white dark:bg-gray-800 border-none shadow-sm focus:ring-2 focus:ring-primary outline-none transition-all text-gray-900 dark:text-white"
                    />
                </div>

                {/* Chat List */}
                <div className="space-y-3">
                    {filteredChats.length === 0 && !loading ? (
                        <div className="text-center py-10 text-gray-500">
                            <p>No chats found.</p>
                            <p className="text-sm mt-2">Start a new Hisab-Kitab!</p>
                        </div>
                    ) : (
                        filteredChats.map((chat, i) => (
                            <motion.div
                                key={chat.chat_id}
                                onClick={() => navigate(`/chat/${chat.chat_id}`)}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.05 }}
                                className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer flex justify-between items-center"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center text-base font-bold text-gray-600 dark:text-gray-300">
                                        {chat.chat_name.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <div className="font-semibold text-gray-900 dark:text-white text-base">{chat.chat_name}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                            <Calendar className="w-3 h-3" /> {new Date(chat.created_at).toLocaleDateString()}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className={`font-bold text-base ${getBalanceColor(chat.balance)}`}>
                                        ₹{Math.abs(chat.balance).toFixed(2)}
                                    </div>
                                    <button
                                        onClick={(e) => handleDeleteChat(e, chat)}
                                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            </main>

            {/* Floating Action Buttons */}
            <div className="fixed bottom-32 right-6 flex flex-col gap-4 z-20" style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => navigate('/join')}
                    className="w-14 h-14 bg-white dark:bg-gray-800 text-primary border border-gray-200 dark:border-gray-700 rounded-full shadow-lg flex items-center justify-center"
                    title="Join Chat"
                >
                    <UserPlus className="w-6 h-6" />
                </motion.button>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsModalOpen(true)}
                    className="w-14 h-14 bg-primary text-white rounded-full shadow-xl shadow-primary/40 flex items-center justify-center"
                    title="Create New Chat"
                >
                    <Plus className="w-8 h-8" />
                </motion.button>
            </div>

            {/* Add Chat Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl"
                    >
                        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Add New Customer</h2>
                        <form onSubmit={handleCreateChat} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                                <input
                                    type="text"
                                    required
                                    value={newChatData.name}
                                    onChange={(e) => setNewChatData({ ...newChatData, name: e.target.value })}
                                    className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                    placeholder="Enter name"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone (Optional)</label>
                                <input
                                    type="tel"
                                    value={newChatData.phone}
                                    onChange={(e) => setNewChatData({ ...newChatData, phone: e.target.value })}
                                    className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                    placeholder="Enter phone number"
                                />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/30"
                                >
                                    Add
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            <AnimatePresence>
                {deleteConfirmation.isOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl"
                        >
                            <div className="text-center">
                                <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Trash2 className="w-8 h-8 text-red-600 dark:text-red-500" />
                                </div>
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete Ledger?</h2>
                                <p className="text-gray-500 dark:text-gray-400 mb-6">
                                    Are you sure you want to delete <span className="font-semibold text-gray-900 dark:text-white">"{deleteConfirmation.chatName}"</span>? This action cannot be undone.
                                </p>
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setDeleteConfirmation({ isOpen: false, chatId: null, chatName: '' })}
                                        className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={confirmDelete}
                                        className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold shadow-lg shadow-red-600/30 hover:bg-red-700 transition-colors"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <BottomDock />
        </div>
    );
}
