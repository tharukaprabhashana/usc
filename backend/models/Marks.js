const mongoose = require('mongoose');

const marksSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student reference is required']
  },
  class: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: [true, 'Class reference is required']
  },
  academicYear: {
    type: Number,
    required: [true, 'Academic year is required'],
    min: [2000, 'Academic year must be valid']
  },
  term: {
    type: String,
    enum: ['1st Term', '2nd Term', '3rd Term'],
    required: [true, 'Term is required']
  },
  examType: {
    type: String,
    enum: ['midterm', 'final', 'quiz', 'assignment', 'project'],
    default: 'final'
  },
  subjectMarks: [{
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true
    },
    marksObtained: {
      type: Number,
      required: [true, 'Marks obtained is required'],
      min: [0, 'Marks cannot be negative']
    },
    maxMarks: {
      type: Number,
      required: [true, 'Max marks is required'],
      min: [1, 'Max marks must be at least 1']
    },
    grade: {
      type: String,
      enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F']
    },
    percentage: {
      type: Number,
      min: [0, 'Percentage cannot be negative'],
      max: [100, 'Percentage cannot exceed 100']
    },
    isPassed: {
      type: Boolean,
      default: true
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: [200, 'Remarks cannot exceed 200 characters']
    }
  }],
  totalMarks: {
    type: Number,
    default: 0
  },
  maxTotalMarks: {
    type: Number,
    default: 0
  },
  overallPercentage: {
    type: Number,
    min: [0, 'Percentage cannot be negative'],
    max: [100, 'Percentage cannot exceed 100']
  },
  overallGrade: {
    type: String,
    enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F']
  },
  rank: {
    type: Number,
    min: [1, 'Rank must be at least 1']
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Teacher',
    required: [true, 'Last updated by is required']
  },
  isPublished: {
    type: Boolean,
    default: false
  },
  publishedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Unique index for student/class/term/exam combination - allows one record per student per term/exam
marksSchema.index({ 
  student: 1, 
  class: 1, 
  academicYear: 1, 
  term: 1, 
  examType: 1 
}, { unique: true });

// Index for queries
marksSchema.index({ class: 1, term: 1, academicYear: 1 });
marksSchema.index({ student: 1, academicYear: 1 });

// Pre-save middleware to calculate totals and grades
marksSchema.pre('save', function(next) {
  if (this.subjectMarks && this.subjectMarks.length > 0) {
    let totalObtained = 0;
    let totalMax = 0;
    
    // Calculate individual subject percentages and grades
    this.subjectMarks.forEach(subjectMark => {
      // Calculate percentage
      subjectMark.percentage = Math.round((subjectMark.marksObtained / subjectMark.maxMarks) * 100);
      
      // Calculate grade based on percentage
      subjectMark.grade = calculateGrade(subjectMark.percentage);
      
      // Determine if passed (assuming 35% is pass)
      subjectMark.isPassed = subjectMark.percentage >= 35;
      
      totalObtained += subjectMark.marksObtained;
      totalMax += subjectMark.maxMarks;
    });
    
    // Calculate overall totals
    this.totalMarks = totalObtained;
    this.maxTotalMarks = totalMax;
    this.overallPercentage = Math.round((totalObtained / totalMax) * 100);
    this.overallGrade = calculateGrade(this.overallPercentage);
  }
  
  next();
});

// Helper function to calculate grade
function calculateGrade(percentage) {
  if (percentage >= 95) return 'A+';
  if (percentage >= 90) return 'A';
  if (percentage >= 85) return 'A-';
  if (percentage >= 80) return 'B+';
  if (percentage >= 75) return 'B';
  if (percentage >= 70) return 'B-';
  if (percentage >= 65) return 'C+';
  if (percentage >= 60) return 'C';
  if (percentage >= 55) return 'C-';
  if (percentage >= 50) return 'D+';
  if (percentage >= 35) return 'D';
  return 'F';
}

module.exports = mongoose.model('Marks', marksSchema);
