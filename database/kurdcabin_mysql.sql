-- ============================================================
-- Kurd Cabin (کورد کەپر) - Production MySQL Schema for InfinityFree
-- Database Name: kurdcabin_db (InfinityFree: if0_XXXXXXX_kurdcabin_db)
-- Charset: utf8mb4_unicode_ci (پشتیوانی تەواوی زمانی کوردی سۆرانی و عەرەبی)
-- تێبینی: لە InfinityFree phpMyAdmin سەرەتا داتابەیسەکە هەڵبژێرە پاشان ئەم فایلە Import بکە
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ١. خشتەی خاوەن کەپرەکان (Owners)
CREATE TABLE IF NOT EXISTS `owners` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(25) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `region` VARCHAR(100) NOT NULL,
  `fib_account` VARCHAR(100) DEFAULT NULL,
  `fastpay_account` VARCHAR(100) DEFAULT NULL,
  `total_earnings` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `hosted_guests_count` INT NOT NULL DEFAULT 0,
  `rating` DECIMAL(3,2) NOT NULL DEFAULT 5.00,
  `status` ENUM('active','suspended') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_owners_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ٢. خشتەی کەپرەکان (Cabins)
CREATE TABLE IF NOT EXISTS `cabins` (
  `id` VARCHAR(64) NOT NULL,
  `owner_id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `region` VARCHAR(100) NOT NULL,
  `governorate` VARCHAR(100) NOT NULL,
  `water_feature` VARCHAR(150) DEFAULT NULL,
  `price` DECIMAL(14,2) NOT NULL,
  `capacity` INT NOT NULL DEFAULT 8,
  `rating` DECIMAL(3,2) NOT NULL DEFAULT 5.00,
  `reviews_count` INT NOT NULL DEFAULT 0,
  `is_vip` TINYINT(1) NOT NULL DEFAULT 0,
  `image` VARCHAR(1000) NOT NULL,
  `gallery` LONGTEXT DEFAULT NULL,
  `description` TEXT NOT NULL,
  `amenities` TEXT DEFAULT NULL,
  `rules` TEXT DEFAULT NULL,
  `coordinates` VARCHAR(100) DEFAULT NULL,
  `location_url` VARCHAR(1000) DEFAULT NULL,
  `location_description` TEXT DEFAULT NULL,
  `status` ENUM('active','inactive') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cabins_region` (`region`),
  KEY `idx_cabins_owner` (`owner_id`),
  CONSTRAINT `fk_cabins_owner` FOREIGN KEY (`owner_id`) REFERENCES `owners` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ٣. خشتەی حجزەکان (Bookings)
CREATE TABLE IF NOT EXISTS `bookings` (
  `id` VARCHAR(64) NOT NULL,
  `cabin_id` VARCHAR(64) NOT NULL,
  `cabin_name` VARCHAR(200) NOT NULL,
  `cabin_region` VARCHAR(100) NOT NULL,
  `customer_name` VARCHAR(150) NOT NULL,
  `customer_phone` VARCHAR(25) NOT NULL,
  `guests_count` INT NOT NULL DEFAULT 2,
  `booking_date` DATE NOT NULL,
  `total_price` DECIMAL(14,2) NOT NULL,
  `student_commission` DECIMAL(14,2) NOT NULL,
  `owner_remainder` DECIMAL(14,2) NOT NULL,
  `payment_method` VARCHAR(80) NOT NULL,
  `payment_status` VARCHAR(80) NOT NULL DEFAULT 'چاوەڕوانی پەسەندکردن',
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bookings_cabin_date` (`cabin_id`, `booking_date`),
  KEY `idx_bookings_cabin` (`cabin_id`),
  KEY `idx_bookings_phone` (`customer_phone`),
  CONSTRAINT `fk_bookings_cabin` FOREIGN KEY (`cabin_id`) REFERENCES `cabins` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ٤. خشتەی هەڵسەنگاندنەکان (Reviews)
CREATE TABLE IF NOT EXISTS `reviews` (
  `id` VARCHAR(64) NOT NULL,
  `cabin_id` VARCHAR(64) NOT NULL,
  `customer_name` VARCHAR(150) NOT NULL,
  `rating` TINYINT NOT NULL,
  `comment` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_reviews_cabin` (`cabin_id`),
  CONSTRAINT `fk_reviews_cabin` FOREIGN KEY (`cabin_id`) REFERENCES `cabins` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ٥. خشتەی ڕێکخستنی پلاتفۆرم و ئەدمین (Platform Settings)
CREATE TABLE IF NOT EXISTS `platform_settings` (
  `id` TINYINT NOT NULL DEFAULT 1,
  `student_name` VARCHAR(150) NOT NULL,
  `university` VARCHAR(150) NOT NULL,
  `admin_pin_hash` VARCHAR(255) NOT NULL,
  `fastpay_number` VARCHAR(50) NOT NULL,
  `fib_account` VARCHAR(100) NOT NULL,
  `zaincash_number` VARCHAR(50) NOT NULL,
  `commission_type` ENUM('fixed','percent') NOT NULL DEFAULT 'fixed',
  `commission_per_booking` DECIMAL(14,2) NOT NULL DEFAULT 5000.00,
  `commission_percent` DECIMAL(5,2) NOT NULL DEFAULT 10.00,
  `vip_subscription_price` DECIMAL(14,2) NOT NULL DEFAULT 25000.00,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ٦. خشتەی بەرگری لە هێرشی Brute-Force (Login Attempts)
CREATE TABLE IF NOT EXISTS `login_attempts` (
  `ip_key` VARCHAR(100) NOT NULL,
  `attempts` INT NOT NULL DEFAULT 0,
  `locked_until` BIGINT NOT NULL DEFAULT 0,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ip_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ٧. خشتەی نامە و داواکارییەکانی بۆت و واتسئەپ (Bot Inquiries)
CREATE TABLE IF NOT EXISTS `bot_inquiries` (
  `id` VARCHAR(64) NOT NULL,
  `sender_name` VARCHAR(150) NOT NULL,
  `sender_phone` VARCHAR(30) DEFAULT '',
  `channel` ENUM('web','whatsapp') NOT NULL DEFAULT 'web',
  `message` TEXT NOT NULL,
  `bot_reply` TEXT DEFAULT NULL,
  `status` ENUM('new','replied') NOT NULL DEFAULT 'new',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_bot_status_created` (`status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ٨. خشتەی چاودێریکردنی هەڵە و تەندروستی سیستەم (Error & Telemetry Logs)
CREATE TABLE IF NOT EXISTS `error_logs` (
  `id` VARCHAR(64) NOT NULL,
  `level` ENUM('error','warn','perf') NOT NULL DEFAULT 'error',
  `message` VARCHAR(1000) NOT NULL,
  `source` VARCHAR(300) DEFAULT '',
  `user_agent` VARCHAR(300) DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_err_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ٩. خشتەی مامەڵە داراییەکانی گیتوەی پارەدان (FIB / FastPay / ZainCash)
CREATE TABLE IF NOT EXISTS `payment_transactions` (
  `id` VARCHAR(64) NOT NULL,
  `booking_id` VARCHAR(64) NOT NULL,
  `provider` ENUM('fib','fastpay','zaincash','manual') NOT NULL DEFAULT 'manual',
  `provider_tx_id` VARCHAR(120) DEFAULT NULL,
  `amount_iqd` DECIMAL(14,2) NOT NULL DEFAULT 5000.00,
  `status` ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
  `raw_payload` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pay_provider_tx` (`provider_tx_id`),
  KEY `idx_pay_booking` (`booking_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- داتای سەرەتایی پارێزراو (Seed Data - Strong Bcrypt Hashes)
-- تێبینی: وشەی نهێنی ئەدمینی سەرەتایی = 2026 (بە Bcrypt هاش کراوە، دوای چوونەژوورەوە بیگۆڕە!)
-- ============================================================
INSERT IGNORE INTO `platform_settings`
(`id`, `student_name`, `university`, `admin_pin_hash`, `fastpay_number`, `fib_account`, `zaincash_number`, `commission_type`, `commission_per_booking`, `commission_percent`, `vip_subscription_price`)
VALUES
(1, 'بەڕێوەبەری کورد کەپر', 'Kurdistan', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0770 842 5532', 'FIB-KURDCABIN-2026', '0770 842 5532', 'fixed', 5000.00, 10.00, 25000.00);

INSERT IGNORE INTO `owners` (`id`, `name`, `phone`, `password_hash`, `region`, `fib_account`, `fastpay_account`, `total_earnings`, `hosted_guests_count`, `rating`) VALUES
('owner-1', 'بەڕێوەبەری کورد کەپر (ژمارەی فەرمی)', '07708425532', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'دووکان', 'FIB-9872-DUKAN', '07708425532', 0.00, 0, 4.95);

SET FOREIGN_KEY_CHECKS = 1;
