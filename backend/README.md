# DriveMate Backend API (Node.js + Express.js + MySQL)

**Tagline:** *Book a Driver. Enjoy the Journey.*

Modular Node.js + Express.js + MySQL (`mysql2`) backend for **DriveMate** running on WampServer (`drivemate_db`). Customers register their own vehicles and book verified professional drivers for One-Way, Round-Trip, Local, or Outstation journeys.

---

## Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MySQL (WampServer + phpMyAdmin) using `mysql2` connection pooling
- **Authentication:** JWT (`jsonwebtoken`) + `bcrypt` password hashing
- **Validation:** `express-validator`
- **File Uploads:** `multer` (protected local storage in `uploads/documents`)
- **Security:** `helmet`, `cors`, `express-rate-limit`, parameterized SQL queries

---

## Setup Instructions (WampServer + MySQL)

### 1. Start WampServer & Configure MySQL
1. Launch **WampServer** and confirm MySQL (`wampmysqld64`) is running on `localhost:3306`.
2. Optional: Open `http://localhost/phpmyadmin` and import [database/drivemate_db.sql](./database/drivemate_db.sql) (the backend also auto-initializes the schema on startup).

### 2. Install Dependencies
```bash
cd backend
npm install
```

### 3. Environment Variables (`backend/.env`)
```env
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=drivemate_db
JWT_SECRET=your_secure_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 4. Seed Demo Data
```bash
npm run seed
```
Demo accounts seeded (password `password123`):
- **Customer:** `customer@drivemate.com`
- **Driver:** `driver@drivemate.com`
- **Admin:** `admin@drivemate.com`

### 5. Run the Backend & Frontend
```bash
# Terminal 1 (Backend)
cd backend
npm run dev

# Terminal 2 (Frontend from project root)
npm run dev
```
- Backend API: `http://localhost:5000/api/v1`
- Frontend App: `http://localhost:5173`

### 6. Run Tests
```bash
cd backend
npm run test:db
npm test
npm run test:unit
```
