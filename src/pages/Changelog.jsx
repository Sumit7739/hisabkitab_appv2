import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles, TrendingUp, Zap, Bug, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Changelog() {
    const navigate = useNavigate();

    const releases = [
        {
            version: "v2.4.1",
            date: "December 8, 2024",
            type: "major",
            changes: [
                {
                    category: "Analytics Overhaul",
                    icon: <TrendingUp className="w-4 h-4" />,
                    color: "blue",
                    items: [
                        "Complete redesign of Income, Expense, and Debt Analytics pages",
                        "Changed from monthly to daily data visualization for current month",
                        "Added comprehensive charts: Area, Line, Pie, and Bar charts",
                        "Implemented single gradient summary cards for cleaner UI",
                        "Added detailed transaction breakdown with source labels (Wallet/Chat/Group)",
                        "Premium collapsible UI for daily expense breakdown",
                        "Fixed empty chart issues by removing zero-filled data",
                        "Added proper initial balance support in analytics calculations"
                    ]
                },
                {
                    category: "UI/UX Improvements",
                    icon: <Sparkles className="w-4 h-4" />,
                    color: "purple",
                    items: [
                        "Redesigned expense breakdown with spacious, mobile-first design",
                        "Added collapsible days with smooth animations",
                        "Implemented color-coded transaction type icons",
                        "Enhanced visual hierarchy with proper spacing and typography",
                        "Added dark mode support for all new components",
                        "Improved card alignment and responsiveness across all analytics pages"
                    ]
                },
                {
                    category: "Bug Fixes",
                    icon: <Bug className="w-4 h-4" />,
                    color: "red",
                    items: [
                        "Fixed React Hooks order violation in ExpenseAnalytics",
                        "Fixed SQL error in global analytics debt calculations",
                        "Fixed Transaction Frequency chart showing empty data",
                        "Fixed debt analytics main card showing ₹0.00",
                        "Fixed wallet balance not including initial balance",
                        "Resolved chart axis mismatches (month vs day)"
                    ]
                },
                {
                    category: "Backend Improvements",
                    icon: <Zap className="w-4 h-4" />,
                    color: "yellow",
                    items: [
                        "Updated analytics endpoints to provide daily transaction details",
                        "Added source labels (wallet/chat/group) to expense data",
                        "Implemented proper subquery structure for debt calculations",
                        "Added initial_balance to global analytics response",
                        "Optimized SQL queries for better performance"
                    ]
                }
            ]
        },
        {
            version: "v2.3.5",
            date: "Previous Release",
            type: "minor",
            changes: [
                {
                    category: "Features",
                    icon: <Sparkles className="w-4 h-4" />,
                    color: "green",
                    items: [
                        "Added Ghost Members feature for groups",
                        "Implemented group analytics with settlement suggestions",
                        "Added global analytics dashboard",
                        "Enhanced group management features"
                    ]
                }
            ]
        }
    ];

    const getTypeColor = (type) => {
        switch (type) {
            case 'major': return 'from-purple-500 to-pink-500';
            case 'minor': return 'from-blue-500 to-cyan-500';
            case 'patch': return 'from-green-500 to-emerald-500';
            default: return 'from-gray-500 to-gray-600';
        }
    };

    const getCategoryColor = (color) => {
        switch (color) {
            case 'blue': return 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400';
            case 'purple': return 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400';
            case 'red': return 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400';
            case 'yellow': return 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400';
            case 'green': return 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400';
            default: return 'bg-gray-50 dark:bg-gray-900/20 text-gray-600 dark:text-gray-400';
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate('/settings')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Changelog</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">What's new in Hisab Kitab</p>
                    </div>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
                {releases.map((release, idx) => (
                    <motion.div
                        key={release.version}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden"
                    >
                        {/* Version Header */}
                        <div className={`bg-gradient-to-r ${getTypeColor(release.type)} p-6 text-white`}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-2xl font-bold">{release.version}</h2>
                                    <p className="text-sm opacity-90 mt-1">{release.date}</p>
                                </div>
                                <div className="px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-xs font-semibold uppercase">
                                    {release.type} Update
                                </div>
                            </div>
                        </div>

                        {/* Changes */}
                        <div className="p-6 space-y-6">
                            {release.changes.map((change, cidx) => (
                                <div key={cidx}>
                                    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-3 ${getCategoryColor(change.color)}`}>
                                        {change.icon}
                                        <span className="text-sm font-semibold">{change.category}</span>
                                    </div>
                                    <ul className="space-y-2 ml-2">
                                        {change.items.map((item, iidx) => (
                                            <li key={iidx} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                                                <span className="text-primary mt-1">•</span>
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                ))}

                {/* Footer */}
                <div className="text-center text-sm text-gray-500 dark:text-gray-400 py-4">
                    <p>More updates coming soon! 🚀</p>
                </div>
            </main>
        </div>
    );
}
