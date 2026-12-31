const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
// Serve frontend files (project root)
app.use(express.static(__dirname));

app.get('/', (req, res) => {
  res.sendFile('index.html', { root: __dirname });
});

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/ezparking')

  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err.message));

// Routes
app.use('/api/auth', require('./backend/routes/auth'));
app.use('/api/bookings', require('./backend/routes/bookings'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'OK' }));

// ================= AUTO-EXPIRE CRON =================
const cron = require('node-cron');
const Booking = require('./backend/models/Booking');

// Startup expire sweep
mongoose.connection.once('connected', async () => {
  console.log('🚀 Running startup expire sweep...');
  const result = await Booking.updateMany(
    { status: 'active', checkOut: { $lt: new Date() } },
    { status: 'expired' }
  );
  console.log(`🚀 Startup: Expired ${result.modifiedCount} bookings`);
});

// Auto-expire every 5 minutes
cron.schedule('*/5 * * * *', async () => {
  try {
    const result = await Booking.updateMany(
      { status: 'active', checkOut: { $lt: new Date() } },
      { status: 'expired' }
    );
    if (result.modifiedCount > 0) {
      console.log(`⏰ AUTO-EXPIRE: ${result.modifiedCount} bookings expired`);
    }
  } catch (err) {
    console.error('⏰ CRON ERROR:', err.message);
  }
});

console.log('⏰ Auto-expire cron scheduled (every 5 mins)');

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
