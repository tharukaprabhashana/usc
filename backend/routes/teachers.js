const express = require('express');
const User = require('../models/User');
const Teacher = require('../models/Teacher');
const { verifyToken, requireRole } = require('../middleware/auth');
const { teacherValidation, validate } = require('../middleware/validation');

const router = express.Router();

// @route   POST /api/teachers
// @desc    Create a new teacher
// @access  Private (Admin)
router.post('/', 
  verifyToken, 
  requireRole('admin'),
  validate(teacherValidation.create),
  async (req, res) => {
    console.log('🚀 CREATE TEACHER ROUTE HIT - SERVER UPDATED');
    try {
      const { 
        email, 
        password, 
        fullName, 
        employeeId, 
        phone, 
        address, 
        dateOfBirth, 
        gender, 
        qualification, 
        experience, 
        subjectsTaught, 
        classesTaught, 
        classInCharge 
      } = req.body;
      
      // Check if email already exists
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists with this email' });
      }
      
      // Check if employee ID already exists
      const existingTeacher = await Teacher.findOne({ employeeId });
      if (existingTeacher) {
        return res.status(400).json({ message: 'Teacher already exists with this employee ID' });
      }
      
      console.log('=== CREATE TEACHER DEBUG ===');
      console.log('Request body:', JSON.stringify(req.body, null, 2));
      console.log('Extracted fullName:', fullName);
      console.log('Extracted email:', email);
      console.log('============================');
      
      // Create user account
      const user = new User({
        name: fullName,  // Add the name field that's required by the User model
        email: email.toLowerCase(),
        password,
        role: 'teacher'
      });
      
      console.log('User object before save:', JSON.stringify(user.toObject(), null, 2));
      
      await user.save();
      
      // Create teacher profile
      const teacher = new Teacher({
        user: user._id,
        fullName,
        employeeId,
        phone,
        address,
        dateOfBirth,
        gender,
        qualification,
        experience,
        subjectsTaught: subjectsTaught || [],
        classesTaught: classesTaught || [],
        classInCharge: classInCharge || undefined  // Set to undefined if empty string
      });
      
      await teacher.save();
      
      // Populate references for response
      await teacher.populate([
        { path: 'subjectsTaught', select: 'subjectName subjectCode grade' },
        { path: 'classesTaught', select: 'grade section academicYear' },
        { path: 'classInCharge', select: 'grade section academicYear' }
      ]);
      
      res.status(201).json({
        message: 'Teacher created successfully',
        teacher: {
          ...teacher.toObject(),
          user: {
            id: user._id,
            email: user.email,
            role: user.role,
            isActive: user.isActive
          }
        }
      });
      
    } catch (error) {
      console.error('Create teacher error:', error);
      res.status(500).json({ 
        message: 'Failed to create teacher',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }
);

// @route   GET /api/teachers
// @desc    Get all teachers
// @access  Private (Admin)
router.get('/', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search, 
        status, 
        subject, 
        class: classFilter 
      } = req.query;
      
      // Build query
      let query = {};
      
      if (status) {
        query.status = status;
      }
      
      if (subject) {
        query.subjectsTaught = subject;
      }
      
      if (classFilter) {
        query.classesTaught = classFilter;
      }
      
      // Search in name and employee ID
      if (search) {
        query.$or = [
          { fullName: { $regex: search, $options: 'i' } },
          { employeeId: { $regex: search, $options: 'i' } }
        ];
      }
      
      // Execute query with pagination
      const teachers = await Teacher.find(query)
        .populate('user', 'email isActive createdAt lastLogin')
        .populate('subjectsTaught', 'subjectName subjectCode grade')
        .populate('classesTaught', 'grade section academicYear')
        .populate('classInCharge', 'grade section academicYear')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
      
      const total = await Teacher.countDocuments(query);
      
      res.json({
        teachers,
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total
      });
      
    } catch (error) {
      console.error('Get teachers error:', error);
      res.status(500).json({ message: 'Failed to fetch teachers' });
    }
  }
);

