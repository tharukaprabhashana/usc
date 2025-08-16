const express = require('express');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const { verifyToken, requireRole } = require('../middleware/auth');
const { subjectValidation, validate } = require('../middleware/validation');

const router = express.Router();

// @route   POST /api/subjects
// @desc    Create a new subject
// @access  Private (Admin)
router.post('/', 
  verifyToken, 
  requireRole('admin'),
  validate(subjectValidation.create),
  async (req, res) => {
    try {
      const { 
        subjectName, 
        subjectCode, 
        grade, 
        maxMarks, 
        passMarks, 
        category, 
        description 
      } = req.body;
      
      // Check if subject code already exists for this grade
      const existingSubject = await Subject.findOne({
        subjectCode: subjectCode.toUpperCase(),
        grade
      });
      
      if (existingSubject) {
        return res.status(400).json({ 
          message: `Subject with code ${subjectCode.toUpperCase()} already exists for grade ${grade}` 
        });
      }
      
      // Create subject
      const subject = new Subject({
        subjectName,
        subjectCode: subjectCode.toUpperCase(),
        grade,
        maxMarks: maxMarks || 100,
        passMarks: passMarks || 35,
        category: category || 'core',
        description
      });
      
      await subject.save();
      
      res.status(201).json({
        message: 'Subject created successfully',
        subject
      });
      
    } catch (error) {
      console.error('Create subject error:', error);
      
      // Handle MongoDB duplicate key error
      if (error.code === 11000) {
        const field = Object.keys(error.keyValue)[0];
        const value = error.keyValue[field];
        return res.status(400).json({ 
          message: `Subject with ${field} '${value}' already exists` 
        });
      }
      
      res.status(500).json({ 
        message: 'Failed to create subject',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }
);

// @route   GET /api/subjects
// @desc    Get all subjects
// @access  Private (Admin)
router.get('/', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const { 
        page = 1, 
        limit = 10, 
        grade, 
        category, 
        search 
      } = req.query;
      
      // Build query
      let query = {};
      
      if (grade) {
        query.grade = grade;
      }
      
      if (category) {
        query.category = category;
      }
      
      if (search) {
        query.$or = [
          { subjectName: { $regex: search, $options: 'i' } },
          { subjectCode: { $regex: search, $options: 'i' } }
        ];
      }
      
      // Execute query with pagination
      const subjects = await Subject.find(query)
        .sort({ grade: 1, subjectName: 1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
      
      const total = await Subject.countDocuments(query);
      
      res.json({
        subjects,
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total
      });
      
    } catch (error) {
      console.error('Get subjects error:', error);
      res.status(500).json({ message: 'Failed to fetch subjects' });
    }
  }
);

// @route   GET /api/subjects/:id
// @desc    Get subject by ID
// @access  Private (Admin)
router.get('/:id', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const subject = await Subject.findById(req.params.id);
      
      if (!subject) {
        return res.status(404).json({ message: 'Subject not found' });
      }
      
      // Get classes that have this subject
      const classes = await Class.find({ 
        subjects: subject._id,
        status: 'active' 
      }).select('grade section academicYear className');
      
      res.json({ 
        subject: {
          ...subject.toObject(),
          assignedClasses: classes
        }
      });
      
    } catch (error) {
      console.error('Get subject error:', error);
      res.status(500).json({ message: 'Failed to fetch subject' });
    }
  }
);

// @route   PUT /api/subjects/:id
// @desc    Update subject
// @access  Private (Admin)
router.put('/:id', 
  verifyToken, 
  requireRole('admin'),
  validate(subjectValidation.update),
  async (req, res) => {
    try {
      const subject = await Subject.findById(req.params.id);
      
      if (!subject) {
        return res.status(404).json({ message: 'Subject not found' });
      }
      
      // Update subject fields
      Object.keys(req.body).forEach(key => {
        if (req.body[key] !== undefined) {
          subject[key] = req.body[key];
        }
      });
      
      await subject.save();
      
      res.json({
        message: 'Subject updated successfully',
        subject
      });
      
    } catch (error) {
      console.error('Update subject error:', error);
      
      // Handle MongoDB duplicate key error
      if (error.code === 11000) {
        const field = Object.keys(error.keyValue)[0];
        const value = error.keyValue[field];
        return res.status(400).json({ 
          message: `Subject with ${field} '${value}' already exists` 
        });
      }
      
      res.status(500).json({ message: 'Failed to update subject' });
    }
  }
);

// @route   DELETE /api/subjects/:id
// @desc    Delete subject (set isActive to false)
// @access  Private (Admin)
router.delete('/:id', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const subject = await Subject.findById(req.params.id);
      
      if (!subject) {
        return res.status(404).json({ message: 'Subject not found' });
      }
      
      // Check if subject is assigned to any active classes
      const assignedClasses = await Class.countDocuments({ 
        subjects: subject._id,
        status: 'active' 
      });
      
      if (assignedClasses > 0) {
        return res.status(400).json({ 
          message: `Cannot delete subject assigned to ${assignedClasses} active classes. Please remove from classes first.` 
        });
      }
      
      // Permanently delete the subject from database
      const deleteResult = await Subject.findByIdAndDelete(req.params.id);
      
      if (!deleteResult) {
        return res.status(404).json({ message: 'Subject not found during deletion' });
      }
      
      res.json({ message: 'Subject deleted successfully' });
      
    } catch (error) {
      console.error('Delete subject error:', error);
      res.status(500).json({ message: 'Failed to delete subject' });
    }
  }
);

