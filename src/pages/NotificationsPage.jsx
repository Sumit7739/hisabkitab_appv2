import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, Check, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import BottomDock from '../components/BottomDock';
import toast from 'react-hot-toast';

export default function NotificationsPage() {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleteConfirmation, setDeleteConfirmation] = useState({ isOpen: false, id: null });

    useEffect(() => {
        fetchNotifications();
    }, []);

    const fetchNotifications = async () => {
        try {
            const { data } = await endpoints.getNotifications();
            setNotifications(data.notifications || []);
        } catch (error) {
            console.error("Failed to load notifications", error);
            toast.error("Failed to load notifications");
        } finally {
            setLoading(false);
        }
    };

    const handleMarkRead = async (id = null) => {
        try {
            await endpoints.markNotificationsRead(id);
            fetchNotifications();
            toast.success(id ? "Marked as read" : "All marked as read");
        } catch (error) {
            console.error("Failed to mark read", error);
            toast.error("Failed to update notifications");
        }
    };

    const handleDelete = (e, id) => {
        e.stopPropagation();
        setDeleteConfirmation({ isOpen: true, id });
    };

    const confirmDelete = async () => {
        try {
            await endpoints.deleteNotification(deleteConfirmation.id);
            fetchNotifications();
            toast.success("Notification deleted");
            setDeleteConfirmation({ isOpen: false, id: null });
        } catch (error) {
            console.error("Failed to delete notification", error);
            toast.error("Failed to delete notification");
        }
    };

    const handleNotificationClick = (notif) => {
        // Mark as read if not already
        if (!notif.is_read) {
            handleMarkRead(notif.id);
        }

        // Navigate to related content if available
        if (notif.related_id) {
            navigate(`/chat/${notif.related_id}`);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-24">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                            <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                        </button>
                        <h1 className="text-lg font-bold text-gray-900 dark:text-white">Notifications</h1>
                    </div>
                    <button
                        onClick={() => handleMarkRead()}
                        className="text-primary text-sm font-medium hover:underline"
                    >
                        Mark all read
                    </button>
                </div>
            </header>

            <main className="max-w-md mx-auto p-4 space-y-3">
                {loading ? (
                    <div className="flex justify-center py-10">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="text-center py-10 text-gray-500 dark:text-gray-400">
                        <Bell className="w-12 h-12 mx-auto mb-3 opacity-20" />
                        <p>No new notifications</p>
                    </div>
                ) : (
                    notifications.map((notif) => (
                        <div
                            key={notif.id}
                            onClick={() => handleNotificationClick(notif)}
                            className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 cursor-pointer transition-all active:scale-[0.98] ${notif.is_read == 0 ? 'border-l-4 border-l-primary' : ''}`}
                        >
                            <div className="flex justify-between items-start gap-3">
                                <div className="flex-1">
                                    <h3 className={`font-medium text-gray-900 dark:text-white ${notif.is_read == 0 ? 'font-bold' : ''}`}>
                                        {notif.title}
                                    </h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                                        {notif.message}
                                    </p>
                                    <p className="text-xs text-gray-400 mt-2">
                                        {new Date(notif.created_at).toLocaleString()}
                                    </p>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    {notif.is_read == 0 && (
                                        <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                                    )}
                                    <button
                                        onClick={(e) => handleDelete(e, notif.id)}
                                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </main>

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
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete Notification?</h2>
                                <p className="text-gray-500 dark:text-gray-400 mb-6">
                                    Are you sure you want to delete this notification? This action cannot be undone.
                                </p>
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setDeleteConfirmation({ isOpen: false, id: null })}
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