// @route   GET /api/teachers/:id
// @desc    Get teacher by ID
// @access  Private (Admin)
router.get('/:id', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const teacher = await Teacher.findById(req.params.id)
        .populate('user', 'email isActive createdAt lastLogin')
        .populate('subjectsTaught', 'subjectName subjectCode grade maxMarks')
        .populate('classesTaught', 'grade section academicYear maxStudents currentStudentCount')
        .populate('classInCharge', 'grade section academicYear maxStudents currentStudentCount');
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher not found' });
      }
      
      res.json({ teacher });
      
    } catch (error) {
      console.error('Get teacher error:', error);
      res.status(500).json({ message: 'Failed to fetch teacher' });
    }
  }
);

// @route   PUT /api/teachers/:id
// @desc    Update teacher
// @access  Private (Admin)
router.put('/:id', 
  verifyToken, 
  requireRole('admin'),
  validate(teacherValidation.update),
  async (req, res) => {
    try {
      const teacher = await Teacher.findById(req.params.id);
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher not found' });
      }
      
      // Add debugging
      console.log('=== UPDATE TEACHER DEBUG ===');
      console.log('Teacher ID:', req.params.id);
      console.log('Request body:', JSON.stringify(req.body, null, 2));
      console.log('Current teacher data before update:', JSON.stringify(teacher.toObject(), null, 2));
      
      // Update teacher fields - handle nested objects properly
      Object.keys(req.body).forEach(key => {
        if (req.body[key] !== undefined) {
          if (key === 'address' && typeof req.body[key] === 'object') {
            // Merge address object properly
            teacher.address = { ...teacher.address?.toObject() || {}, ...req.body[key] };
          } else if (key === 'classInCharge') {
            // Handle empty classInCharge (set to undefined instead of empty string)
            teacher[key] = req.body[key] || undefined;
          } else {
            teacher[key] = req.body[key];
          }
        }
      });
      
      console.log('Teacher data after assignment:', JSON.stringify(teacher.toObject(), null, 2));
      
      await teacher.save();
      
      // If fullName is updated, also update the corresponding User's name
      if (req.body.fullName) {
        await User.findByIdAndUpdate(teacher.user, { name: req.body.fullName });
        console.log('User name updated to:', req.body.fullName);
      }
      
      console.log('Teacher saved successfully');
      console.log('=========================');      // Populate references for response
      await teacher.populate([
        { path: 'user', select: 'email isActive' },
        { path: 'subjectsTaught', select: 'subjectName subjectCode grade' },
        { path: 'classesTaught', select: 'grade section academicYear' },
        { path: 'classInCharge', select: 'grade section academicYear' }
      ]);
      
      res.json({
        message: 'Teacher updated successfully',
        teacher
      });
      
    } catch (error) {
      console.error('Update teacher error:', error);
      res.status(500).json({ message: 'Failed to update teacher' });
    }
  }
);

// @route   DELETE /api/teachers/:id
// @desc    Delete teacher (also deletes user account)
// @access  Private (Admin)
router.delete('/:id', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const teacher = await Teacher.findById(req.params.id);
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher not found' });
      }
      
      // Delete user account first
      await User.findByIdAndDelete(teacher.user);
      
      // Delete teacher profile
      await Teacher.findByIdAndDelete(req.params.id);
      
      res.json({ message: 'Teacher deleted successfully' });
      
    } catch (error) {
      console.error('Delete teacher error:', error);
      res.status(500).json({ message: 'Failed to delete teacher' });
    }
  }
);

// @route   GET /api/teachers/profile/me
// @desc    Get current teacher's profile
// @access  Private (Teacher)
router.get('/profile/me', 
  verifyToken, 
  requireRole('teacher'), 
  async (req, res) => {
    try {
      const teacher = await Teacher.findOne({ user: req.userId })
        .populate('user', 'email isActive lastLogin')
        .populate('subjectsTaught', 'subjectName subjectCode grade maxMarks')
        .populate('classesTaught', 'grade section academicYear maxStudents currentStudentCount')
        .populate('classInCharge', 'grade section academicYear maxStudents currentStudentCount');
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher profile not found' });
      }
      
      res.json({ teacher });
      
    } catch (error) {
      console.error('Get teacher profile error:', error);
      res.status(500).json({ message: 'Failed to fetch teacher profile' });
    }
  }
);

