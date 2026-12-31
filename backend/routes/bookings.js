const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

// Dummy in-memory (replace with DB later)
const Booking = require('../models/Booking');

// ================= CREATE BOOKING =================
router.post('/book-slot', auth, async (req, res) => {
  try {
    const { name, mobile, vehicleNumber, vehicleType, slotNumber, checkIn, checkOut } = req.body;

    // Check for slot overlap
    const overlap = await Booking.findOne({
      slotNumber,
      status: 'active',
      $or: [
        { checkIn: { $lt: new Date(checkOut) }, checkOut: { $gt: new Date(checkIn) } }
      ]
    });

    if (overlap) {
      return res.status(400).json({ msg: 'Slot already booked for this time' });
    }

    const booking = new Booking({
      userId: req.user.id,
      name, mobile, vehicleNumber, vehicleType, slotNumber,
      checkIn: new Date(checkIn),
      checkOut: new Date(checkOut)
    });

    await booking.save();

    // Calculate parking charge: 20rs per hour, ceil
    const hours = Math.ceil((new Date(checkOut) - new Date(checkIn)) / 3600000);
    const charge = hours * 20;
    booking.charge = charge;
    await booking.save();

    res.json({ msg: 'Slot booked successfully', bookingId: booking._id, charge });
  } catch (err) {
    console.error("BOOK SLOT ERROR:", err);
    res.status(500).json({ msg: err.message });
  }
});

// ================= SPECIFIC ROUTES BEFORE PARAM ROUTES =================
router.get('/check-availability', async (req, res) => {
  try {
    const { vehicleType, checkIn, checkOut } = req.query;
    
    const overlapBookings = await Booking.find({
      vehicleType,
      status: 'active',
      checkIn: { $lt: new Date(checkOut) },
      checkOut: { $gt: new Date(checkIn) }
    });
    
    const busySlots = overlapBookings.map(b => b.slotNumber);
    
    res.json({ busySlots });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.get('/slots-status', auth, async (req, res) => {
  try {
    const now = new Date();
    const bookings = await Booking.find({ status: 'active' });
    
    const busySlots = bookings.map(b => b.slotNumber);
    
    res.json({
      '2W': Array.from({length: 500}, (_, i) => `2W-${String(i+1).padStart(3, '0')}`),
      '4W': Array.from({length: 200}, (_, i) => `4W-${String(i+1).padStart(3, '0')}`),
      busySlots
    });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.get('/history', auth, async (req, res) => {
  try {
    const userBookings = await Booking.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(userBookings);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// ================= AUTO-EXPIRE ENDPOINT (AUTH) =================
router.get('/expire-old', auth, async (req, res) => {
  try {
    const now = new Date();
    const result = await Booking.updateMany(
      { 
        status: 'active', 
        checkOut: { $lt: now } 
      },
      { status: 'expired' }
    );
    
    console.log(`🕐 Expired ${result.modifiedCount} old bookings (user: ${req.user.id})`);
    res.json({ 
      expired: result.modifiedCount, 
      message: `Expired ${result.modifiedCount} bookings` 
    });
  } catch (err) {
    console.error('💥 Expire-old error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// ================= TEST ENDPOINT (PUBLIC - NO AUTH) =================
router.get('/test-expire', async (req, res) => {
  try {
    const now = new Date();
    const before = await Booking.countDocuments({ status: 'active', checkOut: { $lt: now } });
    console.log(`🧪 Test expire - Found ${before} expired candidates`);
    
    const result = await Booking.updateMany(
      { status: 'active', checkOut: { $lt: now } },
      { status: 'expired' }
    );
    
    console.log(`🧪 Test expire SUCCESS: ${result.modifiedCount} bookings expired`);
    res.json({ 
      found: before,
      expired: result.modifiedCount,
      message: `Test expire: ${result.modifiedCount} bookings updated`
    });
  } catch (err) {
    console.error('💥 Test-expire error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// ================= PUBLIC TEST ENDPOINT (BEFORE ALL PARAM ROUTES) =================
router.get('/test-expire', async (req, res) => {
  console.log('🧪 TEST-EXPIRE HIT - PUBLIC ACCESS');
  
  try {
    const now = new Date();
    const candidates = await Booking.countDocuments({ 
      status: 'active', 
      checkOut: { $lt: now } 
    });
    
    console.log(`🧪 Candidates found: ${candidates}`);
    
    if (candidates === 0) {
      return res.json({
        timestamp: now.toISOString(),
        candidates: 0,
        expired: 0,
        message: 'No expired candidates found - Create test booking with past checkOut first'
      });
    }
    
    const result = await Booking.updateMany(
      { status: 'active', checkOut: { $lt: now } },
      { status: 'expired' }
    );
    
    console.log(`🧪 SUCCESS: ${result.modifiedCount}/${candidates} expired`);
    
    res.json({ 
      timestamp: now.toISOString(),
      candidates,
      expired: result.modifiedCount,
      total_updated: result.modifiedCount,
      message: `SUCCESS: ${result.modifiedCount}/${candidates} bookings expired`
    });
  } catch (err) {
    console.error('💥 TEST-EXPIRE ERROR:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/receipt/:id', auth, async (req, res) => {
  try {
    console.log('🔍 Receipt request - Booking ID:', req.params.id, 'User ID:', req.user.id);
    
    // Direct query matching BOTH ID and USER - no populate dependency
    const booking = await Booking.findOne({ 
      _id: req.params.id, 
      userId: req.user.id 
    }).lean(); // lean() for plain object, faster
    
    console.log('Found booking:', !!booking ? 'YES' : 'NO');
    
    if (!booking) {
      return res.status(404).json({ msg: 'Booking not found or access denied' });
    }
    
    res.json({
      id: booking._id,
      slotNumber: booking.slotNumber,
      vehicleNumber: booking.vehicleNumber,
      vehicleType: booking.vehicleType,
      name: booking.name,
      mobile: booking.mobile,
      checkIn: booking.checkIn,
      checkInFormatted: new Date(booking.checkIn).toLocaleString('en-IN'),
      checkOut: booking.checkOut,
      checkOutFormatted: new Date(booking.checkOut).toLocaleString('en-IN'),
      status: booking.status,
      charge: booking.charge
    });
  } catch (err) {
    console.error('💥 Receipt ERROR:', err.message);
    res.status(500).json({ msg: 'Server error generating receipt' });
  }   
});

// Get single booking (LAST - catches all other IDs)
router.get('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('userId', 'username email');
    if (!booking || booking.userId.toString() !== req.user.id) {
      return res.status(404).json({ msg: 'Booking not found' });
    }
    res.json(booking);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

module.exports = router;
