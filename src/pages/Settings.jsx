import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Bell, Shield, HelpCircle, LogOut, Moon, Sun, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { OfflineStore } from '../lib/store';
import BottomDock from '../components/BottomDock';

export default function Settings() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        const userData = OfflineStore.getUser();
        if (!userData) {
            navigate('/login');
            return;
        }
        setUser(userData);

        if (localStorage.getItem('theme') === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            setIsDarkMode(true);
        }
    }, [navigate]);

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

    const handleLogout = () => {
        OfflineStore.removeToken();
        navigate('/login');
    };

    const settingsGroups = [
        {
            title: "Account",
            items: [
                { icon: <User className="w-5 h-5" />, label: "Profile Information", action: () => navigate('/profile') },
                { icon: <Bell className="w-5 h-5" />, label: "Notifications", action: () => navigate('/notifications') },
            ]
        },
        {
            title: "Security",
            items: [
                { icon: <Shield className="w-5 h-5" />, label: "Change Password", action: () => navigate('/change-password') },
            ]
        },
        {
            title: "Preferences",
            items: [
                {
                    icon: isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />,
                    label: "Dark Mode",
                    action: toggleTheme,
                    toggle: true,
                    value: isDarkMode
                },
            ]
        },
        {
            title: "Help & Support",
            items: [
                { icon: <HelpCircle className="w-5 h-5" />, label: "Changelog", action: () => navigate('/changelog') },
                { icon: <Shield className="w-5 h-5" />, label: "Privacy Policy", action: () => navigate('/privacy-policy') },
                { icon: <HelpCircle className="w-5 h-5" />, label: "Terms of Service", action: () => navigate('/terms-of-service') },
            ]
        }
    ];

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-32">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-md mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                    </button>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">Settings</h1>
                </div>
            </header>

            <main className="max-w-md mx-auto px-4 py-6 space-y-6">
                {/* Profile Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4"
                >
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-2xl font-bold text-primary">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{user?.name}</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{user?.email || user?.phone}</p>
                        <div className="mt-1 inline-flex px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs font-medium text-gray-600 dark:text-gray-300 capitalize">
                            {user?.role} Account
                        </div>
                    </div>
                </motion.div>

                {/* Settings Groups */}
                {settingsGroups.map((group, idx) => (
                    <motion.div
                        key={group.title}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                    >
                        <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 ml-2">
                            {group.title}
                        </h3>
                        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                            {group.items.map((item, i) => (
                                <div key={item.label}>
                                    <button
                                        onClick={item.action}
                                        className="w-full p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors text-left"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="text-gray-500 dark:text-gray-400">
                                                {item.icon}
                                            </div>
                                            <span className="font-medium text-gray-900 dark:text-white">{item.label}</span>
                                        </div>
                                        {item.toggle ? (
                                            <div className={`w-11 h-6 rounded-full transition-colors relative ${item.value ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-600'}`}>
                                                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${item.value ? 'left-6' : 'left-1'}`} />
                                            </div>
                                        ) : (
                                            <ChevronRight className="w-5 h-5 text-gray-400" />
                                        )}
                                    </button>
                                    {i < group.items.length - 1 && (
                                        <div className="h-px bg-gray-100 dark:bg-gray-700 mx-4" />
                                    )}
                                </div>
                            ))}
                        </div>
                    </motion.div>
                ))}

                {/* Logout Button */}
                <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    onClick={handleLogout}
                    className="w-full p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                >
                    <LogOut className="w-5 h-5" />
                    Log Out
                </motion.button>

                <div className="text-center text-xs text-gray-400 pb-4">
                    <br />
                    v2.4.1
                    <br />
                    <p className="text-xs mt-2">Created by <strong className='text-primary'>Sumit Srivastava</strong></p>
                </div>
            </main>

            <BottomDock />
        </div>
    );
}
