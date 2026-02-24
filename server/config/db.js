const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    console.warn(`⚠️ Running with disconnected database... Please fix MONGODB_URI in server/.env`);
    // Do not exit process (removed process.exit(1)) so frontend can still reach the API
  }
};

module.exports = connectDB;
