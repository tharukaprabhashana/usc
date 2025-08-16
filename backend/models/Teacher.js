const mongoose = require('mongoose');

const teacherSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required'],
    unique: true
  },
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  employeeId: {
    type: String,
    required: [true, 'Employee ID is required'],
    unique: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true,
    match: [/^\+?[\d\s-()]+$/, 'Please enter a valid phone number']
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: { type: String, default: 'Sri Lanka' }
  },
  dateOfBirth: {
    type: Date
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other']
  },
  qualification: {
    type: String,
    trim: true
  },
  experience: {
    type: Number,
    min: [0, 'Experience cannot be negative']
  },
  joinDate: {
    type: Date,
    default: Date.now
  },
  subjectsTaught: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  }],
  classesTaught: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class'
  }],
  classInCharge: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'on-leave'],
    default: 'active'
  }
}, {
  timestamps: true
});

// Index for faster queries
teacherSchema.index({ employeeId: 1 });
teacherSchema.index({ fullName: 'text' });

module.exports = mongoose.model('Teacher', teacherSchema);
