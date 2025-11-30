import { useState, useEffect } from 'react';
import { X, Check, Users, DollarSign } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';

export default function AddExpenseModal({ isOpen, onClose, members = [], onSave }) {
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [selectedUsers, setSelectedUsers] = useState([]);
    const [payer, setPayer] = useState(null); // Current user by default

    // Initialize selected users (default to all except payer maybe? or none)
    useEffect(() => {
        if (isOpen) {
            setDescription('');
            setAmount('');
            setSelectedUsers(members.map(m => m.id)); // Default split with everyone
            // In a real app, get current user ID from auth context
            const currentUser = members[0];
            setPayer(currentUser?.id);
        }
    }, [isOpen, members]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!description || !amount || selectedUsers.length === 0) return;

        onSave({
            description,
            amount: parseFloat(amount),
            payer_id: payer,
            split_between: selectedUsers
        });
        onClose();
    };

    const toggleUser = (userId) => {
        if (selectedUsers.includes(userId)) {
            setSelectedUsers(selectedUsers.filter(id => id !== userId));
        } else {
            setSelectedUsers([...selectedUsers, userId]);
        }
    };

    const splitAmount = selectedUsers.length > 0 ? (parseFloat(amount || 0) / selectedUsers.length).toFixed(2) : 0;

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-xl overflow-hidden"
                    >
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add Expense</h2>
                                <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                                    <input
                                        type="text"
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        placeholder="e.g. Dinner at Taj"
                                        className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary outline-none transition-all text-lg"
                                        autoFocus
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Amount</label>
                                    <div className="relative">
                                        <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <input
                                            type="number"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            placeholder="0.00"
                                            className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary outline-none transition-all text-2xl font-bold"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Split Between</label>
                                    <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-2 max-h-48 overflow-y-auto space-y-1">
                                        {members.map(member => {
                                            const isSelected = selectedUsers.includes(member.id);
                                            return (
                                                <div
                                                    key={member.id}
                                                    onClick={() => toggleUser(member.id)}
                                                    className={clsx(
                                                        "flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all",
                                                        isSelected ? "bg-primary/10 dark:bg-primary/20" : "hover:bg-gray-100 dark:hover:bg-gray-700"
                                                    )}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className={clsx(
                                                            "w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm",
                                                            isSelected ? "bg-primary text-white" : "bg-gray-200 dark:bg-gray-700 text-gray-500"
                                                        )}>
                                                            {member.name.charAt(0)}
                                                        </div>
                                                        <span className={clsx("font-medium", isSelected ? "text-primary dark:text-primary-400" : "text-gray-600 dark:text-gray-400")}>
                                                            {member.name}
                                                        </span>
                                                    </div>
                                                    {isSelected && (
                                                        <div className="text-sm font-bold text-primary">
                                                            ₹{splitAmount}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <p className="text-xs text-center text-gray-500 mt-2">
                                        {selectedUsers.length} people selected • ₹{splitAmount}/person
                                    </p>
                                </div>

                                <button
                                    type="submit"
                                    disabled={!amount || !description || selectedUsers.length === 0}
                                    className="w-full py-4 bg-primary hover:bg-primary/90 text-white rounded-xl font-bold text-lg shadow-lg shadow-primary/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Save Expense
                                </button>
                            </form>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
