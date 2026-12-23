require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`DriveMate backend server running on http://localhost:${PORT}/api/v1`);
    });
  } catch (err) {
    console.error('Failed to start DriveMate backend:', err.message);
    process.exit(1);
  }
}

startServer();
