import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function Splash() {
    const navigate = useNavigate();

    useEffect(() => {
        const timer = setTimeout(() => {
            // Check if user is already logged in
            const token = localStorage.getItem('auth_token');
            if (token) {
                navigate('/dashboard');
            } else {
                navigate('/login');
            }
        }, 3000);

        return () => clearTimeout(timer);
    }, [navigate]);

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-4">
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1.1 }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                className="text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary mb-4"
            >
                Hisab-Kitab
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 0.7, y: 0 }}
                transition={{ delay: 1, duration: 1.5 }}
                className="text-xl text-gray-600 dark:text-gray-300 text-center font-light"
            >
                Simplify Your Finances, One Record at a Time
            </motion.div>
        </div>
    );
}
