require('dotenv').config();
const app = require('./app');
const { connectDB, query } = require('./config/db');
const { seedDatabase } = require('./seed');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();

    if (process.env.AUTO_SEED_IF_EMPTY === 'true') {
      const rows = await query('SELECT COUNT(*) AS total FROM users');
      if (Number(rows[0]?.total || 0) === 0) {
        console.log('Empty database detected — running initial DriveMate demo seed...');
        await seedDatabase({ closeConnection: false });
      }
    }

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`DriveMate backend server running on http://0.0.0.0:${PORT}/api/v1`);
    });
  } catch (err) {
    console.error('Failed to start DriveMate backend:', err.message);
    process.exit(1);
  }
}

startServer();
