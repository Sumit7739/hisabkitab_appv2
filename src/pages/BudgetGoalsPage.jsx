import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    ArrowLeft, Target, TrendingDown, Plus, X, Check, AlertTriangle,
    Calendar, DollarSign, Trash2, Home, Car, Plane, GraduationCap,
    Laptop, Smartphone, Wallet, ShoppingBag, Heart, Briefcase
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';
import BottomDock from '../components/BottomDock';

const EXPENSE_CATEGORIES = [
    'Food & Dining',
    'Travel & Transport',
    'Rent & Utilities',
    'Education & Books',
    'Entertainment',
    'Shopping',
    'Health & Medical',
    'Phone & Internet',
    'Clothing',
    'Others'
];

const GOAL_ICONS = [
    { name: 'Target', icon: Target },
    { name: 'Home', icon: Home },
    { name: 'Car', icon: Car },
    { name: 'Plane', icon: Plane },
    { name: 'GraduationCap', icon: GraduationCap },
    { name: 'Laptop', icon: Laptop },
    { name: 'Smartphone', icon: Smartphone },
    { name: 'Wallet', icon: Wallet },
    { name: 'ShoppingBag', icon: ShoppingBag },
    { name: 'Heart', icon: Heart },
    { name: 'Briefcase', icon: Briefcase }
];

const GOAL_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b'];

