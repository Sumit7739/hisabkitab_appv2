-- Wallet Feature Database Migration (Fixed)
-- Run this SQL on your server database

-- Step 1: Check users table structure
-- Run this first to see what data type the users.id column is:
-- DESCRIBE users;

-- Step 2: Create wallet_balance table
-- Remove foreign key constraint if it causes issues
CREATE TABLE IF NOT EXISTS wallet_balance (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL UNIQUE,
    current_balance DECIMAL(10, 2) DEFAULT 0.00,
    initial_balance DECIMAL(10, 2) DEFAULT 0.00,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Step 3: Create wallet_transactions table
CREATE TABLE IF NOT EXISTS wallet_transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    category VARCHAR(50) NOT NULL,
    description TEXT,
    transaction_date DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_transaction_date (transaction_date),
    INDEX idx_type (type),
    INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Step 4: Add foreign keys manually (OPTIONAL - only if users table exists)
-- First, check if users table exists and get its structure
-- If users.id is BIGINT or different type, adjust the ALTER TABLE statements below

-- Uncomment these lines ONLY after verifying users table structure:
-- ALTER TABLE wallet_balance 
--     ADD CONSTRAINT fk_wallet_balance_user 
--     FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- ALTER TABLE wallet_transactions 
--     ADD CONSTRAINT fk_wallet_transactions_user 
--     FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Step 5: Verify tables were created
-- SELECT TABLE_NAME, ENGINE, TABLE_COLLATION 
-- FROM information_schema.TABLES 
-- WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME LIKE 'wallet%';
