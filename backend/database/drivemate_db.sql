-- DriveMate MySQL Database Schema (WampServer / phpMyAdmin Compatible)
-- Database: drivemate_db
-- Tagline: Book a Driver. Enjoy the Journey.

CREATE DATABASE IF NOT EXISTS `drivemate_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `drivemate_db`;

-- 1. Users Table (Customers, Drivers, Administrators)
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('customer', 'driver', 'admin') NOT NULL DEFAULT 'customer',
  `profile_image` LONGTEXT NULL,
  `city` VARCHAR(100) NOT NULL DEFAULT 'Mumbai',
  `address` VARCHAR(255) NOT NULL DEFAULT '',
  `preferences` JSON NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Drivers Table (1:1 Professional Driver Profile linked to users)
CREATE TABLE IF NOT EXISTS `drivers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `experience` INT UNSIGNED NOT NULL DEFAULT 1,
  `license_number` VARCHAR(50) NOT NULL,
  `license_doc_status` ENUM('not_submitted', 'submitted', 'approved', 'rejected') NOT NULL DEFAULT 'not_submitted',
  `license_doc_name` VARCHAR(255) NOT NULL DEFAULT '',
  `license_doc_path` VARCHAR(255) NOT NULL DEFAULT '',
  `license_doc_mime` VARCHAR(100) NOT NULL DEFAULT '',
  `license_doc_data` LONGBLOB NULL,
  `license_doc_uploaded_at` DATETIME NULL,
  `license_doc_rejection_reason` VARCHAR(500) NOT NULL DEFAULT '',
  `identity_doc_status` ENUM('not_submitted', 'submitted', 'approved', 'rejected') NOT NULL DEFAULT 'not_submitted',
  `identity_doc_name` VARCHAR(255) NOT NULL DEFAULT '',
  `identity_doc_path` VARCHAR(255) NOT NULL DEFAULT '',
  `identity_doc_mime` VARCHAR(100) NOT NULL DEFAULT '',
  `identity_doc_data` LONGBLOB NULL,
  `identity_doc_uploaded_at` DATETIME NULL,
  `identity_doc_rejection_reason` VARCHAR(500) NOT NULL DEFAULT '',
  `city` VARCHAR(100) NOT NULL,
  `service_areas` JSON NULL,
  `languages` JSON NULL,
  `transmission_types` JSON NULL,
  `specialties` JSON NULL,
  `description` TEXT NULL,
  `hourly_rate` DECIMAL(10,2) NOT NULL DEFAULT 180.00,
  `daily_rate` DECIMAL(10,2) NOT NULL DEFAULT 1300.00,
  `trip_base_rate` DECIMAL(10,2) NOT NULL DEFAULT 850.00,
  `availability_status` ENUM('available', 'busy', 'on_leave') NOT NULL DEFAULT 'available',
  `blocked_dates` JSON NULL,
  `time_slots` JSON NULL,
  `verification_status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `rejection_reason` VARCHAR(500) NOT NULL DEFAULT '',
  `average_rating` DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  `total_reviews` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_trips` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_drivers_user` (`user_id`),
  UNIQUE KEY `uq_drivers_license` (`license_number`),
  KEY `idx_drivers_city` (`city`),
  KEY `idx_drivers_verification` (`verification_status`),
  CONSTRAINT `fk_drivers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Vehicles Table (Customer-owned personal vehicles)
