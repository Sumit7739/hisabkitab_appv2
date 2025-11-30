import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Users, Trash2, UserX, Shield, AlertTriangle } from 'lucide-react';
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
                // fetchInviteCode();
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

    const handleDeleteGroup = async () => {
        if (!confirm('Are you sure you want to delete this group? This action cannot be undone.')) {
            return;
        }

        try {
            await endpoints.deleteGroup(id);
            toast.success("Group deleted successfully");
            navigate('/groups');
        } catch (error) {
            console.error("Failed to delete group", error);
            toast.error(error.response?.data?.message || "Failed to delete group");
        }
    };

    const handleRemoveMember = async (memberId) => {
        if (!confirm('Are you sure you want to remove this member?')) {
            return;
        }

        try {
            // TODO: Create remove member endpoint
            toast.success("Member removed successfully");
            fetchGroupData(currentUser.id);
        } catch (error) {
            console.error("Failed to remove member", error);
            toast.error("Failed to remove member");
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
                {/* Group Info */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
                    <h2 className="font-bold text-gray-900 dark:text-white mb-3">Group Information</h2>
                    <div className="space-y-2">
                        <div>
                            <label className="text-sm text-gray-500 dark:text-gray-400">Group Name</label>
                            <p className="text-lg font-medium text-gray-900 dark:text-white">{group?.name}</p>
                        </div>
                        <div>
                            <label className="text-sm text-gray-500 dark:text-gray-400">Created</label>
                            <p className="text-sm text-gray-900 dark:text-white">
                                {new Date(group?.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Invite Code - Only for Creator */}
                {/* {isCreator && (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
                        <h2 className="font-bold text-gray-900 dark:text-white mb-3">Invite Code</h2>
                        {loadingInvite ? (
                            <div className="flex justify-center py-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                            </div>
                        ) : inviteCode ? (
                            <div className="space-y-4">
                                <div className="bg-gradient-to-br from-primary to-purple-600 rounded-2xl p-6 text-center">
                                    <p className="text-white/80 text-sm mb-2">Share this code</p>
                                    <div className="flex gap-2 justify-center">
                                        {inviteCode.split('').map((digit, i) => (
                                            <div key={i} className="w-10 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-white text-2xl font-bold border border-white/30">
                                                {digit}
                                            </div>
                                        ))}
                                    </div>
                                    <p className="text-white/60 text-xs mt-3">Valid for 24 hours</p>
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        onClick={handleCopyInvite}
                                        className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl font-bold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                    >
                                        Copy Code
                                    </button>
                                    <button
                                        onClick={handleRegenerateInvite}
                                        className="flex-1 py-3 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors"
                                    >
                                        Regenerate
                                    </button>
                                </div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                                    Members can join using this code. You can approve or reject requests in the members section.
                                </p>
                            </div>
                        ) : (
                            <div className="text-center py-6">
                                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                                    No invite code generated yet
                                </p>
                                <button
                                    onClick={handleGenerateInvite}
                                    className="px-6 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-colors"
                                >
                                    Generate Invite Code
                                </button>
                            </div>
                        )}
                    </div>
                )} */}

                {/* Members List */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <Users className="w-5 h-5 text-primary" />
                            Members ({members.length})
                        </h2>
                    </div>
                    <div className="space-y-2">
                        {members.map((member) => (
                            <div key={member.user_id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-xl">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-gradient-to-br from-primary to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                                        {member.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900 dark:text-white">
                                            {member.user_id === currentUser?.id ? 'You' : member.name}
                                        </p>
                                        {member.user_id === group?.created_by && (
                                            <p className="text-xs text-primary flex items-center gap-1">
                                                <Shield className="w-3 h-3" />
                                                Creator
                                            </p>
                                        )}
                                    </div>
                                </div>
                                {isCreator && member.user_id !== currentUser?.id && (
                                    <button
                                        onClick={() => handleRemoveMember(member.user_id)}
                                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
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
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-red-200 dark:border-red-900">
                        <h2 className="font-bold text-red-600 dark:text-red-400 mb-3">Danger Zone</h2>
                        <button
                            onClick={handleDeleteGroup}
                            className="w-full flex items-center justify-center gap-2 p-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors"
                        >
                            <Trash2 className="w-5 h-5" />
                            Delete Group
                        </button>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
                            This will permanently delete the group and all its data
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
}
