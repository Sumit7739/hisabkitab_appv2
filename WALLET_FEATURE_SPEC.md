# Wallet Feature Specification

## Overview

A personal finance tracking system for students to manage their monthly allowance, income, and expenses.

---

## 1. Database Schema

### New Table: `wallet_transactions`

```sql
CREATE TABLE wallet_transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    category VARCHAR(50) NOT NULL,
    description TEXT,
    transaction_date DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### New Table: `wallet_balance`

```sql
CREATE TABLE wallet_balance (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL UNIQUE,
    current_balance DECIMAL(10, 2) DEFAULT 0,
    initial_balance DECIMAL(10, 2) DEFAULT 0,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

---

## 2. Categories

### Income Categories

- 👨‍👩‍👧 Family Support
- 💼 Part-time Job
- 🎓 Scholarship
- 🎁 Gift
- 💸 Other Income

### Expense Categories

- 🍔 Food & Dining
- 🚗 Travel & Transport
- 🏠 Rent & Utilities
- 📚 Education & Books
- 🎮 Entertainment
- 🛒 Shopping
- 💊 Health & Medical
- 📱 Phone & Internet
- 👕 Clothing
- 💰 Others

---

## 3. UI Components

### 3.1 Wallet Page (`/wallet`)

#### Top Section - Balance Card

```
┌─────────────────────────────────┐
│  Current Balance                │
│  ₹ 5,240.00                     │
│                                 │
│  This Month                     │
│  Income: +₹8,000                │
│  Expense: -₹2,760               │
└─────────────────────────────────┘
```

#### Quick Action Buttons

```
┌──────────────┐  ┌──────────────┐
│ + Add Income │  │ - Add Expense│
│   (Green)    │  │    (Red)     │
└──────────────┘  └──────────────┘
```

#### Recent Transactions List

```
┌─────────────────────────────────┐
│ 🍔 Food & Dining                │
│ Lunch at cafeteria              │
│ -₹120.00          2 hours ago   │
├─────────────────────────────────┤
│ 👨‍👩‍👧 Family Support              │
│ Monthly allowance               │
│ +₹8,000.00        3 days ago    │
└─────────────────────────────────┘
```

### 3.2 Add Income Modal

```
┌─────────────────────────────────┐
│ Add Income                   ✕  │
├─────────────────────────────────┤
│ Amount                          │
│ ₹ [_________]                   │
│                                 │
│ Category                        │
│ [Select Category ▼]             │
│                                 │
│ Date                            │
│ [07/12/2025]                    │
│                                 │
│ Description (Optional)          │
│ [________________]              │
│                                 │
│     [Cancel]  [Add Income]      │
└─────────────────────────────────┘
```

### 3.3 Add Expense Modal

```
┌─────────────────────────────────┐
│ Add Expense                  ✕  │
├─────────────────────────────────┤
│ Amount                          │
│ ₹ [_________]                   │
│                                 │
│ Category                        │
│ ┌───┬───┬───┬───┐              │
│ │🍔 │🚗 │🏠 │📚 │              │
│ │Food│Trvl│Rent│Edu│            │
│ ├───┼───┼───┼───┤              │
│ │🎮 │🛒 │💊 │📱 │              │
│ │Ent│Shop│Hlth│Phn│            │
│ └───┴───┴───┴───┘              │
│                                 │
│ Date                            │
│ [07/12/2025]                    │
│                                 │
│ Description (Optional)          │
│ [________________]              │
│                                 │
│    [Cancel]  [Add Expense]      │
└─────────────────────────────────┘
```

---

## 4. API Endpoints

### 4.1 Get Wallet Balance

```
GET /api/wallet/balance
Response: {
  current_balance: 5240.00,
  initial_balance: 10000.00,
  month_income: 8000.00,
  month_expense: 2760.00
}
```

### 4.2 Add Transaction

```
POST /api/wallet/transaction
Body: {
  amount: 120.00,
  type: "expense",
  category: "Food & Dining",
  description: "Lunch at cafeteria",
  transaction_date: "2025-12-07 14:30:00"
}
```

### 4.3 Get Transactions

```
GET /api/wallet/transactions?limit=20&offset=0
Response: {
  transactions: [...],
  total: 45
}
```

### 4.4 Delete Transaction

```
DELETE /api/wallet/transaction/:id
```

### 4.5 Set Initial Balance

```
POST /api/wallet/initialize
Body: {
  initial_balance: 10000.00
}
```

---

## 5. Features

### Phase 1 (MVP)

- [x] Wallet page with balance display
- [x] Add income functionality
- [x] Add expense functionality
- [x] Category selection (grid for expenses)
- [x] Transaction history list
- [x] Delete transaction
- [x] Offline support (Dexie)
- [x] Sync with server

### Phase 2 (Analytics)

- [ ] Monthly summary view
- [ ] Category-wise breakdown (pie chart)
- [ ] Income vs Expense trend (line graph)
- [ ] Export transactions (CSV)

### Phase 3 (Advanced)

- [ ] Budget limits per category
- [ ] Budget alerts
- [ ] Savings goals
- [ ] Recurring transactions
- [ ] Multi-currency support

---

## 6. Navigation Updates

### Bottom Dock

Add new icon between Dashboard and Groups:

```
[Home] [Wallet] [Groups] [Settings]
```

### Routes

```javascript
<Route path="/wallet" element={<WalletPage />} />
<Route path="/wallet/analytics" element={<AnalyticsPage />} />
```

---

## 7. Offline Support

### Dexie Schema Update

```javascript
walletTransactions: '++id, user_id, type, category, transaction_date, synced',
walletBalance: 'user_id, current_balance, last_updated'
```

### Sync Strategy

1. Store transactions locally first
2. Update balance immediately in UI
3. Sync with server in background
4. Handle conflicts (server wins)

---

## 8. UI/UX Considerations

### Colors

- **Income**: Green (#10b981)
- **Expense**: Red (#ef4444)
- **Balance Positive**: Green
- **Balance Negative**: Red
- **Balance Zero**: Yellow

### Icons

Use Lucide React icons:

- Wallet: `Wallet`
- Income: `TrendingUp` or `ArrowUpCircle`
- Expense: `TrendingDown` or `ArrowDownCircle`
- Categories: Custom emoji or Lucide icons

### Animations

- Balance number count-up animation
- Transaction slide-in animation
- Category selection bounce effect

---

## 9. Implementation Order

1. **Backend First**

   - Create database tables
   - Implement API endpoints
   - Test with Postman

2. **Frontend Components**

   - Create WalletPage component
   - Create AddIncomeModal component
   - Create AddExpenseModal component
   - Create TransactionCard component

3. **Integration**

   - Connect to API
   - Add offline support
   - Implement sync logic

4. **Polish**
   - Add animations
   - Error handling
   - Loading states
   - Empty states

---

## 10. Success Metrics

- User can set initial balance in < 30 seconds
- Adding a transaction takes < 10 seconds
- Balance updates instantly (offline-first)
- 100% of transactions sync when online
- Zero data loss during offline usage

---

## Next Steps

1. Review and approve this spec
2. Create backend API endpoints
3. Build frontend components
4. Test and iterate
5. Deploy to production