// @route   PUT /api/teachers/profile/me
// @desc    Update current teacher's profile (limited fields)
// @access  Private (Teacher)
router.put('/profile/me', 
  verifyToken, 
  requireRole('teacher'), 
  async (req, res) => {
    try {
      const teacher = await Teacher.findOne({ user: req.userId });
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher profile not found' });
      }
      
      // Allow teachers to update only certain fields
      const allowedFields = ['phone', 'address'];
      const updates = {};
      
      allowedFields.forEach(field => {
        if (req.body[field] !== undefined) {
          updates[field] = req.body[field];
        }
      });
      
      Object.assign(teacher, updates);
      await teacher.save();
      
      res.json({
        message: 'Profile updated successfully',
        teacher
      });
      
    } catch (error) {
      console.error('Update teacher profile error:', error);
      res.status(500).json({ message: 'Failed to update profile' });
    }
  }
);

// @route   GET /api/teachers/assign/classes/:teacherId
// @desc    Get available classes for teacher assignment
// @access  Private (Admin)
router.get('/assign/classes/:teacherId', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const teacher = await Teacher.findById(req.params.teacherId)
        .populate('classesTaught');
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher not found' });
      }
      
      const Class = require('../models/Class');
      
      // Get all active classes
      const allClasses = await Class.find({ status: 'active' })
        .sort({ academicYear: -1, grade: 1, section: 1 });
      
      // Get currently assigned class IDs
      const assignedClassIds = teacher.classesTaught.map(cls => cls._id.toString());
      
      // Filter available classes
      const availableClasses = allClasses.filter(cls => 
        !assignedClassIds.includes(cls._id.toString())
      );
      
      res.json({
        assignedClasses: teacher.classesTaught,
        availableClasses
      });
      
    } catch (error) {
      console.error('Get assignable classes error:', error);
      res.status(500).json({ message: 'Failed to fetch assignable classes' });
    }
  }
);

// @route   POST /api/teachers/:id/assign-classes
// @desc    Assign classes to teacher
// @access  Private (Admin)
router.post('/:id/assign-classes', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const { classIds } = req.body;
      
      if (!Array.isArray(classIds)) {
        return res.status(400).json({ message: 'classIds must be an array' });
      }
      
      const teacher = await Teacher.findById(req.params.id);
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher not found' });
      }
      
      // Add new classes (avoid duplicates)
      const currentClassIds = teacher.classesTaught.map(id => id.toString());
      const newClassIds = classIds.filter(id => !currentClassIds.includes(id));
      
      teacher.classesTaught.push(...newClassIds);
      await teacher.save();
      
      await teacher.populate('classesTaught', 'grade section academicYear');
      
      res.json({
        message: 'Classes assigned successfully',
        classesTaught: teacher.classesTaught
      });
      
    } catch (error) {
      console.error('Assign classes error:', error);
      res.status(500).json({ message: 'Failed to assign classes' });
    }
  }
);

// @route   DELETE /api/teachers/:id/classes/:classId
// @desc    Remove class from teacher
// @access  Private (Admin)
router.delete('/:id/classes/:classId', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const teacher = await Teacher.findById(req.params.id);
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher not found' });
      }
      
      teacher.classesTaught = teacher.classesTaught.filter(
        classId => classId.toString() !== req.params.classId
      );
      
      // Also remove as class in charge if applicable
      if (teacher.classInCharge && teacher.classInCharge.toString() === req.params.classId) {
        teacher.classInCharge = undefined;
      }
      
      await teacher.save();
      
      res.json({ message: 'Class removed from teacher successfully' });
      
    } catch (error) {
      console.error('Remove class from teacher error:', error);
      res.status(500).json({ message: 'Failed to remove class from teacher' });
    }
  }
);

module.exports = router;
