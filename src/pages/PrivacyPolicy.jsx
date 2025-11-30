import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Shield, Lock, Eye, FileText } from 'lucide-react';

export default function PrivacyPolicy() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-10">
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm sticky top-0 z-30">
                <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                    </button>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">Privacy Policy</h1>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-4 py-8 space-y-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-sm space-y-6 text-gray-700 dark:text-gray-300 leading-relaxed"
                >
                    <p>Welcome to <b>Hisab-Kitab</b>. Your privacy is important to us, and this Privacy Policy outlines how we collect, use, and safeguard your personal data when you use our app. Please read this policy carefully.</p>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">1. Information We Collect</h2>
                        <p>We collect the following types of information when you use our app:</p>
                        <ul className="list-disc pl-5 space-y-2">
                            <li><strong>Personal Information:</strong> This includes your name, email address, phone number, and other information you provide during registration or use of the app.</li>
                            <li><strong>Usage Data:</strong> This includes details about how you interact with the app, such as the features you use and the time spent on the app.</li>
                            <li><strong>Device Information:</strong> This includes information about the device you use to access the app, such as device type, operating system, and unique identifiers.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">2. How We Use Your Information</h2>
                        <p>We use the information we collect for the following purposes:</p>
                        <ul className="list-disc pl-5 space-y-2">
                            <li>To provide and maintain the app's functionality.</li>
                            <li>To personalize your experience and offer content that suits your preferences.</li>
                            <li>To analyze app usage and improve performance.</li>
                            <li>To communicate with you about updates, promotions, or issues related to the app.</li>
                            <li>To comply with legal obligations.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">3. Data Sharing</h2>
                        <p>We do not sell or rent your personal data to third parties. However, we may share your information with:</p>
                        <ul className="list-disc pl-5 space-y-2">
                            <li><strong>Service Providers:</strong> Third-party vendors who help us operate the app or provide services on our behalf.</li>
                            <li><strong>Legal Compliance:</strong> We may disclose your data if required by law or to protect our legal rights.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">4. Data Security</h2>
                        <p>We implement reasonable security measures to protect your data from unauthorized access or misuse. However, no system can guarantee 100% security, and we cannot ensure complete protection of your data.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">5. Your Rights</h2>
                        <p>You have the following rights regarding your personal data:</p>
                        <ul className="list-disc pl-5 space-y-2">
                            <li><strong>Access:</strong> You can request a copy of your personal data that we have collected.</li>
                            <li><strong>Correction:</strong> You can request corrections to any inaccurate or incomplete data.</li>
                            <li><strong>Deletion:</strong> You can request that we delete your personal data, subject to legal exceptions.</li>
                            <li><strong>Opt-Out:</strong> You can opt out of receiving marketing communications by following the unsubscribe instructions in our emails.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">6. Third-Party Links</h2>
                        <p>Our app may contain links to third-party websites or services that we do not control. We are not responsible for the privacy practices of these external sites and recommend reviewing their privacy policies before providing any personal information.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">7. Children’s Privacy</h2>
                        <p>Our app is not intended for children under 13. We do not knowingly collect personal information from children under 13. If we become aware that we have collected data from a child, we will take steps to delete that information.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">8. Changes to This Privacy Policy</h2>
                        <p>We may update this Privacy Policy periodically. We will notify you of any changes by posting the updated policy on this page. Please review this policy regularly for any updates.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">9. Contact Us</h2>
                        <p>If you have any questions or concerns about this Privacy Policy or the use of your data, please contact us at <a href="mailto:srisumit96@gmail.com" className="text-primary hover:underline">srisumit96@gmail.com</a>.</p>
                    </section>

                    <div className="pt-6 border-t border-gray-100 dark:border-gray-700 text-sm text-gray-500">
                        Last updated: November 30, 2025
                    </div>
                </motion.div>
            </main>
        </div>
    );
}