export default function BudgetGoalsPage() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('budgets'); // 'budgets' or 'goals'
    const [budgets, setBudgets] = useState([]);
    const [goals, setGoals] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Budget modal state
    const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
    const [budgetData, setBudgetData] = useState({ category: '', budget_limit: '' });
    
    // Goal modal state
    const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
    const [goalData, setGoalData] = useState({
        goal_name: '',
        target_amount: '',
        deadline: '',
        icon: 'Target',
        color: '#3b82f6'
    });
    
    // Update goal modal state
    const [updateGoalModal, setUpdateGoalModal] = useState({ isOpen: false, goal: null, amount: '' });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [budgetsRes, goalsRes] = await Promise.all([
                endpoints.getBudgets(),
                endpoints.getGoals()
            ]);
            setBudgets(budgetsRes.data.budgets || []);
            setGoals(goalsRes.data.goals || []);
        } catch (error) {
            console.error('Failed to load data', error);
            toast.error('Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    // Helper to get icon component from name
    const getIconComponent = (iconName) => {
        const iconObj = GOAL_ICONS.find(i => i.name === iconName);
        return iconObj ? iconObj.icon : Target;
    };

    const handleSetBudget = async (e) => {
        e.preventDefault();
        
        if (!budgetData.category || !budgetData.budget_limit) {
            toast.error('Please fill all fields');
            return;
        }

        try {
            await endpoints.setBudget({
                category: budgetData.category,
                budget_limit: parseFloat(budgetData.budget_limit),
                period: 'monthly'
            });
            setIsBudgetModalOpen(false);
            setBudgetData({ category: '', budget_limit: '' });
            fetchData();
            toast.success('Budget set successfully!');
        } catch (error) {
            console.error('Failed to set budget', error);
            toast.error('Failed to set budget');
        }
    };

    const handleDeleteBudget = async (category) => {
        try {
            await endpoints.deleteBudget(category);
            fetchData();
            toast.success('Budget removed');
        } catch (error) {
            console.error('Failed to delete budget', error);
            toast.error('Failed to delete budget');
        }
    };

    const handleCreateGoal = async (e) => {
        e.preventDefault();
        
        if (!goalData.goal_name || !goalData.target_amount) {
            toast.error('Please fill required fields');
            return;
        }

        try {
            await endpoints.createGoal({
                ...goalData,
                target_amount: parseFloat(goalData.target_amount)
            });
            setIsGoalModalOpen(false);
            setGoalData({ goal_name: '', target_amount: '', deadline: '', icon: 'Target', color: '#3b82f6' });
            fetchData();
            toast.success('Goal created!');
        } catch (error) {
            console.error('Failed to create goal', error);
            toast.error('Failed to create goal');
        }
    };

    const handleUpdateGoal = async (e) => {
        e.preventDefault();
        
        try {
            await endpoints.updateGoal({
                goal_id: updateGoalModal.goal.id,
                current_amount: parseFloat(updateGoalModal.amount)
            });
            setUpdateGoalModal({ isOpen: false, goal: null, amount: '' });
            fetchData();
            toast.success('Progress updated!');
        } catch (error) {
            console.error('Failed to update goal', error);
            toast.error('Failed to update goal');
        }
    };

    const handleDeleteGoal = async (id) => {
        try {
            await endpoints.deleteGoal(id);
            fetchData();
            toast.success('Goal deleted');
        } catch (error) {
            console.error('Failed to delete goal', error);
            toast.error('Failed to delete goal');
        }
    };

    const getBudgetStatus = (budget) => {
        const percentage = budget.percentage;
        if (percentage >= 100) return { color: 'bg-red-500', text: 'Over Budget!', icon: AlertTriangle };
        if (percentage >= 80) return { color: 'bg-orange-500', text: 'Warning', icon: AlertTriangle };
        return { color: 'bg-green-500', text: 'On Track', icon: Check };
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-32">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30 pt-safe">
                <div className="max-w-md mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate('/wallet')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                        <ArrowLeft className="w-6 h-6 text-gray-700 dark:text-gray-300" />
                    </button>
                    <div className="flex-1">
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Budget & Goals</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Manage your finances</p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="max-w-md mx-auto px-4 flex gap-2 pb-3">
                    <button
                        onClick={() => setActiveTab('budgets')}
                        className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                            activeTab === 'budgets'
                                ? 'bg-primary text-white'
                                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                        }`}
                    >
                        <TrendingDown className="w-4 h-4 inline mr-2" />
                        Budgets
                    </button>
                    <button
                        onClick={() => setActiveTab('goals')}
                        className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                            activeTab === 'goals'
                                ? 'bg-primary text-white'
                                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                        }`}
                    >
                        <Target className="w-4 h-4 inline mr-2" />
                        Goals
                    </button>
                </div>
            </header>

            <main className="max-w-md mx-auto px-4 py-6 space-y-4">
                {/* Budgets Tab */}
                {activeTab === 'budgets' && (
                    <>
                        <button
                            onClick={() => setIsBudgetModalOpen(true)}
                            className="w-full py-3 bg-primary text-white rounded-xl font-semibold shadow-lg flex items-center justify-center gap-2"
                        >
                            <Plus className="w-5 h-5" />
                            Set Budget Limit
                        </button>

                        {budgets.length === 0 ? (
                            <div className="text-center py-10 text-gray-500">
                                <TrendingDown className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                <p>No budgets set</p>
                                <p className="text-sm mt-2">Set spending limits to track your expenses</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {budgets.map((budget) => {
                                    const status = getBudgetStatus(budget);
                                    const StatusIcon = status.icon;
                                    return (
                                        <motion.div
                                            key={budget.category}
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm"
                                        >
                                            <div className="flex items-center justify-between mb-3">
                                                <div className="flex-1">
                                                    <h3 className="font-semibold text-gray-900 dark:text-white">{budget.category}</h3>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                                        ₹{budget.spent.toLocaleString('en-IN')} / ₹{budget.budget_limit.toLocaleString('en-IN')}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <div className={`flex items-center gap-1 px-2 py-1 rounded-lg ${status.color} bg-opacity-10`}>
                                                        <StatusIcon className={`w-3 h-3 ${status.color.replace('bg-', 'text-')}`} />
                                                        <span className={`text-xs font-medium ${status.color.replace('bg-', 'text-')}`}>
                                                            {status.text}
                                                        </span>
                                                    </div>
                                                    <button
                                                        onClick={() => handleDeleteBudget(budget.category)}
                                                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
                                                    >
                                                        <Trash2 className="w-4 h-4 text-gray-400" />
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                                <div
                                                    className={`h-2 rounded-full transition-all ${status.color}`}
                                                    style={{ width: `${Math.min(100, budget.percentage)}%` }}
                                                ></div>
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                                                {budget.percentage.toFixed(1)}% used
                                            </p>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}

                {/* Goals Tab */}
                {activeTab === 'goals' && (
                    <>
                        <button
                            onClick={() => setIsGoalModalOpen(true)}
                            className="w-full py-3 bg-primary text-white rounded-xl font-semibold shadow-lg flex items-center justify-center gap-2"
                        >
                            <Plus className="w-5 h-5" />
                            Create Savings Goal
                        </button>

                        {goals.length === 0 ? (
                            <div className="text-center py-10 text-gray-500">
                                <Target className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                <p>No savings goals</p>
                                <p className="text-sm mt-2">Set goals to track your savings progress</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {goals.map((goal) => {
                                    const IconComponent = getIconComponent(goal.icon);
                                    return (
                                        <motion.div
                                            key={goal.id}
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm"
                                            style={{ borderLeft: `4px solid ${goal.color}` }}
                                        >
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex items-center gap-3 flex-1">
                                                    <div 
                                                        className="w-12 h-12 rounded-full flex items-center justify-center"
                                                        style={{ backgroundColor: `${goal.color}20` }}
                                                    >
                                                        <IconComponent className="w-6 h-6" style={{ color: goal.color }} />
                                                    </div>
                                                    <div className="flex-1">
                                                        <h3 className="font-semibold text-gray-900 dark:text-white">{goal.goal_name}</h3>
                                                        {goal.deadline && (
                                                            <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                                                                <Calendar className="w-3 h-3" />
                                                                {new Date(goal.deadline).toLocaleDateString()}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => handleDeleteGoal(goal.id)}
                                                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
                                                >
                                                    <Trash2 className="w-4 h-4 text-gray-400" />
                                                </button>
                                            </div>

                                            <div className="mb-3">
                                                <div className="flex justify-between text-sm mb-2">
                                                    <span className="text-gray-600 dark:text-gray-400">
                                                        ₹{goal.current_amount.toLocaleString('en-IN')}
                                                    </span>
                                                    <span className="font-semibold text-gray-900 dark:text-white">
                                                        ₹{goal.target_amount.toLocaleString('en-IN')}
                                                    </span>
                                                </div>
                                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                                                    <div
                                                        className="h-3 rounded-full transition-all"
                                                        style={{ 
                                                            width: `${Math.min(100, goal.progress)}%`,
                                                            backgroundColor: goal.color
                                                        }}
                                                    ></div>
                                                </div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                                                    {goal.progress.toFixed(1)}% complete
                                                </p>
                                            </div>

                                            {!goal.is_completed && (
                                                <button
                                                    onClick={() => setUpdateGoalModal({ isOpen: true, goal, amount: goal.current_amount.toString() })}
                                                    className="w-full py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                                >
                                                    Update Progress
                                                </button>
                                            )}

                                            {goal.is_completed && (
                                                <div className="flex items-center justify-center gap-2 py-2 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-lg">
                                                    <Check className="w-4 h-4" />
                                                    <span className="text-sm font-medium">Goal Achieved!</span>
                                                </div>
                                            )}
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}
            </main>

            {/* Set Budget Modal */}
            <AnimatePresence>
                {isBudgetModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, y: 100 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 100 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl"
                        >
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Set Budget</h2>
                                <button onClick={() => setIsBudgetModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <form onSubmit={handleSetBudget} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category *</label>
                                    <select
                                        required
                                        value={budgetData.category}
                                        onChange={(e) => setBudgetData({ ...budgetData, category: e.target.value })}
                                        className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                    >
                                        <option value="">Select category</option>
                                        {EXPENSE_CATEGORIES.map(cat => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Monthly Limit *</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            required
                                            value={budgetData.budget_limit}
                                            onChange={(e) => setBudgetData({ ...budgetData, budget_limit: e.target.value })}
                                            className="w-full pl-8 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-lg font-bold text-gray-900 dark:text-white"
                                            placeholder="0.00"
                                        />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="w-full py-3 bg-primary text-white rounded-xl font-bold shadow-lg"
                                >
                                    Set Budget
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Create Goal Modal */}
            <AnimatePresence>
                {isGoalModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, y: 100 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 100 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl max-h-[90vh] overflow-y-auto"
                        >
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Create Goal</h2>
                                <button onClick={() => setIsGoalModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                                    <X className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>

                            <form onSubmit={handleCreateGoal} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Goal Name *</label>
                                    <input
                                        type="text"
                                        required
                                        value={goalData.goal_name}
                                        onChange={(e) => setGoalData({ ...goalData, goal_name: e.target.value })}
                                        className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                        placeholder="e.g., New Laptop"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Target Amount *</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            required
                                            value={goalData.target_amount}
                                            onChange={(e) => setGoalData({ ...goalData, target_amount: e.target.value })}
                                            className="w-full pl-8 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-lg font-bold text-gray-900 dark:text-white"
                                            placeholder="0.00"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Deadline (Optional)</label>
                                    <input
                                        type="date"
                                        value={goalData.deadline}
                                        onChange={(e) => setGoalData({ ...goalData, deadline: e.target.value })}
                                        className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Icon</label>
                                    <div className="grid grid-cols-6 gap-2">
                                        {GOAL_ICONS.map(({ name, icon: IconComp }) => (
                                            <button
                                                key={name}
                                                type="button"
                                                onClick={() => setGoalData({ ...goalData, icon: name })}
                                                className={`p-3 rounded-xl border-2 transition-all flex items-center justify-center ${
                                                    goalData.icon === name
                                                        ? 'border-primary bg-primary/10'
                                                        : 'border-gray-200 dark:border-gray-700'
                                                }`}
                                            >
                                                <IconComp className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Color</label>
                                    <div className="flex gap-2 flex-wrap">
                                        {GOAL_COLORS.map(color => (
                                            <button
                                                key={color}
                                                type="button"
                                                onClick={() => setGoalData({ ...goalData, color })}
                                                className={`w-10 h-10 rounded-full border-2 transition-all ${
                                                    goalData.color === color ? 'border-gray-900 dark:border-white scale-110' : 'border-transparent'
                                                }`}
                                                style={{ backgroundColor: color }}
                                            />
                                        ))}
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="w-full py-3 bg-primary text-white rounded-xl font-bold shadow-lg"
                                >
                                    Create Goal
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Update Goal Modal */}
            <AnimatePresence>
                {updateGoalModal.isOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-xl"
                        >
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Update Progress</h2>
                            <form onSubmit={handleUpdateGoal} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Current Amount</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            required
                                            autoFocus
                                            value={updateGoalModal.amount}
                                            onChange={(e) => setUpdateGoalModal({ ...updateGoalModal, amount: e.target.value })}
                                            className="w-full pl-8 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700 border-none focus:ring-2 focus:ring-primary text-lg font-bold text-gray-900 dark:text-white"
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setUpdateGoalModal({ isOpen: false, goal: null, amount: '' })}
                                        className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 py-3 bg-primary text-white rounded-xl font-bold"
                                    >
                                        Update
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <BottomDock />
        </div>
    );
}
