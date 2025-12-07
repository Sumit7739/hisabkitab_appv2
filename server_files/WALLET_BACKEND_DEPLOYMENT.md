# Wallet Feature - Backend Deployment Guide

## Files Created

1. **wallet_migration.sql** - Database schema
2. **wallet.php** - API endpoints

---

## Deployment Steps

### Step 1: Update Database

1. Log into your server's phpMyAdmin or MySQL console
2. Select your database
3. Run the SQL from `wallet_migration.sql`
4. Verify tables are created:
   ```sql
   SHOW TABLES LIKE 'wallet%';
   ```

### Step 2: Upload PHP File

1. Upload `wallet.php` to your server's API directory
2. Typical path: `/public_html/api/wallet.php` or `/api/wallet.php`
3. Ensure it's in the same directory as your other API files (`config.php`, `auth.php`)

### Step 3: Configure Routes

Make sure your server routes these URLs to `wallet.php`:

- `GET /api/wallet/balance`
- `POST /api/wallet/initialize`
- `GET /api/wallet/transactions`
- `POST /api/wallet/transaction`
- `DELETE /api/wallet/transaction/:id`

If using Apache with `.htaccess`:

```apache
RewriteRule ^api/wallet/(.*)$ api/wallet.php [L,QSA]
```

---

## API Endpoints Documentation

### 1. Get Balance

```http
GET /api/wallet/balance
Authorization: Bearer {token}

Response:
{
  "current_balance": 5240.00,
  "initial_balance": 10000.00,
  "month_income": 8000.00,
  "month_expense": 2760.00,
  "last_updated": "2025-12-07 20:30:00"
}
```

### 2. Initialize Balance

```http
POST /api/wallet/initialize
Authorization: Bearer {token}
Content-Type: application/json

Body:
{
  "initial_balance": 10000.00
}

Response:
{
  "success": true,
  "current_balance": 10000.00,
  "initial_balance": 10000.00
}
```

### 3. Get Transactions

```http
GET /api/wallet/transactions?limit=20&offset=0&type=expense&category=Food
Authorization: Bearer {token}

Query Parameters:
- limit: Number of records (default: 50)
- offset: Pagination offset (default: 0)
- type: Filter by 'income' or 'expense' (optional)
- category: Filter by category (optional)

Response:
{
  "transactions": [
    {
      "id": 1,
      "amount": 120.00,
      "type": "expense",
      "category": "Food & Dining",
      "description": "Lunch",
      "transaction_date": "2025-12-07 14:30:00",
      "created_at": "2025-12-07 14:30:00"
    }
  ],
  "total": 45,
  "limit": 20,
  "offset": 0
}
```

### 4. Add Transaction

```http
POST /api/wallet/transaction
Authorization: Bearer {token}
Content-Type: application/json

Body:
{
  "amount": 120.00,
  "type": "expense",
  "category": "Food & Dining",
  "description": "Lunch at cafeteria",
  "transaction_date": "2025-12-07 14:30:00"
}

Response:
{
  "success": true,
  "transaction_id": 123,
  "new_balance": 5120.00
}
```

### 5. Delete Transaction

```http
DELETE /api/wallet/transaction/123
Authorization: Bearer {token}

Response:
{
  "success": true
}
```

---

## Testing with cURL

### Test Get Balance

```bash
curl -X GET "https://yourserver.com/api/wallet/balance" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Test Add Transaction

```bash
curl -X POST "https://yourserver.com/api/wallet/transaction" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500,
    "type": "expense",
    "category": "Food & Dining",
    "description": "Dinner",
    "transaction_date": "2025-12-07 20:00:00"
  }'
```

---

## Security Notes

1. **Authentication Required**: All endpoints require valid Bearer token
2. **User Isolation**: Users can only access their own wallet data
3. **SQL Injection Protection**: All queries use prepared statements
4. **Input Validation**: Amount, type, and category are validated
5. **Transaction Safety**: Database transactions ensure data consistency

---

## Error Handling

The API returns appropriate HTTP status codes:

- `200` - Success
- `400` - Bad Request (validation error)
- `401` - Unauthorized (invalid/missing token)
- `404` - Not Found (transaction doesn't exist)
- `500` - Server Error (database error)

---

## Database Indexes

The migration includes indexes for optimal performance:

- `user_id` - Fast user lookups
- `transaction_date` - Efficient date range queries
- `type` - Quick filtering by income/expense
- `category` - Fast category-based queries

---

## Next Steps

After deployment:

1. Test all endpoints with Postman or cURL
2. Verify balance calculations are correct
3. Test transaction creation and deletion
4. Check monthly summaries
5. Proceed with frontend development

---

## Troubleshooting

### Issue: "Table doesn't exist"

- Run the migration SQL again
- Check database name is correct

### Issue: "Unauthorized"

- Verify auth.php is working
- Check Bearer token is valid
- Ensure CORS headers are set

### Issue: "Balance not updating"

- Check database transactions are committing
- Verify no errors in PHP error log
- Test with simple INSERT query

---

## Support

If you encounter issues:

1. Check PHP error logs
2. Enable error reporting: `error_reporting(E_ALL);`
3. Test SQL queries directly in phpMyAdmin
4. Verify file permissions (644 for PHP files)
