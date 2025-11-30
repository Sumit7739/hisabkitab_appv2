import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Edit2, Save, X, Phone, Calendar, FileText, CreditCard, User, Info, Moon, Sun, Trash2 } from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';
import BottomDock from '../components/BottomDock';

export default function ClientProfile() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [client, setClient] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [formData, setFormData] = useState({});
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        fetchClient();
        // Check initial theme
        if (document.documentElement.classList.contains('dark')) {
            setIsDarkMode(true);
        }
    }, [id]);

    const toggleTheme = () => {
        if (isDarkMode) {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
            setIsDarkMode(false);
        } else {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
            setIsDarkMode(true);
        }
    };

    const fetchClient = async () => {
        try {
            const { data } = await endpoints.getClient(id);
            setClient(data.client);
            setFormData(data.client);
        } catch (error) {
            console.error("Failed to fetch client", error);
            alert("Client not found");
            navigate('/admin');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSave = async () => {
        try {
            await endpoints.updateClient(id, formData);
            setClient(formData);
            setIsEditing(false);
            toast.success("Client updated successfully!");
        } catch (error) {
            console.error("Failed to update client", error);
            toast.error("Failed to update client");
        }
    };

    const handleDelete = async () => {
        try {
            await endpoints.deleteClient(id);
            toast.success("Client deleted successfully!");
            navigate('/admin');
        } catch (error) {
            console.error("Failed to delete client", error);
            toast.error("Failed to delete client");
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

    const sections = [
        {
            title: "Personal Information",
            icon: <User className="w-5 h-5 text-blue-500" />,
            fields: [
                { label: 'Name', name: 'name', type: 'text', required: true },
                { label: 'Phone Number', name: 'phone_number', type: 'tel', icon: <Phone className="w-4 h-4" /> },
                { label: 'Date of Birth', name: 'dob', type: 'date', icon: <Calendar className="w-4 h-4" /> },
            ]
        },
        {
            title: "Policy Details",
            icon: <FileText className="w-5 h-5 text-purple-500" />,
            fields: [
                { label: 'Policy Number', name: 'policy_number', type: 'text', required: true },
                { label: 'Policy Type', name: 'policy_type', type: 'select', options: ['quarterly', 'half-yearly', 'yearly'] },
                { label: 'Table Number', name: 'table_no', type: 'text' },
            ]
        },
        {
            title: "Financials",
            icon: <CreditCard className="w-5 h-5 text-green-500" />,
            fields: [
                { label: 'Premium Amount', name: 'premium_amount', type: 'number', step: '0.01' },
                { label: 'Amount Paid', name: 'amount_paid', type: 'number', step: '0.01' },
                { label: 'Survival Benefit (SB)', name: 'sb', type: 'number', step: '0.01' },
            ]
        },
        {
            title: "Important Dates",
            icon: <Calendar className="w-5 h-5 text-orange-500" />,
            fields: [
                { label: 'Opening Date', name: 'opening_date', type: 'date' },
                { label: 'Last Payment Date', name: 'last_payment_date', type: 'date' },
                { label: 'Next Premium Date', name: 'next_premium', type: 'date' },
                { label: 'Maturity Date', name: 'maturity_date', type: 'date' },
            ]
        },
        {
            title: "Notes",
            icon: <Info className="w-5 h-5 text-gray-500" />,
            fields: [
                { label: 'Notes', name: 'notes', type: 'textarea' },
            ]
        }
    ];

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-32">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30 transition-colors">
                <div className="max-w-2xl mx-auto px-4 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate('/admin')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                            <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                        </button>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Client Profile</h1>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                            {isDarkMode ? <Sun className="w-5 h-5 text-yellow-500" /> : <Moon className="w-5 h-5 text-gray-600" />}
                        </button>
                        {!isEditing && (
                            <button
                                onClick={() => setIsDeleteModalOpen(true)}
                                className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                                title="Delete Client"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                        )}
                        {!isEditing ? (
                            <button onClick={() => setIsEditing(true)} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20">
                                <Edit2 className="w-4 h-4" /> <span className="hidden sm:inline">Edit</span>
                            </button>
                        ) : (
                            <div className="flex gap-2">
                                <button onClick={() => setIsEditing(false)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors">
                                    <X className="w-6 h-6" />
                                </button>
                                <button onClick={handleSave} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors shadow-lg shadow-green-600/20">
                                    <Save className="w-4 h-4" /> <span className="hidden sm:inline">Save</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
                {/* Profile Card Header */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-500/20 relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/10 rounded-full -ml-10 -mb-10 blur-xl"></div>

                    <div className="relative z-10 flex items-center gap-6">
                        <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center text-3xl font-bold border border-white/30">
                            {client?.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold">{client?.name}</h2>
                            <p className="text-indigo-100 flex items-center gap-2 mt-1">
                                <FileText className="w-4 h-4" /> {client?.policy_number}
                            </p>
                            <div className="mt-3 inline-flex px-3 py-1 bg-white/20 rounded-lg text-xs font-medium backdrop-blur-sm border border-white/10 capitalize">
                                {client?.policy_type} Plan
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Sections */}
                {sections.map((section, idx) => (
                    <motion.div
                        key={section.title}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700"
                    >
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl">
                                {section.icon}
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{section.title}</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {section.fields.map((field) => (
                                <div key={field.name} className={field.name === 'notes' ? 'md:col-span-2' : ''}>
                                    <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wider">
                                        {field.label}
                                    </label>
                                    {isEditing ? (
                                        field.type === 'select' ? (
                                            <select
                                                name={field.name}
                                                value={formData[field.name] || ''}
                                                onChange={handleChange}
                                                className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary transition-all text-gray-900 dark:text-white"
                                            >
                                                {field.options.map(opt => (
                                                    <option key={opt} value={opt} className="capitalize">{opt}</option>
                                                ))}
                                            </select>
                                        ) : field.type === 'textarea' ? (
                                            <textarea
                                                name={field.name}
                                                value={formData[field.name] || ''}
                                                onChange={handleChange}
                                                rows="3"
                                                className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary transition-all text-gray-900 dark:text-white"
                                            />
                                        ) : (
                                            <input
                                                type={field.type}
                                                name={field.name}
                                                value={formData[field.name] || ''}
                                                onChange={handleChange}
                                                className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary transition-all text-gray-900 dark:text-white"
                                            />
                                        )
                                    ) : (
                                        <div className="text-gray-900 dark:text-white font-medium text-lg min-h-[28px] break-words">
                                            {formData[field.name] ? (
                                                field.name.includes('amount') || field.name === 'sb' ?
                                                    `₹${parseFloat(formData[field.name]).toLocaleString()}` :
                                                    formData[field.name]
                                            ) : (
                                                <span className="text-gray-300 dark:text-gray-600 text-sm italic">Not provided</span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </motion.div>
                ))}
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
                            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Trash2 className="w-8 h-8 text-red-600 dark:text-red-400" />
                            </div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete Client?</h2>
                            <p className="text-gray-500 dark:text-gray-400 mb-6">
                                Are you sure you want to delete <span className="font-semibold text-gray-900 dark:text-white">"{client?.name}"</span>? This action cannot be undone.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setIsDeleteModalOpen(false)}
                                    className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleDelete}
                                    className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold shadow-lg shadow-red-600/30 hover:bg-red-700 transition-colors"
                                >
                                    Delete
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