// @route   GET /api/subjects/grade/:grade
// @desc    Get subjects by grade
// @access  Private
router.get('/grade/:grade', 
  verifyToken, 
  async (req, res) => {
    try {
      const { category } = req.query;
      
      let query = { 
        grade: req.params.grade
      };
      
      if (category) {
        query.category = category;
      }
      
      const subjects = await Subject.find(query)
        .select('subjectName subjectCode maxMarks passMarks category')
        .sort({ category: 1, subjectName: 1 });
      
      res.json({ subjects });
      
    } catch (error) {
      console.error('Get subjects by grade error:', error);
      res.status(500).json({ message: 'Failed to fetch subjects' });
    }
  }
);

// @route   GET /api/subjects/class/:classId
// @desc    Get subjects assigned to a specific class
// @access  Private
router.get('/class/:classId', 
  verifyToken, 
  async (req, res) => {
    try {
      // Check access permissions for teachers
      if (req.userRole === 'teacher') {
        const Teacher = require('../models/Teacher');
        const teacher = await Teacher.findOne({ user: req.userId });
        
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        // Check if teacher has access to this class
        const hasAccess = teacher.classesTaught.some(
          classId => classId.toString() === req.params.classId
        ) || (teacher.classInCharge && 
             teacher.classInCharge.toString() === req.params.classId);
        
        if (!hasAccess) {
          return res.status(403).json({ 
            message: 'Access denied. You do not have permission for this class.' 
          });
        }
      }
      
      const classData = await Class.findById(req.params.classId)
        .populate('subjects', 'subjectName subjectCode maxMarks passMarks category description');
      
      if (!classData) {
        return res.status(404).json({ message: 'Class not found' });
      }
      
      res.json({ 
        subjects: classData.subjects,
        class: {
          id: classData._id,
          grade: classData.grade,
          section: classData.section,
          academicYear: classData.academicYear
        }
      });
      
    } catch (error) {
      console.error('Get subjects by class error:', error);
      res.status(500).json({ message: 'Failed to fetch class subjects' });
    }
  }
);

// @route   GET /api/subjects/available/:grade
// @desc    Get available subjects for a grade (not assigned to a specific class)
// @access  Private (Admin)
router.get('/available/:grade', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const { classId } = req.query;
      
      let query = { 
        grade: req.params.grade
      };
      
      // If classId is provided, exclude subjects already assigned to that class
      if (classId) {
        const classData = await Class.findById(classId).select('subjects');
        if (classData && classData.subjects.length > 0) {
          query._id = { $nin: classData.subjects };
        }
      }
      
      const subjects = await Subject.find(query)
        .select('subjectName subjectCode maxMarks passMarks category description')
        .sort({ category: 1, subjectName: 1 });
      
      res.json({ subjects });
      
    } catch (error) {
      console.error('Get available subjects error:', error);
      res.status(500).json({ message: 'Failed to fetch available subjects' });
    }
  }
);

// @route   GET /api/subjects/teacher/:teacherId
// @desc    Get subjects taught by a specific teacher
// @access  Private (Admin)
router.get('/teacher/:teacherId', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const Teacher = require('../models/Teacher');
      const teacher = await Teacher.findById(req.params.teacherId)
        .populate('subjectsTaught', 'subjectName subjectCode grade maxMarks category');
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher not found' });
      }
      
      res.json({ 
        subjects: teacher.subjectsTaught,
        teacher: {
          id: teacher._id,
          fullName: teacher.fullName,
          employeeId: teacher.employeeId
        }
      });
      
    } catch (error) {
      console.error('Get subjects by teacher error:', error);
      res.status(500).json({ message: 'Failed to fetch teacher subjects' });
    }
  }
);

// @route   GET /api/subjects/stats/dashboard
// @desc    Get subject statistics for dashboard
// @access  Private (Admin)
router.get('/stats/dashboard', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const totalSubjects = await Subject.countDocuments();
      const activeSubjects = await Subject.countDocuments();
      
      // Subjects by category
      const subjectsByCategory = await Subject.aggregate([
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 }
          }
        }
      ]);
      
      // Subjects by grade
      const subjectsByGrade = await Subject.aggregate([
        {
          $group: {
            _id: '$grade',
            count: { $sum: 1 },
            coreSubjects: {
              $sum: { $cond: [{ $eq: ['$category', 'core'] }, 1, 0] }
            },
            electiveSubjects: {
              $sum: { $cond: [{ $eq: ['$category', 'elective'] }, 1, 0] }
            }
          }
        },
        { $sort: { _id: 1 } }
      ]);
      
      // Most common max marks
      const maxMarksDistribution = await Subject.aggregate([
        {
          $group: {
            _id: '$maxMarks',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 5 }
      ]);
      
      res.json({
        totalSubjects,
        activeSubjects,
        inactiveSubjects: totalSubjects - activeSubjects,
        subjectsByCategory,
        subjectsByGrade,
        maxMarksDistribution
      });
      
    } catch (error) {
      console.error('Get subject stats error:', error);
      res.status(500).json({ message: 'Failed to fetch subject statistics' });
    }
  }
);

module.exports = router;
