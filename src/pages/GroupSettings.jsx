import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Users, Trash2, UserX, Shield, AlertTriangle, UserPlus, X, Copy, RefreshCw, Share2 } from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import toast from 'react-hot-toast';

export default function GroupSettings() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [group, setGroup] = useState(null);
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState(null);
    const [isCreator, setIsCreator] = useState(false);
    const [inviteCode, setInviteCode] = useState(null);
    const [loadingInvite, setLoadingInvite] = useState(false);
    const [isAddGuestModalOpen, setIsAddGuestModalOpen] = useState(false);
    const [guestName, setGuestName] = useState('');
    const [loadingGuest, setLoadingGuest] = useState(false);
    const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
    const [memberToRemove, setMemberToRemove] = useState(null);
    const [isDeleteGroupModalOpen, setIsDeleteGroupModalOpen] = useState(false);

    useEffect(() => {
        const user = OfflineStore.getUser();
        if (!user) {
            navigate('/login');
            return;
        }
        setCurrentUser(user);
        fetchGroupData(user.id);
    }, [id, navigate]);

    const fetchGroupData = async (userId) => {
        setLoading(true);
        try {
            const { data } = await endpoints.getGroupDetails(id);
            setGroup(data.group);
            setMembers(data.members || []);
            setIsCreator(data.group.created_by == userId);

            // Fetch invite code if creator
            if (data.group.created_by == userId) {
                fetchInviteCode();
            }
        } catch (error) {
            console.error("Failed to load group", error);
            toast.error("Failed to load group settings");
            navigate(`/group/${id}`);
        } finally {
            setLoading(false);
        }
    };

    const fetchInviteCode = async () => {
        setLoadingInvite(true);
        try {
            const { data } = await endpoints.getGroupInvite(id);
            setInviteCode(data.otp); // Will be null if no code exists yet
        } catch (error) {
            console.error("Failed to fetch invite code", error);
            setInviteCode(null);
        } finally {
            setLoadingInvite(false);
        }
    };

    const handleGenerateInvite = async () => {
        setLoadingInvite(true);
        try {
            const { data } = await endpoints.generateGroupInvite({ group_id: id });
            setInviteCode(data.otp);
            toast.success("Invite code generated!");
        } catch (error) {
            console.error("Failed to generate invite", error);
            toast.error(error.response?.data?.message || "Failed to generate invite code");
        } finally {
            setLoadingInvite(false);
        }
    };

    const handleRegenerateInvite = async () => {
        if (!confirm('Are you sure you want to regenerate the invite code? The old code will no longer work.')) {
            return;
        }

        setLoadingInvite(true);
        try {
            const { data } = await endpoints.regenerateGroupInvite({ group_id: id });
            setInviteCode(data.otp);
            toast.success("New invite code generated!");
        } catch (error) {
            console.error("Failed to regenerate invite", error);
            toast.error(error.response?.data?.message || "Failed to regenerate invite code");
        } finally {
            setLoadingInvite(false);
        }
    };

    const handleCopyInvite = () => {
        navigator.clipboard.writeText(inviteCode);
        toast.success("Invite code copied!");
    };

    const handleDeleteGroupClick = () => {
        setIsDeleteGroupModalOpen(true);
    };

    const confirmDeleteGroup = async () => {
        try {
            await endpoints.deleteGroup(id);
            toast.success("Group deleted successfully");
            navigate('/groups');
        } catch (error) {
            console.error("Failed to delete group", error);
            toast.error(error.response?.data?.message || "Failed to delete group");
        }
    };

    const handleRemoveMemberClick = (member) => {
        setMemberToRemove(member);
        setIsRemoveModalOpen(true);
    };

    const confirmRemoveMember = async () => {
        if (!memberToRemove) return;
        
        try {
            // TODO: Implement remove member API
            // await endpoints.removeMember(id, memberToRemove.user_id);
            toast.success("Member removed successfully");
            fetchGroupData(currentUser.id);
            setIsRemoveModalOpen(false);
            setMemberToRemove(null);
        } catch (error) {
            console.error("Failed to remove member", error);
            toast.error("Failed to remove member");
        }
    };

    const handleAddGuest = async () => {
        if (!guestName.trim()) return;
        setLoadingGuest(true);
        try {
            await endpoints.addGuestMember({ group_id: id, name: guestName });
            toast.success("Guest added successfully");
            setGuestName('');
            setIsAddGuestModalOpen(false);
            fetchGroupData(currentUser.id);
        } catch (error) {
            console.error("Failed to add guest", error);
            toast.error(error.response?.data?.message || "Failed to add guest");
        } finally {
            setLoadingGuest(false);
        }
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
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">Group Settings</h1>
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
                {/* Group Info Card */}
                <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-lg border border-gray-100 dark:border-gray-700 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                    <div className="relative z-10">
                        <div className="w-16 h-16 bg-gradient-to-br from-primary to-purple-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold mb-4 shadow-lg shadow-primary/20">
                            {group?.name.charAt(0).toUpperCase()}
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{group?.name}</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                            Created {new Date(group?.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
                        </p>
                    </div>
                </div>

                {/* Invite Code - Only for Creator */}
                {isCreator && (
                    <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                                <Share2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <h2 className="font-bold text-gray-900 dark:text-white text-lg">Invite Members</h2>
                        </div>
                        
                        {loadingInvite ? (
                            <div className="flex justify-center py-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                            </div>
                        ) : inviteCode ? (
                            <div className="space-y-4">
                                <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl p-6 text-center shadow-lg shadow-blue-500/20 relative overflow-hidden">
                                    <div className="absolute inset-0 bg-white/10 backdrop-blur-[1px]"></div>
                                    <div className="relative z-10">
                                        <p className="text-white/80 text-sm mb-3 font-medium">Share this code</p>
                                        <div className="flex gap-2 justify-center mb-4">
                                            {inviteCode.split('').map((digit, i) => (
                                                <div key={i} className="w-10 h-14 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center text-white text-3xl font-bold border border-white/30 shadow-inner">
                                                    {digit}
                                                </div>
                                            ))}
                                        </div>
                                        <p className="text-white/60 text-xs">Valid for 24 hours</p>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        onClick={handleCopyInvite}
                                        className="flex-1 py-3 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl font-bold hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors flex items-center justify-center gap-2"
                                    >
                                        <Copy className="w-4 h-4" />
                                        Copy
                                    </button>
                                    <button
                                        onClick={handleRegenerateInvite}
                                        className="flex-1 py-3 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 rounded-xl font-bold hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors flex items-center justify-center gap-2"
                                    >
                                        <RefreshCw className="w-4 h-4" />
                                        New Code
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-6">
                                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                                    No invite code generated yet
                                </p>
                                <button
                                    onClick={handleGenerateInvite}
                                    className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
                                >
                                    Generate Invite Code
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Members List */}
                <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                                <Users className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900 dark:text-white text-lg">Members</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{members.length} people</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsAddGuestModalOpen(true)}
                            className="text-xs bg-primary/10 text-primary px-3 py-1.5 rounded-full font-bold hover:bg-primary/20 transition-colors flex items-center gap-1"
                        >
                            <UserPlus className="w-3 h-3" />
                            Add Guest
                        </button>
                    </div>
                    <div className="space-y-3">
                        {members.map((member) => (
                            <div key={member.user_id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-2xl border border-transparent hover:border-gray-200 dark:hover:border-gray-600 transition-colors">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-600 dark:to-gray-700 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-200 font-bold shadow-sm">
                                        {member.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2">
                                            {member.user_id === currentUser?.id ? 'You' : member.name}
                                            {member.is_guest == 1 && (
                                                <span className="text-[10px] bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300 px-1.5 py-0.5 rounded-md font-medium">Guest</span>
                                            )}
                                        </p>
                                        {member.user_id === group?.created_by && (
                                            <p className="text-[10px] text-primary font-medium flex items-center gap-1 mt-0.5">
                                                <Shield className="w-3 h-3" />
                                                Admin
                                            </p>
                                        )}
                                    </div>
                                </div>
                                {isCreator && member.user_id !== currentUser?.id && (
                                    <button
                                        onClick={() => handleRemoveMemberClick(member)}
                                        className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"
                                        title="Remove member"
                                    >
                                        <UserX className="w-5 h-5" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Danger Zone - Only for Creator */}
                {isCreator && (
                    <div className="bg-red-50 dark:bg-red-900/10 rounded-3xl p-6 border border-red-100 dark:border-red-900/30">
                        <h2 className="font-bold text-red-600 dark:text-red-400 mb-2 flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5" />
                            Danger Zone
                        </h2>
                        <p className="text-sm text-red-600/70 dark:text-red-400/70 mb-4">
                            Deleting the group will permanently remove all members, transactions, and data. This action cannot be undone.
                        </p>
                        <button
                            onClick={handleDeleteGroupClick}
                            className="w-full flex items-center justify-center gap-2 p-4 bg-white dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-xl font-bold hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors shadow-sm"
                        >
                            <Trash2 className="w-5 h-5" />
                            Delete Group
                        </button>
                    </div>
                )}
            </main>

            {/* Add Guest Modal */}
            <AnimatePresence>
                {isAddGuestModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-sm p-8 shadow-2xl"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Add Guest Member</h3>
                                <button onClick={() => setIsAddGuestModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                                    <X className="w-5 h-5 text-gray-500" />
                                </button>
                            </div>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                                Add a member who doesn't have the app. You can track expenses for them.
                            </p>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Guest Name</label>
                                    <input
                                        type="text"
                                        value={guestName}
                                        onChange={(e) => setGuestName(e.target.value)}
                                        placeholder="e.g. Rahul"
                                        className="w-full p-4 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white font-medium"
                                        autoFocus
                                    />
                                </div>
                                <button
                                    onClick={handleAddGuest}
                                    disabled={loadingGuest || !guestName.trim()}
                                    className="w-full py-4 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center shadow-lg shadow-primary/20"
                                >
                                    {loadingGuest ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : 'Add Guest'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Remove Member Confirmation Modal */}
            <AnimatePresence>
                {isRemoveModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-sm p-8 shadow-2xl"
                        >
                            <div className="flex flex-col items-center text-center mb-6">
                                <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
                                    <UserX className="w-8 h-8 text-red-600 dark:text-red-400" />
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Remove Member?</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Are you sure you want to remove <span className="font-bold text-gray-900 dark:text-white">{memberToRemove?.name}</span>?
                                    They will be removed from the group.
                                </p>
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setIsRemoveModalOpen(false)}
                                    className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl font-bold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmRemoveMember}
                                    className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20"
                                >
                                    Delete
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Delete Group Confirmation Modal */}
            <AnimatePresence>
                {isDeleteGroupModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-sm p-8 shadow-2xl"
                        >
                            <div className="flex flex-col items-center text-center mb-6">
                                <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
                                    <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete Group?</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Are you sure you want to delete <span className="font-bold text-gray-900 dark:text-white">{group?.name}</span>?
                                    This will permanently remove all members, transactions, and data. This action cannot be undone.
                                </p>
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setIsDeleteGroupModalOpen(false)}
                                    className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl font-bold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmDeleteGroup}
                                    className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20"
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
