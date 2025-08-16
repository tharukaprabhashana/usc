const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
  academicYear: {
    type: Number,
    required: [true, 'Academic year is required'],
    min: [2000, 'Academic year must be valid'],
    max: [new Date().getFullYear() + 5, 'Academic year cannot be too far in the future']
  },
  grade: {
    type: String,
    required: [true, 'Grade is required'],
    trim: true,
    enum: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13']
  },
  section: {
    type: String,
    required: [true, 'Section is required'],
    trim: true,
    uppercase: true,
    maxlength: [5, 'Section cannot exceed 5 characters']
  },
  className: {
    type: String,
    trim: true
  },
  classTeacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Teacher'
  },
  maxStudents: {
    type: Number,
    default: 40,
    min: [1, 'Max students must be at least 1']
  },
  currentStudentCount: {
    type: Number,
    default: 0,
    min: [0, 'Student count cannot be negative']
  },
  subjects: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  }],
  status: {
    type: String,
    enum: ['active', 'inactive', 'completed'],
    default: 'active'
  }
}, {
  timestamps: true
});

// Compound index for unique class identification
classSchema.index({ academicYear: 1, grade: 1, section: 1 }, { unique: true });

// Virtual for class display name
classSchema.virtual('displayName').get(function() {
  return `Grade ${this.grade}${this.section} (${this.academicYear})`;
});

// Pre-save middleware to generate className
classSchema.pre('save', function(next) {
  if (!this.className) {
    this.className = `Grade ${this.grade}${this.section}`;
  }
  next();
});

module.exports = mongoose.model('Class', classSchema);
