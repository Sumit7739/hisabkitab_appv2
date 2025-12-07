import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Splash from './pages/Splash';
import Login from './pages/Login';
import UserDashboard from './pages/UserDashboard';
import AdminDashboard from './pages/AdminDashboard';
import ChatPage from './pages/ChatPage';
import ClientProfile from './pages/ClientProfile';
import Settings from './pages/Settings';
import ChatSettings from './pages/ChatSettings';
import JoinChat from './pages/JoinChat';
import NotificationsPage from './pages/NotificationsPage';

import { Toaster } from 'react-hot-toast';

import ChangePassword from './pages/ChangePassword';
import ProfileInfo from './pages/ProfileInfo';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import UsersManagement from './pages/UsersManagement';
import UserActivity from './pages/UserActivity';
import GroupsDashboard from './pages/GroupsDashboard';
import GroupDetail from './pages/GroupDetail';
import GroupSettings from './pages/GroupSettings';
import GroupAnalytics from './pages/GroupAnalytics';
import WalletPage from './pages/WalletPage';
import AnalyticsPage from './pages/AnalyticsPage';
import BudgetGoalsPage from './pages/BudgetGoalsPage';
import GlobalAnalytics from './pages/GlobalAnalytics';
import IncomeAnalytics from './pages/IncomeAnalytics';
import ExpenseAnalytics from './pages/ExpenseAnalytics';
import DebtAnalytics from './pages/DebtAnalytics';
import Changelog from './pages/Changelog';

function App() {
  useEffect(() => {
    // Initialize theme
    if (localStorage.getItem('theme') === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  return (
    <Router>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            maxWidth: '90vw',
            wordBreak: 'break-word',
          },
        }}
      />
      <Routes>
        <Route path="/" element={<Splash />} />
        <Route path="/login" element={<Login />} />
        <Route path="/change-password" element={<ChangePassword />} />
        <Route path="/profile" element={<ProfileInfo />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/changelog" element={<Changelog />} />
        <Route path="/dashboard" element={<UserDashboard />} />
        <Route path="/wallet" element={<WalletPage />} />
        <Route path="/wallet/analytics" element={<AnalyticsPage />} />
        <Route path="/wallet/budget-goals" element={<BudgetGoalsPage />} />
        <Route path="/analytics" element={<GlobalAnalytics />} />
        <Route path="/analytics/income" element={<IncomeAnalytics />} />
        <Route path="/analytics/expenses" element={<ExpenseAnalytics />} />
        <Route path="/analytics/debts" element={<DebtAnalytics />} />
        <Route path="/groups" element={<GroupsDashboard />} />
        <Route path="/group/:id" element={<GroupDetail />} />
        <Route path="/group/:id/analytics" element={<GroupAnalytics />} />
        <Route path="/group/:id/settings" element={<GroupSettings />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/chat/:id" element={<ChatPage />} />
        <Route path="/chat/:id/settings" element={<ChatSettings />} />
        <Route path="/join" element={<JoinChat />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/client/:id" element={<ClientProfile />} />
        <Route path="/admin/users" element={<UsersManagement />} />
        <Route path="/admin/user/:id" element={<UserActivity />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Router>
  );
}

export default App;