CREATE TABLE IF NOT EXISTS `vehicles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `owner_id` INT UNSIGNED NOT NULL,
  `vehicle_type` ENUM('Sedan', 'SUV', 'Hatchback', 'MPV', 'Luxury') NOT NULL,
  `brand` VARCHAR(80) NOT NULL,
  `model` VARCHAR(100) NOT NULL,
  `registration_number` VARCHAR(30) NOT NULL,
  `fuel_type` ENUM('Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid') NOT NULL,
  `transmission` ENUM('Manual', 'Automatic') NOT NULL DEFAULT 'Manual',
  `seating_capacity` TINYINT UNSIGNED NOT NULL DEFAULT 5,
  `color` VARCHAR(60) NOT NULL DEFAULT 'Metallic Silver',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_vehicles_reg` (`registration_number`),
  KEY `idx_vehicles_owner` (`owner_id`),
  CONSTRAINT `fk_vehicles_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Bookings Table
CREATE TABLE IF NOT EXISTS `bookings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_code` VARCHAR(30) NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `driver_id` INT UNSIGNED NOT NULL,
  `driver_profile_id` INT UNSIGNED NOT NULL,
  `vehicle_id` INT UNSIGNED NOT NULL,
  `pickup_location` VARCHAR(255) NOT NULL,
  `destination` VARCHAR(255) NOT NULL,
  `travel_date` VARCHAR(10) NOT NULL,
  `pickup_time` VARCHAR(10) NOT NULL,
  `time_slot` VARCHAR(60) NOT NULL DEFAULT 'Morning (6 AM - 12 PM)',
  `trip_type` ENUM('one-way', 'round-trip', 'outstation', 'local') NOT NULL,
  `estimated_duration` INT UNSIGNED NOT NULL DEFAULT 1,
  `distance` DECIMAL(10,2) NOT NULL DEFAULT 50.00,
  `special_instructions` TEXT NULL,
  `fare` DECIMAL(10,2) NOT NULL,
  `fare_breakdown` JSON NULL,
  `booking_status` ENUM('pending', 'confirmed', 'started', 'rejected', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  `rejection_reason` VARCHAR(500) NOT NULL DEFAULT '',
  `payment_status` ENUM('pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
  `is_reviewed` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bookings_code` (`booking_code`),
  KEY `idx_bookings_customer` (`customer_id`),
  KEY `idx_bookings_driver` (`driver_id`),
  KEY `idx_bookings_travel_date` (`travel_date`),
  KEY `idx_bookings_status` (`booking_status`),
  CONSTRAINT `fk_bookings_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_bookings_driver` FOREIGN KEY (`driver_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_bookings_driver_profile` FOREIGN KEY (`driver_profile_id`) REFERENCES `drivers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_bookings_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Reviews Table (1 review per completed booking)
CREATE TABLE IF NOT EXISTS `reviews` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` INT UNSIGNED NOT NULL,
  `driver_id` INT UNSIGNED NOT NULL,
  `booking_id` INT UNSIGNED NOT NULL,
  `rating` TINYINT UNSIGNED NOT NULL,
  `comment` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_reviews_booking` (`booking_id`),
  KEY `idx_reviews_driver` (`driver_id`),
  KEY `idx_reviews_customer` (`customer_id`),
  CONSTRAINT `chk_reviews_rating` CHECK (`rating` BETWEEN 1 AND 5),
  CONSTRAINT `fk_reviews_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_reviews_driver` FOREIGN KEY (`driver_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_reviews_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Payments Table (Simulated payment history per booking)
CREATE TABLE IF NOT EXISTS `payments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_id` INT UNSIGNED NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `driver_id` INT UNSIGNED NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `payment_method` ENUM('Pending', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Wallet') NOT NULL DEFAULT 'Pending',
  `transaction_id` VARCHAR(60) NOT NULL,
  `payment_status` ENUM('pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
  `payment_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payments_txn` (`transaction_id`),
  KEY `idx_payments_booking` (`booking_id`),
  KEY `idx_payments_customer` (`customer_id`),
  KEY `idx_payments_driver` (`driver_id`),
  CONSTRAINT `fk_payments_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_payments_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_payments_driver` FOREIGN KEY (`driver_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Notifications Table
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `recipient_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `type` ENUM('booking', 'payment', 'verification', 'review', 'system') NOT NULL DEFAULT 'system',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_recipient` (`recipient_id`),
  CONSTRAINT `fk_notifications_recipient` FOREIGN KEY (`recipient_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Complaints Table
CREATE TABLE IF NOT EXISTS `complaints` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `complaint_code` VARCHAR(30) NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `booking_id` INT UNSIGNED NULL,
  `category` VARCHAR(60) NOT NULL DEFAULT 'Service',
  `priority` ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
  `subject` VARCHAR(200) NOT NULL,
  `description` TEXT NOT NULL,
  `status` ENUM('open', 'in-progress', 'resolved', 'closed') NOT NULL DEFAULT 'open',
  `admin_response` TEXT NULL,
  `resolved_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_complaints_code` (`complaint_code`),
  KEY `idx_complaints_customer` (`customer_id`),
  CONSTRAINT `fk_complaints_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_complaints_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Public Contact Messages Table
CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `subject` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
