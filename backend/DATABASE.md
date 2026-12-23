# DriveMate MySQL Database Documentation (WampServer + phpMyAdmin)

**Database Name:** `drivemate_db`  
**Database Engine:** MySQL (InnoDB, `utf8mb4_unicode_ci`) via WampServer  
**Driver:** `mysql2/promise` with connection pooling (`backend/config/db.js`)

---

## 1. Relational Tables & Foreign Keys
Importable SQL file: [database/drivemate_db.sql](./database/drivemate_db.sql)

| # | Table | Primary Key | Foreign Keys | Unique / Indexed Columns |
|---|---|---|---|---|
| 1 | `users` | `id` | — | `uq_users_email (email)`, `idx_users_role (role)` |
| 2 | `drivers` | `id` | `user_id -> users.id` (`ON DELETE CASCADE`) | `uq_drivers_user (user_id)`, `uq_drivers_license (license_number)`, `idx_drivers_city (city)`, `idx_drivers_verification (verification_status)` |
| 3 | `vehicles` | `id` | `owner_id -> users.id` (`ON DELETE CASCADE`) | `uq_vehicles_reg (registration_number)`, `idx_vehicles_owner (owner_id)` |
| 4 | `bookings` | `id` | `customer_id -> users.id`, `driver_id -> users.id`, `driver_profile_id -> drivers.id`, `vehicle_id -> vehicles.id` | `uq_bookings_code (booking_code)`, `idx_bookings_customer`, `idx_bookings_driver`, `idx_bookings_travel_date`, `idx_bookings_status` |
| 5 | `reviews` | `id` | `customer_id -> users.id`, `driver_id -> users.id`, `booking_id -> bookings.id` | `uq_reviews_booking (booking_id)`, `idx_reviews_driver`, `idx_reviews_customer`, `CHECK (rating BETWEEN 1 AND 5)` |
| 6 | `payments` | `id` | `booking_id -> bookings.id`, `customer_id -> users.id`, `driver_id -> users.id` | `uq_payments_txn (transaction_id)`, `idx_payments_booking`, `idx_payments_customer`, `idx_payments_driver` |
| 7 | `notifications` | `id` | `recipient_id -> users.id` (`ON DELETE CASCADE`) | `idx_notifications_recipient` |
| 8 | `complaints` | `id` | `customer_id -> users.id`, `booking_id -> bookings.id` (`ON DELETE SET NULL`) | `uq_complaints_code (complaint_code)`, `idx_complaints_customer` |
| 9 | `contact_messages` | `id` | — | — |

---

## 2. Importing into WampServer / phpMyAdmin
1. Start **WampServer** and verify the tray icon is **green** (`wampmysqld64` running on port `3306`).
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`), sign in (`root` / empty password by default in WampServer).
3. Click **Import** → Choose [backend/database/drivemate_db.sql](./database/drivemate_db.sql) → Click **Import / Go**.
4. Seed demo data from terminal:
   ```bash
   cd backend
   npm run seed
   ```
   *(Note: Running `npm run seed` or `npm run dev` also automatically creates `drivemate_db` and its tables if not yet imported.)*
