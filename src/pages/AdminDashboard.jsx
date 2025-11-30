import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Plus, Search, FileText, UserPlus } from 'lucide-react';
import { endpoints } from '../lib/api';
import { OfflineStore } from '../lib/store';
import { useNavigate } from 'react-router-dom';
import AddClientModal from '../components/AddClientModal';
import BottomDock from '../components/BottomDock';

export default function AdminDashboard() {
    const navigate = useNavigate();
    const [clients, setClients] = useState([]);
    const [filteredClients, setFilteredClients] = useState([]);
    const [totalClients, setTotalClients] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentUser, setCurrentUser] = useState(null);

    useEffect(() => {
        const user = OfflineStore.getUser();
        if (!user) {
            navigate('/login');
            return;
        }
        // Simple role check (in a real app, verify with backend)
        if (user.role !== 'admin') {
            // Redirect regular users to their dashboard if they try to access admin
            // For now, we'll just let them stay but maybe show limited view?
            // Or better, redirect to /dashboard
            // navigate('/dashboard'); 
        }
        setCurrentUser(user);
        fetchClients();
    }, [navigate]);

    const fetchClients = async () => {
        setLoading(true);
        try {
            const { data } = await endpoints.getClients();
            setClients(data.clients || []);
            setFilteredClients(data.clients || []);
            setTotalClients(data.total_clients || 0);
        } catch (error) {
            console.error("Failed to fetch clients", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        const query = e.target.value.toLowerCase();
        setSearchQuery(query);
        const filtered = clients.filter(client =>
            client.name.toLowerCase().includes(query) ||
            client.policy_number.toLowerCase().includes(query)
        );
        setFilteredClients(filtered);
    };

    const handleAddClient = async (clientData) => {
        try {
            await endpoints.addClient(clientData);
            fetchClients(); // Refresh list
        } catch (error) {
            console.error("Failed to add client", error);
            alert(error.response?.data?.message || "Failed to add client");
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
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Welcome, {currentUser?.name}</p>
                    </div>
                </div>
            </header>

            <main className="max-w-md mx-auto px-4 py-6 space-y-6">
                {/* Stats Card */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white shadow-lg shadow-blue-500/20 flex justify-between items-center"
                >
                    <div>
                        <div className="text-blue-100 text-sm font-medium mb-1">Total Clients</div>
                        <div className="text-3xl font-bold">{totalClients}</div>
                    </div>
                    <div className="bg-white/20 p-3 rounded-xl">
                        <Users className="w-8 h-8 text-white" />
                    </div>
                </motion.div>

                {/* Quick Actions */}
                <div className="grid grid-cols-2 gap-4">
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        onClick={() => navigate('/admin/users')}
                        className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer"
                    >
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                                <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                            </div>
                        </div>
                        <h3 className="font-bold text-gray-900 dark:text-white mb-1">User Management</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">View all app users</p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 }}
                        className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700"
                    >
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                                <FileText className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                            </div>
                        </div>
                        <h3 className="font-bold text-gray-900 dark:text-white mb-1">Total Clients</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{totalClients} clients</p>
                    </motion.div>
                </div>

                {/* Search Bar */}
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search by Name or Policy No..."
                        value={searchQuery}
                        onChange={handleSearch}
                        className="w-full pl-12 pr-4 py-3 rounded-xl bg-white dark:bg-gray-800 border-none shadow-sm focus:ring-2 focus:ring-primary outline-none transition-all text-gray-900 dark:text-white"
                    />
                </div>

                {/* Client List */}
                <div>
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Clients</h2>
                        <button onClick={() => setIsModalOpen(true)} className="text-sm text-primary font-medium flex items-center gap-1">
                            <UserPlus className="w-4 h-4" /> Add New
                        </button>
                    </div>

                    <div className="space-y-3">
                        {filteredClients.length === 0 && !loading ? (
                            <div className="text-center py-10 text-gray-500">No clients found.</div>
                        ) : (
                            filteredClients.map((client, i) => (
                                <motion.div
                                    key={client.id}
                                    onClick={() => navigate(`/admin/client/${client.id}`)}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer"
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="font-semibold text-gray-900 dark:text-white text-lg">{client.name}</div>
                                            <div className="text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-2">
                                                <FileText className="w-3 h-3" /> {client.policy_number}
                                            </div>
                                        </div>
                                        <div className="text-xs font-medium px-2 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg capitalize">
                                            {client.policy_type}
                                        </div>
                                    </div>
                                </motion.div>
                            ))
                        )}
                    </div>
                </div>
            </main>

            {/* Add Client Modal */}
            <AddClientModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleAddClient}
            />

            <BottomDock />
        </div>
    );
}
