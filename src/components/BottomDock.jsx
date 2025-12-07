import { useNavigate, useLocation } from 'react-router-dom';
import { Home, Users, Settings, Shield, Wallet, BarChart3 } from 'lucide-react';
import { OfflineStore } from '../lib/store';

export default function BottomDock() {
    const navigate = useNavigate();
    const location = useLocation();
    const user = OfflineStore.getUser();

    const handleLogout = () => {
        OfflineStore.removeToken();
        navigate('/login');
    };

    const isActive = (path) => location.pathname === path;

    return (
        <div className="fixed bottom-0 left-0 right-0 z-40 w-full bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-t border-gray-200 dark:border-gray-700 shadow-lg shadow-gray-200/50 dark:shadow-black/20 pb-safe">
            <div className="max-w-md mx-auto p-2 flex justify-between items-center px-6">

                <button
                    onClick={() => navigate('/dashboard')}
                    className={`p-3 rounded-full transition-all ${isActive('/dashboard') ? 'bg-primary text-white shadow-md shadow-primary/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                >
                    <Home className="w-5 h-5" />
                </button>

                <button
                    onClick={() => navigate('/wallet')}
                    className={`p-3 rounded-full transition-all ${isActive('/wallet') ? 'bg-primary text-white shadow-md shadow-primary/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                >
                    <Wallet className="w-5 h-5" />
                </button>

                <button
                    onClick={() => navigate('/groups')}
                    className={`p-3 rounded-full transition-all ${isActive('/groups') || location.pathname.startsWith('/group/') ? 'bg-primary text-white shadow-md shadow-primary/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                >
                    <Users className="w-5 h-5" />
                </button>

                <button
                    onClick={() => navigate('/analytics')}
                    className={`p-3 rounded-full transition-all ${isActive('/analytics') ? 'bg-primary text-white shadow-md shadow-primary/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                >
                    <BarChart3 className="w-5 h-5" />
                </button>

                {user?.role === 'admin' && (
                    <button
                        onClick={() => navigate('/admin')}
                        className={`p-3 rounded-full transition-all ${isActive('/admin') || location.pathname.startsWith('/admin/') ? 'bg-primary text-white shadow-md shadow-primary/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                    >
                        <Shield className="w-5 h-5" />
                    </button>
                )}

                <button
                    onClick={() => navigate('/settings')}
                    className={`p-3 rounded-full transition-all ${isActive('/settings') ? 'bg-primary text-white shadow-md shadow-primary/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                >
                    <Settings className="w-5 h-5" />
                </button>

            </div>
        </div>
    );
}
