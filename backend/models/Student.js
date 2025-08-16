const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  enrollmentNumber: {
    type: String,
    required: [true, 'Enrollment number is required'],
    unique: true,
    trim: true,
    uppercase: true
  },
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  phone: {
    type: String,
    trim: true,
    match: [/^\+?[\d\s-()]+$/, 'Please enter a valid phone number']
  },
  dateOfBirth: {
    type: Date,
    required: [true, 'Date of birth is required']
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    required: [true, 'Gender is required']
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: { type: String, default: 'Sri Lanka' }
  },
  guardian: {
    name: {
      type: String,
      required: [true, 'Guardian name is required'],
      trim: true
    },
    relationship: {
      type: String,
      enum: ['father', 'mother', 'guardian'],
      required: [true, 'Guardian relationship is required']
    },
    phone: {
      type: String,
      required: [true, 'Guardian phone is required'],
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    }
  },
  yearOfEnrollment: {
    type: Number,
    required: [true, 'Year of enrollment is required'],
    min: [2000, 'Enrollment year must be valid']
  },
  currentClass: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: [true, 'Current class is required']
  },
  previousClasses: [{
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class'
    },
    academicYear: Number,
    result: {
      type: String,
      enum: ['promoted', 'repeated', 'transferred']
    }
  }],
  medicalInfo: {
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    },
    allergies: [String],
    medications: [String],
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String
    }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'transferred', 'graduated'],
    default: 'active'
  },
  admissionDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for better performance
studentSchema.index({ enrollmentNumber: 1 });
studentSchema.index({ fullName: 'text' });
studentSchema.index({ currentClass: 1 });
studentSchema.index({ status: 1 });
studentSchema.index({ yearOfEnrollment: 1 });

// Virtual for student age
studentSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// Virtual for display name
studentSchema.virtual('displayName').get(function() {
  return `${this.fullName} (${this.enrollmentNumber})`;
});

module.exports = mongoose.model('Student', studentSchema);
