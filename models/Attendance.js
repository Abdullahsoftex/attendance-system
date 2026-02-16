const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  checkInTime: {
    type: Date,
    required: true
  },
  checkOutTime: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['present', 'late', 'absent', 'half-day'],
    default: 'present'
  },
  totalHours: {
    type: Number, // in seconds
    default: 0
  },
  notes: {
    type: String
  }
}, {
  timestamps: true
});

// Create index for faster queries
attendanceSchema.index({ userId: 1, checkInTime: -1 });

// Calculate total hours before saving
attendanceSchema.pre('save', function(next) {
  if (this.checkOutTime && this.checkInTime) {
    const diff = this.checkOutTime - this.checkInTime;
    this.totalHours = Math.floor(diff / 1000); // Convert to seconds
  }
  next();
});

module.exports = mongoose.model('Attendance', attendanceSchema);
