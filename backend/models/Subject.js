const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  subjectName: {
    type: String,
    required: [true, 'Subject name is required'],
    trim: true,
    maxlength: [100, 'Subject name cannot exceed 100 characters']
  },
  subjectCode: {
    type: String,
    required: [true, 'Subject code is required'],
    unique: true,
    uppercase: true,
    trim: true,
    maxlength: [10, 'Subject code cannot exceed 10 characters']
  },
  grade: {
    type: String,
    required: [true, 'Grade is required'],
    enum: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13']
  },
  maxMarks: {
    type: Number,
    default: 100,
    min: [1, 'Max marks must be at least 1'],
    max: [1000, 'Max marks cannot exceed 1000']
  },
  passMarks: {
    type: Number,
    default: 35,
    min: [0, 'Pass marks cannot be negative']
  },
  category: {
    type: String,
    enum: ['core', 'elective', 'optional'],
    default: 'core'
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Compound index for grade-specific subjects
subjectSchema.index({ grade: 1, subjectCode: 1 }, { unique: true });
subjectSchema.index({ subjectName: 'text' });

// Validation to ensure passMarks is not greater than maxMarks
subjectSchema.pre('save', function(next) {
  if (this.passMarks > this.maxMarks) {
    next(new Error('Pass marks cannot be greater than max marks'));
  }
  next();
});

module.exports = mongoose.model('Subject', subjectSchema);
