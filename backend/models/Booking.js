const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  mobile: { type: String, required: true },
  vehicleNumber: { type: String, required: true },
  vehicleType: { 
    type: String, 
    enum: ['2W', '4W'], 
    required: true 
  },
  slotNumber: { type: String, required: true }, // 2W-001, 4W-001
  checkIn: { type: Date, required: true },
  checkOut: { type: Date, required: true },
status: { type: String, enum: ['active', 'cancelled', 'expired'], default: 'active' },
  charge: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);

