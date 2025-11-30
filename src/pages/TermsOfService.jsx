import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Book, CheckCircle, AlertCircle } from 'lucide-react';

export default function TermsOfService() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-10">
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                    </button>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">Terms of Service</h1>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-4 py-8 space-y-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-sm space-y-6 text-gray-700 dark:text-gray-300 leading-relaxed"
                >
                    <p>Welcome to our application. By using this app, you agree to abide by the following terms and conditions. Please read them carefully.</p>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">1. User Accounts</h2>
                        <p>When creating an account, you must provide accurate and up-to-date information. You are responsible for safeguarding your account credentials and for all activities under your account.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">2. Privacy Policy</h2>
                        <p>We value your privacy. Please review our <a href="/privacy-policy" className="text-primary hover:underline">Privacy Policy</a> to understand how we collect, use, and protect your data.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">3. Acceptable Use</h2>
                        <p>Users must not engage in the following:</p>
                        <ul className="list-disc pl-5 space-y-2">
                            <li>Illegal activities or misuse of the app.</li>
                            <li>Posting offensive, misleading, or harmful content.</li>
                            <li>Attempting to exploit, hack, or reverse engineer the app.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">4. Intellectual Property</h2>
                        <p>All content, logos, and designs in this app are the intellectual property of the app’s creators. Unauthorized use is prohibited.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">5. Liability</h2>
                        <p>The app is provided "as is" without warranties of any kind. We are not responsible for any damages or losses arising from the use of the app.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">6. Updates to Terms</h2>
                        <p>We reserve the right to modify these Terms of Service at any time. Continued use of the app constitutes acceptance of the updated terms.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">7. Contact Us</h2>
                        <p>If you have any questions about these terms, please contact us at <a href="mailto:srisumit96@gmail.com" className="text-primary hover:underline">srisumit96@gmail.com</a>.</p>
                    </section>

                    <div className="pt-6 border-t border-gray-100 dark:border-gray-700 text-sm text-gray-500">
                        Last updated: November 30, 2025
                    </div>
                </motion.div>
            </main>
        </div>
    );
}
