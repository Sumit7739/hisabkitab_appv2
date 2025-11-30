import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AddClientModal({ isOpen, onClose, onSave }) {
    const [formData, setFormData] = useState({
        name: '',
        phone_number: '',
        policy_number: '',
        policy_type: 'quarterly',
        last_payment_date: '',
        next_premium: '',
        notes: '',
        opening_date: '',
        premium_amount: '',
        dob: '',
        sb: '',
        maturity_date: '',
        table_no: '',
        amount_paid: ''
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-xl overflow-hidden my-8"
                    >
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add New Client</h2>
                                <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-4">
                                    <input type="text" name="name" placeholder="Name *" required onChange={handleChange} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white" />
                                    <input type="tel" name="phone_number" placeholder="Phone Number" onChange={handleChange} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white" />
                                    <input type="text" name="policy_number" placeholder="Policy Number *" required maxLength="9" onChange={handleChange} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white" />
                                    <select name="policy_type" required onChange={handleChange} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white">
                                        <option value="quarterly">Quarterly</option>
                                        <option value="half-yearly">Half-Yearly</option>
                                        <option value="yearly">Yearly</option>
                                    </select>
                                    <input type="number" name="premium_amount" placeholder="Premium Amount" step="0.01" onChange={handleChange} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white" />
                                </div>

                                <div className="space-y-4">
                                    <div className="flex flex-col">
                                        <label className="text-xs text-gray-500 ml-1">Last Payment Date</label>
                                        <input type="date" name="last_payment_date" onChange={handleChange} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white" />
                                    </div>
                                    <div className="flex flex-col">
                                        <label className="text-xs text-gray-500 ml-1">Next Premium Date</label>
                                        <input type="date" name="next_premium" onChange={handleChange} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white" />
                                    </div>
                                    <div className="flex flex-col">
                                        <label className="text-xs text-gray-500 ml-1">Maturity Date</label>
                                        <input type="date" name="maturity_date" onChange={handleChange} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white" />
                                    </div>
                                    <input type="text" name="table_no" placeholder="Table Number" onChange={handleChange} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white" />
                                </div>

                                <div className="md:col-span-2">
                                    <textarea name="notes" placeholder="Notes" rows="3" onChange={handleChange} className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"></textarea>
                                </div>

                                <div className="md:col-span-2 pt-4">
                                    <button type="submit" className="w-full py-3 bg-primary hover:bg-primary/90 text-white rounded-xl font-bold shadow-lg shadow-primary/30 transition-all">
                                        Add Client
                                    </button>
                                </div>
                            </form>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
