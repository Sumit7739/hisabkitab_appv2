# Hisab Kitab v2.4.1 - Release Notes

**Release Date**: December 8, 2024  
**Build Type**: Universal Release (Android)  
**APK Size**: 29 MB

---

## 🎉 What's New

### 📊 Complete Analytics Overhaul

We've completely redesigned the analytics experience to give you deeper insights into your finances!

#### **Income Analytics**

- ✨ **Daily Visualization**: Changed from monthly to daily data for the current month
- 📈 **Rich Charts**: Added Area, Line, Pie, and Bar charts for comprehensive income tracking
- 🎨 **Unified Summary Card**: Replaced three separate cards with a single, beautiful gradient card
- 📱 **Better Mobile Experience**: Optimized layout with `max-w-2xl` for perfect mobile viewing
- 🌓 **Dark Mode Support**: All charts now look stunning in both light and dark themes

#### **Expense Analytics**

- 💳 **Transaction Source Labels**: Now shows WHERE each expense came from (Wallet/Chat/Group)
- 🎯 **Premium Collapsible UI**: Tap any day to expand and see detailed transactions
- 🎨 **Color-Coded Icons**: Different colored backgrounds for wallet (blue), chat (purple), and group (orange) transactions
- 📊 **Daily Breakdown**: See your spending patterns day-by-day for the current month
- ✂️ **Smart Truncation**: Long descriptions won't break the layout anymore
- 🔟 **Top 10 Days**: Shows only the most recent 10 days to avoid overwhelming you

#### **Debt Analytics**

- 📅 **Current Month Focus**: Switched from 6-month view to current month daily data
- 🎯 **Clean Data**: Removed zero-filled days - only shows days with actual transactions
- 💰 **Accurate Balances**: Fixed the main card to show correct debt amounts (was showing ₹0.00)
- 📊 **Better Trends**: Debt trend chart now displays meaningful daily data

---

## 🎨 UI/UX Improvements

### **Premium Design Language**

- ✨ **Spacious Layout**: Proper padding and breathing room throughout
- 🎯 **Visual Hierarchy**: Clear distinction between headers, content, and actions
- 📱 **Mobile-First**: Designed specifically for mobile devices
- 🌙 **Consistent Dark Mode**: Perfect contrast in both light and dark themes

### **Expense Breakdown Redesign**

- 🎴 **Collapsible Days**: Tap to expand/collapse transaction details
- 🎬 **Smooth Animations**: Beautiful transitions when expanding days
- 🎨 **Day Badges**: Large circular badges showing the day number
- 🔽 **Animated Arrows**: Arrows rotate smoothly when expanding/collapsing
- 📏 **Better Alignment**: Everything lines up perfectly

### **Transaction Display**

- 💳 **Wallet**: Blue background with credit card emoji
- 💬 **Chat**: Purple background with chat emoji + chat name
- 👥 **Group**: Orange background with group emoji + group name
- 📝 **Full Details**: Description, source, and amount clearly displayed

---

## 🐛 Bug Fixes

### **Critical Fixes**

- ✅ **React Hooks Order**: Fixed "Rendered more hooks than during the previous render" error in ExpenseAnalytics
- ✅ **SQL Error**: Fixed "Invalid use of group function" in global analytics debt calculations
- ✅ **Empty Charts**: Fixed Transaction Frequency chart showing no data
- ✅ **Debt Card**: Fixed main debt analytics card showing ₹0.00 instead of actual amounts
- ✅ **Initial Balance**: Wallet balance now properly includes the initial balance you set

### **Data Accuracy**

- ✅ **Chart Axis**: Fixed mismatches between month and day data keys
- ✅ **Source Labels**: Expenses now correctly show their source (wallet/chat/group)
- ✅ **Debt Calculations**: Proper subquery structure for accurate debt totals
- ✅ **Zero Data**: Removed unnecessary zero-filled data points from charts

---

## ⚙️ Backend Improvements

### **API Enhancements**

- 🔄 **Daily Transaction Details**: Analytics endpoints now provide detailed daily breakdowns
- 🏷️ **Source Metadata**: Added source labels (wallet/chat/group) to all expense data
- 💾 **Optimized Queries**: Better SQL query structure for improved performance
- 💰 **Initial Balance**: Added `initial_balance` to global analytics response
- 📊 **Proper Aggregation**: Changed from monthly to daily aggregation for current month

### **Database Queries**

- ✅ Fixed nested SUM functions with proper subqueries
- ✅ Added defensive checks for missing wallet tables
- ✅ Optimized JOIN operations for better performance
- ✅ Proper date filtering for current month data

---

## 📱 New Features

### **Changelog Page**

- 📝 **In-App Changelog**: New dedicated page accessible from Settings
- 🎨 **Beautiful Design**: Color-coded categories with gradient headers
- 📋 **Detailed Notes**: Comprehensive breakdown of all changes
- 🔗 **Easy Access**: Added to "Help & Support" section in Settings

### **Version Display**

- 🏷️ **Updated Version**: Now shows v2.4.1 in Settings
- 📱 **Manifest Updated**: App version updated in all configuration files

---

## 🔧 Technical Details

### **Files Modified**

- **Frontend**:

  - `src/pages/IncomeAnalytics.jsx`
  - `src/pages/ExpenseAnalytics.jsx`
  - `src/pages/DebtAnalytics.jsx`
  - `src/pages/GlobalAnalytics.jsx`
  - `src/pages/Settings.jsx`
  - `src/pages/Changelog.jsx` (new)
  - `src/App.jsx`

- **Backend**:

  - `server/v1/analytics_income.php`
  - `server/v1/analytics_expenses.php`
  - `server/v1/analytics_debts.php`
  - `server/v1/global_analytics.php`

- **Configuration**:
  - `src-tauri/tauri.conf.json`
  - `src-tauri/Cargo.toml`

### **Dependencies**

- No new dependencies added
- Existing: `recharts`, `framer-motion`, `lucide-react`, `react-hot-toast`

---

## 📦 Installation

### **Requirements**

- Android 7.0 (API 24) or higher
- ~30 MB storage space
- Internet connection for syncing with server

### **How to Install**

1. Download `HisabKitab-v2.4.1.apk`
2. Enable "Install from Unknown Sources" in your Android settings
3. Open the APK file and tap "Install"
4. Launch the app and enjoy!

### **Upgrading from Previous Version**

- Your data will be preserved
- No need to uninstall the old version
- Simply install the new APK over the existing app

---

## 🙏 Acknowledgments

This release includes significant improvements to the analytics system, making it easier than ever to understand your financial patterns. The new collapsible UI and detailed transaction breakdowns provide the clarity you need to make informed financial decisions.

---

## 📞 Support

If you encounter any issues or have suggestions:

- Check the in-app Changelog for detailed information
- Review the Privacy Policy and Terms of Service in Settings
- Contact: **Sumit Srivastava** (Developer)

---

## 🚀 What's Next?

We're constantly working to improve Hisab Kitab. Stay tuned for future updates with even more features and improvements!

---

**Version**: 2.4.1  
**Build Date**: December 8, 2024  
**Build Type**: Release  
**Platform**: Android (Universal)

---

_Created with ❤️ by Sumit Srivastava_
