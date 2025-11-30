import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Trash2, AlertTriangle, User, Shield, Key, RefreshCw, X, LogOut } from 'lucide-react';
import { endpoints } from '../lib/api';
import BottomDock from '../components/BottomDock';
import { OfflineStore } from '../lib/store';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

export default function ChatSettings() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [chatData, setChatData] = useState(null);
    const [creator, setCreator] = useState(null);
    const [connectedUser, setConnectedUser] = useState(null);
    const [formData, setFormData] = useState({ chat_name: '', phone_number: '' });
    const [permission, setPermission] = useState(0);
    const [otpData, setOtpData] = useState({ otp: '', otp_status: '', connection_status: '' });
    const [generatingOtp, setGeneratingOtp] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isDisconnectModalOpen, setIsDisconnectModalOpen] = useState(false);

    useEffect(() => {
        fetchChatDetails();
    }, [id]);

    const fetchChatDetails = async () => {
        try {
            const { data } = await endpoints.getChatDetails(id);
            setChatData(data.chat);
            setCreator(data.creator);
            setConnectedUser(data.connected_user);
            setFormData({
                chat_name: data.chat.chat_name,
                phone_number: data.chat.phone_number || ''
            });
            setPermission(data.chat.permission || 0);
            setOtpData({
                otp: data.chat.otp || '',
                otp_status: data.chat.otp_status || '',
                connection_status: data.chat.connection_status || ''
            });
        } catch (error) {
            console.error("Failed to fetch chat details", error);
            toast.error("Failed to load chat details");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await endpoints.updateChat(id, formData);
            fetchChatDetails();
            toast.success("Settings updated successfully!");
        } catch (error) {
            console.error("Failed to update chat", error);
            toast.error("Failed to update chat settings");
        } finally {
            setSaving(false);
        }
    };

    const handlePermissionToggle = async () => {
        const newPermission = permission === 1 ? 0 : 1;
        try {
            await endpoints.updatePermission({
                connection_id: chatData.connection_id,
                permission: newPermission
            });
            setPermission(newPermission);
            toast.success(`Permission ${newPermission ? 'granted' : 'revoked'}`);
        } catch (error) {
            console.error("Failed to update permission", error);
            toast.error("Failed to update permission");
        }
    };

    const handleGenerateOtp = async () => {
        if (!chatData.connection_id) return;
        setGeneratingOtp(true);
        try {
            const { data } = await endpoints.generateOtp({ connection_id: chatData.connection_id });
            if (data.success) {
                setOtpData(prev => ({ ...prev, otp: data.otp, otp_status: 'OTP Generated' }));
                toast.success("OTP Generated Successfully");
            } else {
                toast.error("Failed to generate OTP: " + data.message);
            }
        } catch (error) {
            console.error("Failed to generate OTP", error);
            toast.error("Failed to generate OTP");
        } finally {
            setGeneratingOtp(false);
        }
    };

    const handleDisconnect = () => {
        setIsDisconnectModalOpen(true);
    };

    const confirmDisconnect = async () => {
        try {
            await endpoints.disconnectChat({ chat_id: id });
            toast.success("Disconnected successfully");
            setIsDisconnectModalOpen(false);

            // If creator, refresh. If connected user, navigate away.
            const user = OfflineStore.getUser();
            if (user?.id == chatData?.creator_user_id) {
                fetchChatDetails();
            } else {
                navigate('/dashboard');
            }
        } catch (error) {
            console.error("Failed to disconnect", error);
            toast.error("Failed to disconnect");
            setIsDisconnectModalOpen(false);
        }
    };

    const handleDelete = async () => {
        try {
            await endpoints.deleteChat(id);
            toast.success("Chat deleted successfully");
            navigate('/dashboard');
        } catch (error) {
            console.error("Failed to delete chat", error);
            if (error.response && error.response.status === 403) {
                toast.error("You don't have the permission to delete the Ledger");
            } else {
                toast.error("Failed to delete chat");
            }
            setIsDeleteModalOpen(false);
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

    if (!chatData) return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 text-gray-500">Chat not found</div>;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col pb-24">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-md mx-auto px-4 py-3 flex items-center gap-3">
                    <button onClick={() => navigate(`/chat/${id}`)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                    </button>
                    <h1 className="text-lg font-bold text-gray-900 dark:text-white">Chat Settings</h1>
                </div>
            </header>

            <main className="flex-1 max-w-md mx-auto w-full p-4 space-y-6">

                {/* Edit Form */}
                <form onSubmit={handleSave} className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                        <User className="w-5 h-5 text-primary" />
                        Ledger Details
                    </h2>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                        <input
                            type="text"
                            required
                            value={formData.chat_name}
                            onChange={(e) => setFormData({ ...formData, chat_name: e.target.value })}
                            className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone Number (Optional)</label>
                        <input
                            type="tel"
                            value={formData.phone_number}
                            onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                            className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full py-3 bg-primary hover:bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-primary/30 transition-all flex items-center justify-center gap-2"
                    >
                        {saving ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : <Save className="w-5 h-5" />}
                        Save Changes
                    </button>
                </form>

                {/* Creator Details */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Creator Details</h2>
                    <div className="space-y-2">
                        <div>
                            <label className="text-xs text-gray-500 uppercase font-bold">Name</label>
                            <p className="text-gray-900 dark:text-white font-medium">{creator?.name || '-- No Creator --'}</p>
                        </div>
                        <div>
                            <label className="text-xs text-gray-500 uppercase font-bold">Phone</label>
                            <p className="text-gray-900 dark:text-white font-medium">{creator?.phone || 'N/A'}</p>
                        </div>
                    </div>
                </div>

                {/* Connected User Details */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Connected User Details</h2>
                    <div className="space-y-2">
                        <div>
                            <label className="text-xs text-gray-500 uppercase font-bold">Name</label>
                            <p className="text-gray-900 dark:text-white font-medium">{connectedUser?.name || '-- No Connection --'}</p>
                        </div>
                        <div>
                            <label className="text-xs text-gray-500 uppercase font-bold">Phone</label>
                            <p className="text-gray-900 dark:text-white font-medium">{connectedUser?.phone || 'N/A'}</p>
                        </div>
                    </div>
                </div>

                {/* Permissions */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                        <Shield className="w-5 h-5 text-purple-500" />
                        Permissions
                    </h2>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-gray-900 dark:text-white">Allow Adding Entries</p>
                            <p className="text-xs text-gray-500">Connected user can add transactions</p>
                        </div>
                        <button
                            onClick={() => {
                                const user = OfflineStore.getUser();
                                // Use loose equality (==) to handle string/number mismatch
                                if (user?.id != chatData?.creator_user_id) {
                                    toast.error("Only the chat creator can change permissions.");
                                    return;
                                }
                                handlePermissionToggle();
                            }}
                            className={`w-14 h-8 rounded-full p-1 transition-colors ${permission === 1 ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'} ${OfflineStore.getUser()?.id != chatData?.creator_user_id ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            <div className={`w-6 h-6 bg-white rounded-full shadow-sm transition-transform ${permission === 1 ? 'translate-x-6' : 'translate-x-0'}`}></div>
                        </button>
                    </div>
                </div>

                {/* OTP Section */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                        <Key className="w-5 h-5 text-orange-500" />
                        Secure Connection (OTP)
                    </h2>

                    {connectedUser ? (
                        <div className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 p-4 rounded-xl text-center">
                            <p className="font-bold mb-1">User Connected Successfully</p>
                            <p className="text-xs opacity-80">OTP generation is disabled while a user is connected.</p>
                        </div>
                    ) : (
                        <>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Generate and share the OTP with the user to connect securely.
                            </p>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl text-center">
                                    <label className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold block mb-1">OTP</label>
                                    <p className="text-2xl font-mono font-bold text-gray-900 dark:text-white tracking-widest">
                                        {otpData.otp || '------'}
                                    </p>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl text-center flex flex-col justify-center">
                                    <label className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold block mb-1">Status</label>
                                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                                        {otpData.otp_status || 'Not Generated'}
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={handleGenerateOtp}
                                disabled={generatingOtp}
                                className="w-full py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold shadow-lg shadow-orange-500/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {generatingOtp ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Key className="w-5 h-5" />}
                                {otpData.otp ? 'Regenerate OTP' : 'Generate OTP'}
                            </button>
                        </>
                    )}
                </div>

                {/* Connection Management */}
                {connectedUser && (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                            <User className="w-5 h-5 text-blue-500" />
                            Connection Management
                        </h2>

                        {OfflineStore.getUser()?.id == chatData?.creator_user_id ? (
                            <>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    You can remove the connected user from this chat. They will lose access to all transactions.
                                </p>
                                <button
                                    onClick={handleDisconnect}
                                    className="w-full py-3 bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/40 rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                                >
                                    <User className="w-5 h-5" />
                                    Remove Connected User
                                </button>
                            </>
                        ) : (
                            <>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    You can leave this chat. You will lose access to all transactions.
                                </p>
                                <button
                                    onClick={handleDisconnect}
                                    className="w-full py-3 bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/40 rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                                >
                                    <LogOut className="w-5 h-5" />
                                    Leave Chat
                                </button>
                            </>
                        )}
                    </div>
                )}

                {/* Danger Zone - Only for Creator */}
                {OfflineStore.getUser()?.id == chatData?.creator_user_id && (
                    <div className="bg-red-50 dark:bg-red-900/10 rounded-2xl p-6 border border-red-100 dark:border-red-900/30">
                        <h2 className="text-lg font-bold text-red-600 dark:text-red-400 mb-2 flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5" />
                            Danger Zone
                        </h2>
                        <p className="text-sm text-red-600/80 dark:text-red-400/80 mb-4">
                            Deleting this chat will permanently remove all associated transactions and data. This action cannot be undone.
                        </p>
                        <button
                            onClick={() => setIsDeleteModalOpen(true)}
                            className="w-full py-3 bg-white dark:bg-gray-800 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                        >
                            <Trash2 className="w-5 h-5" />
                            Delete Ledger
                        </button>
                    </div>
                )}
            </main>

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
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete Ledger?</h2>
                            <p className="text-gray-500 dark:text-gray-400 mb-6">Are you sure you want to delete this chat? This action cannot be undone.</p>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setIsDeleteModalOpen(false)}
                                    className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleDelete}
                                    className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold shadow-lg shadow-red-500/30"
                                >
                                    Delete
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Disconnect Confirmation Modal */}
            <AnimatePresence>
                {isDisconnectModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl text-center"
                        >
                            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                {OfflineStore.getUser()?.id == chatData?.creator_user_id ? (
                                    <User className="w-6 h-6 text-red-600 dark:text-red-400" />
                                ) : (
                                    <LogOut className="w-6 h-6 text-red-600 dark:text-red-400" />
                                )}
                            </div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                                {OfflineStore.getUser()?.id == chatData?.creator_user_id ? 'Remove User?' : 'Leave Chat?'}
                            </h2>
                            <p className="text-gray-500 dark:text-gray-400 mb-6">
                                {OfflineStore.getUser()?.id == chatData?.creator_user_id
                                    ? 'Are you sure you want to remove the connected user? They will lose access to this chat.'
                                    : 'Are you sure you want to leave this chat? You will lose access to all transactions.'}
                            </p>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setIsDisconnectModalOpen(false)}
                                    className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmDisconnect}
                                    className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold shadow-lg shadow-red-500/30"
                                >
                                    {OfflineStore.getUser()?.id == chatData?.creator_user_id ? 'Remove' : 'Leave'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <BottomDock />
        </div>
    );
}
