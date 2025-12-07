import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Users, UserPlus, X, Calendar, TrendingUp, AlertTriangle } from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import { useNavigate } from 'react-router-dom';
import BottomDock from '../components/BottomDock';
import toast from 'react-hot-toast';

export default function GroupsDashboard() {
    const navigate = useNavigate();
    const [groups, setGroups] = useState([]);
    const [filteredGroups, setFilteredGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentUser, setCurrentUser] = useState(null);

    // Modals
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
    const [newGroupName, setNewGroupName] = useState('');
    const [joinOTP, setJoinOTP] = useState('');

    useEffect(() => {
        const user = OfflineStore.getUser();
        if (!user) {
            navigate('/login');
            return;
        }
        setCurrentUser(user);
        fetchGroups();
    }, [navigate]);

    const fetchGroups = async () => {
        setLoading(true);
        try {
            const { data } = await endpoints.getGroups();
            setGroups(data.groups || []);
            setFilteredGroups(data.groups || []);
        } catch (error) {
            console.error("Failed to load groups", error);
            toast.error("Failed to load groups");
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        const query = e.target.value.toLowerCase();
        setSearchQuery(query);
        const filtered = groups.filter(group =>
            group.group_name.toLowerCase().includes(query)
        );
        setFilteredGroups(filtered);
    };

    const handleCreateGroup = async (e) => {
        e.preventDefault();
        if (!newGroupName.trim()) {
            toast.error("Please enter a group name");
            return;
        }

        try {
            const { data } = await endpoints.createGroup({ name: newGroupName });
            toast.success("Group created successfully!");
            setIsCreateModalOpen(false);
            setNewGroupName('');
            fetchGroups();
            // Navigate to the new group
            navigate(`/group/${data.group_id}`);
        } catch (error) {
            console.error("Failed to create group", error);
            toast.error(error.response?.data?.message || "Failed to create group");
        }
    };

    const handleJoinGroup = async (e) => {
        e.preventDefault();
        if (!joinOTP.trim()) {
            toast.error("Please enter the invite code");
            return;
        }

        try {
            const { data } = await endpoints.joinGroup({ otp: joinOTP });
            toast.success(`Joined ${data.group_name} successfully!`);
            setIsJoinModalOpen(false);
            setJoinOTP('');
            fetchGroups();
            // Navigate to the joined group
            navigate(`/group/${data.group_id}`);
        } catch (error) {
            console.error("Failed to join group", error);
            toast.error(error.response?.data?.message || "Failed to join group");
        }
    };

    const getBalanceColor = (credits, debits) => {
        const balance = credits - debits;
        if (balance > 0) return 'text-green-600 dark:text-green-400';
        if (balance < 0) return 'text-red-600 dark:text-red-400';
        return 'text-yellow-600 dark:text-yellow-400';
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-32 relative">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-md mx-auto px-4 py-4 flex justify-between items-center">
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Groups</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Split expenses with friends</p>
                    </div>
                </div>
            </header>

            {/* Development Banner */}
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border-b border-yellow-100 dark:border-yellow-900/50 px-4 py-2">
                <div className="max-w-md mx-auto flex gap-2 items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-yellow-600 dark:text-yellow-500" />
                    <p className="text-xs font-medium text-yellow-800 dark:text-yellow-200 whitespace-nowrap">
                        Beta: This feature is still in development.
                    </p>
                </div>
            </div>

            <main className="max-w-md mx-auto px-4 py-6 space-y-6">
                {/* Search Bar */}
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search groups..."
                        value={searchQuery}
                        onChange={handleSearch}
                        className="w-full pl-12 pr-4 py-3 rounded-xl bg-white dark:bg-gray-800 border-none shadow-sm focus:ring-2 focus:ring-primary outline-none transition-all text-gray-900 dark:text-white"
                    />
                </div>

                {/* Group List */}
                <div className="space-y-3">
                    {filteredGroups.length === 0 && !loading ? (
                        <div className="text-center py-10 text-gray-500">
                            <Users className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                            <p className="font-medium">No groups yet</p>
                            <p className="text-sm mt-2">Create or join a group to get started!</p>
                        </div>
                    ) : (
                        filteredGroups.map((group, i) => {
                            const balance = group.total_credits - group.total_debits;
                            const isOwed = balance > 0;
                            const isDebt = balance < 0;

                            return (
                                <motion.div
                                    key={group.group_id}
                                    onClick={() => navigate(`/group/${group.group_id}`)}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className={`p-5 rounded-2xl shadow-sm border transition-all hover:shadow-md cursor-pointer ${
                                        isOwed ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-100 dark:from-green-900/20 dark:to-emerald-900/20 dark:border-green-900/50' :
                                        isDebt ? 'bg-gradient-to-br from-red-50 to-orange-50 border-red-100 dark:from-red-900/20 dark:to-orange-900/20 dark:border-red-900/50' :
                                        'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700'
                                    }`}
                                >
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-sm ${
                                                isOwed ? 'bg-gradient-to-br from-green-500 to-emerald-600' :
                                                isDebt ? 'bg-gradient-to-br from-red-500 to-orange-600' :
                                                'bg-gradient-to-br from-primary to-purple-600'
                                            }`}>
                                                {group.group_name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <div className="font-bold text-gray-900 dark:text-white text-lg">
                                                    {group.group_name}
                                                </div>
                                                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                                    <Users className="w-3 h-3" />
                                                    {group.member_count} {group.member_count === 1 ? 'member' : 'members'}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs font-medium opacity-70 mb-0.5 text-gray-600 dark:text-gray-300">
                                                {isOwed ? 'You are owed' : isDebt ? 'You owe' : 'Settled'}
                                            </p>
                                            <div className={`font-bold text-lg ${
                                                isOwed ? 'text-green-600 dark:text-green-400' :
                                                isDebt ? 'text-red-600 dark:text-red-400' :
                                                'text-gray-400 dark:text-gray-500'
                                            }`}>
                                                {balance === 0 ? 'All Good' : `₹${Math.abs(balance).toFixed(2)}`}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex gap-4 text-xs text-gray-500 dark:text-gray-400 pt-3 border-t border-gray-200/50 dark:border-gray-700/50">
                                        <div className="flex items-center gap-1">
                                            <TrendingUp className="w-3 h-3" />
                                            {group.transaction_count} transactions
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Calendar className="w-3 h-3" />
                                            {new Date(group.created_at).toLocaleDateString()}
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })
                    )}
                </div>
            </main>

            {/* Floating Action Buttons */}
            <div className="fixed bottom-24 right-6 flex flex-col gap-4 z-20">
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsJoinModalOpen(true)}
                    className="w-14 h-14 bg-white dark:bg-gray-800 text-primary border border-gray-200 dark:border-gray-700 rounded-full shadow-lg flex items-center justify-center"
                    title="Join Group"
                >
                    <UserPlus className="w-6 h-6" />
                </motion.button>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsCreateModalOpen(true)}
                    className="w-14 h-14 bg-primary text-white rounded-full shadow-xl shadow-primary/40 flex items-center justify-center"
                    title="Create Group"
                >
                    <Plus className="w-8 h-8" />
                </motion.button>
            </div>

            {/* Create Group Modal */}
            <AnimatePresence>
                {isCreateModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl"
                        >
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Create Group</h2>
                                <button onClick={() => setIsCreateModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <form onSubmit={handleCreateGroup} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Group Name</label>
                                    <input
                                        type="text"
                                        required
                                        autoFocus
                                        value={newGroupName}
                                        onChange={(e) => setNewGroupName(e.target.value)}
                                        className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                        placeholder="e.g., Trip to Goa, Office Lunch"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className="w-full py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/30 hover:bg-primary/90 transition-colors"
                                >
                                    Create Group
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Join Group Modal */}
            <AnimatePresence>
                {isJoinModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md p-8 shadow-2xl"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Join Group</h2>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Enter the 6-digit invite code</p>
                                </div>
                                <button onClick={() => setIsJoinModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <form onSubmit={handleJoinGroup} className="space-y-6">
                                <div>
                                    <div className="flex gap-2 justify-center mb-4">
                                        {[0, 1, 2, 3, 4, 5].map((index) => (
                                            <input
                                                key={index}
                                                type="text"
                                                maxLength={1}
                                                value={joinOTP[index] || ''}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (!/^\d*$/.test(value)) return;

                                                    const newOTP = joinOTP.split('');
                                                    newOTP[index] = value;
                                                    setJoinOTP(newOTP.join(''));

                                                    // Auto-focus next input
                                                    if (value && index < 5) {
                                                        const nextInput = e.target.parentElement.children[index + 1];
                                                        if (nextInput) nextInput.focus();
                                                    }
                                                }}
                                                onKeyDown={(e) => {
                                                    // Handle backspace
                                                    if (e.key === 'Backspace' && !joinOTP[index] && index > 0) {
                                                        const prevInput = e.target.parentElement.children[index - 1];
                                                        if (prevInput) prevInput.focus();
                                                    }
                                                }}
                                                className="w-12 h-14 text-center text-2xl font-bold rounded-xl bg-gray-50 dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-gray-900 dark:text-white"
                                                autoFocus={index === 0}
                                            />
                                        ))}
                                    </div>

                                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
                                        <div className="flex gap-3">
                                            <div className="flex-shrink-0">
                                                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/40 rounded-full flex items-center justify-center">
                                                    <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
                                                    Multiple users can join
                                                </p>
                                                <p className="text-xs text-blue-700 dark:text-blue-300">
                                                    The same invite code can be shared with all group members. The group creator will manage all members.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={joinOTP.length !== 6}
                                    className="w-full py-4 bg-primary text-white rounded-xl font-bold text-lg shadow-lg shadow-primary/30 hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Join Group
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <BottomDock />
        </div>
    );
}
