const express = require('express');
const Student = require('../models/Student');
const Class = require('../models/Class');
const { verifyToken, requireRole, requireStudentAccess } = require('../middleware/auth');
const { studentValidation, validate } = require('../middleware/validation');

const router = express.Router();

// @route   POST /api/students
// @desc    Create a new student
// @access  Private (Admin)
router.post('/', 
  verifyToken, 
  requireRole('admin'),
  validate(studentValidation.create),
  async (req, res) => {
    try {
      const studentData = req.body;
      
      // Check if enrollment number already exists
      const existingStudent = await Student.findOne({ 
        enrollmentNumber: studentData.enrollmentNumber.toUpperCase() 
      });
      
      if (existingStudent) {
        return res.status(400).json({ 
          message: 'Student already exists with this enrollment number' 
        });
      }
      
      // Check if email is provided and unique
      if (studentData.email) {
        const existingEmail = await Student.findOne({ 
          email: studentData.email.toLowerCase() 
        });
        
        if (existingEmail) {
          return res.status(400).json({ 
            message: 'Student already exists with this email' 
          });
        }
      }
      
      // Verify class exists and is active
      const classExists = await Class.findById(studentData.currentClass);
      if (!classExists || classExists.status !== 'active') {
        return res.status(400).json({ message: 'Invalid or inactive class' });
      }
      
      // Create student
      const student = new Student(studentData);
      await student.save();
      
      // Update class student count
      await Class.findByIdAndUpdate(studentData.currentClass, {
        $inc: { currentStudentCount: 1 }
      });
      
      // Populate references for response
      await student.populate('currentClass', 'grade section academicYear className');
      
      res.status(201).json({
        message: 'Student created successfully',
        student
      });
      
    } catch (error) {
      console.error('Create student error:', error);
      res.status(500).json({ 
        message: 'Failed to create student',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }
);

// @route   GET /api/students
// @desc    Get all students (Admin: all, Teacher: assigned classes only)
// @access  Private
router.get('/', 
  verifyToken, 
  async (req, res) => {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search, 
        class: classFilter,
        grade,
        academicYear 
      } = req.query;
      
      // Build base query
      let query = {};
      
      // Search functionality
      if (search) {
        query.$or = [
          { fullName: { $regex: search, $options: 'i' } },
          { enrollmentNumber: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ];
      }
      
      // Role-based filtering
      if (req.userRole === 'teacher') {
        const Teacher = require('../models/Teacher');
        const teacher = await Teacher.findOne({ user: req.userId });
        
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        // Get classes the teacher is associated with
        const teacherClassIds = [
          ...teacher.classesTaught,
          ...(teacher.classInCharge ? [teacher.classInCharge] : [])
        ];
        
        query.currentClass = { $in: teacherClassIds };
      }
      
      // Additional filters
      if (classFilter) {
        query.currentClass = classFilter;
      }
      
      // Build class filter for grade and academic year
      let classQuery = {};
      if (grade) classQuery.grade = grade;
      if (academicYear) classQuery.academicYear = parseInt(academicYear);
      
      if (Object.keys(classQuery).length > 0) {
        const classes = await Class.find(classQuery).select('_id');
        const classIds = classes.map(cls => cls._id);
        
        if (query.currentClass) {
          // Combine with existing class filter
          const existingClassIds = Array.isArray(query.currentClass.$in) 
            ? query.currentClass.$in 
            : [query.currentClass];
          query.currentClass = { 
            $in: existingClassIds.filter(id => 
              classIds.some(classId => classId.toString() === id.toString())
            )
          };
        } else {
          query.currentClass = { $in: classIds };
        }
      }
      
      console.log('🔍 GET STUDENTS DEBUG:');
      console.log('Query params:', req.query);
      console.log('Final query:', query);
      
      // Execute query with pagination
      const students = await Student.find(query)
        .populate('currentClass', 'grade section academicYear className')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
      
      const total = await Student.countDocuments(query);
      
      console.log('Query results:', { found: students.length, total, page, limit });
      console.log('Sample student data:', students.length > 0 ? students[0] : 'No students found');
      
      res.json({
        students,
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total
      });
      
    } catch (error) {
      console.error('Get students error:', error);
      res.status(500).json({ message: 'Failed to fetch students' });
    }
  }
);

// @route   GET /api/students/:id
// @desc    Get student by ID
// @access  Private
router.get('/:id', 
  verifyToken, 
  requireStudentAccess,
  async (req, res) => {
    try {
      const student = await Student.findById(req.params.id)
        .populate('currentClass', 'grade section academicYear className classTeacher')
        .populate('previousClasses.class', 'grade section academicYear');
      
      if (!student) {
        return res.status(404).json({ message: 'Student not found' });
      }
      
      res.json({ student });
      
    } catch (error) {
      console.error('Get student error:', error);
      res.status(500).json({ message: 'Failed to fetch student' });
    }
  }
);

// @route   PUT /api/students/:id
// @desc    Update student
// @access  Private (Admin)
router.put('/:id', 
  verifyToken, 
  requireRole('admin'),
  validate(studentValidation.update),
  async (req, res) => {
    try {
      const student = await Student.findById(req.params.id);
      
      if (!student) {
        return res.status(404).json({ message: 'Student not found' });
      }
      
      // Check if email is being updated and is unique
      if (req.body.email && req.body.email !== student.email) {
        const existingEmail = await Student.findOne({ 
          email: req.body.email.toLowerCase(),
          _id: { $ne: student._id }
        });
        
        if (existingEmail) {
          return res.status(400).json({ 
            message: 'Another student already exists with this email' 
          });
        }
      }
      
      // Handle class change
      const oldClassId = student.currentClass;
      const newClassId = req.body.currentClass;
      
      if (newClassId && newClassId.toString() !== oldClassId.toString()) {
        // Verify new class exists and is active
        const newClass = await Class.findById(newClassId);
        if (!newClass || newClass.status !== 'active') {
          return res.status(400).json({ message: 'Invalid or inactive class' });
        }
        
        // Update class student counts
        await Class.findByIdAndUpdate(oldClassId, {
          $inc: { currentStudentCount: -1 }
        });
        
        await Class.findByIdAndUpdate(newClassId, {
          $inc: { currentStudentCount: 1 }
        });
        
        // Add to previous classes
        student.previousClasses.push({
          class: oldClassId,
          academicYear: new Date().getFullYear(),
          result: 'transferred'
        });
      }
      
      // Add debugging
      console.log('=== UPDATE STUDENT DEBUG ===');
      console.log('Student ID:', req.params.id);
      console.log('Request body:', JSON.stringify(req.body, null, 2));
      console.log('Current student data before update:', JSON.stringify(student.toObject(), null, 2));
      
      // Update student fields - handle nested objects properly
      Object.keys(req.body).forEach(key => {
        if (req.body[key] !== undefined) {
          if (key === 'guardian' && typeof req.body[key] === 'object') {
            // Merge guardian object properly
            student.guardian = { ...student.guardian.toObject(), ...req.body[key] };
          } else if (key === 'address' && typeof req.body[key] === 'object') {
            // Merge address object properly
            student.address = { ...student.address.toObject(), ...req.body[key] };
          } else {
            student[key] = req.body[key];
          }
        }
      });
      
      console.log('Student data after assignment:', JSON.stringify(student.toObject(), null, 2));
      
      await student.save();
      
      console.log('Student saved successfully');
      console.log('==========================');      // Populate references for response
      await student.populate('currentClass', 'grade section academicYear className');
      
      res.json({
        message: 'Student updated successfully',
        student
      });
      
    } catch (error) {
      console.error('Update student error:', error);
      res.status(500).json({ message: 'Failed to update student' });
    }
  }
);

// @route   DELETE /api/students/:id
// @desc    Delete student permanently
// @access  Private (Admin)
router.delete('/:id', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      console.log('=== DELETE STUDENT DEBUG ===');
      console.log('Student ID to delete:', req.params.id);
      
      const student = await Student.findById(req.params.id);
      console.log('Found student:', student ? student.fullName : 'NOT FOUND');
      
      if (!student) {
        return res.status(404).json({ message: 'Student not found' });
      }
      
      // Update class student count before deletion
      if (student.currentClass) {
        console.log('Updating class student count for class:', student.currentClass);
        await Class.findByIdAndUpdate(student.currentClass, {
          $inc: { currentStudentCount: -1 }
        });
        console.log('Class student count updated');
      }
      
      // Delete student permanently
      console.log('Permanently deleting student...');
      const deleteResult = await Student.findByIdAndDelete(req.params.id);
      console.log('Delete result:', deleteResult ? 'SUCCESS' : 'FAILED');
      console.log('============================');
      
      res.json({ message: 'Student deleted successfully' });
      
    } catch (error) {
      console.error('Delete student error:', error);
      res.status(500).json({ message: 'Failed to delete student' });
    }
  }
);

// @route   POST /api/students/promote
// @desc    Bulk promote students to next class
// @access  Private (Admin)
router.post('/promote', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const { studentIds, targetClassId, result = 'promoted' } = req.body;
      
      if (!Array.isArray(studentIds) || studentIds.length === 0) {
        return res.status(400).json({ message: 'Student IDs array is required' });
      }
      
      if (!targetClassId) {
        return res.status(400).json({ message: 'Target class ID is required' });
      }
      
      // Verify target class exists and is active
      const targetClass = await Class.findById(targetClassId);
      if (!targetClass || targetClass.status !== 'active') {
        return res.status(400).json({ message: 'Invalid or inactive target class' });
      }
      
      // Get students to promote
      const students = await Student.find({ 
        _id: { $in: studentIds }
      }).populate('currentClass');
      
      if (students.length === 0) {
        return res.status(404).json({ message: 'No students found' });
      }
      
      // Check class capacity
      if (targetClass.currentStudentCount + students.length > targetClass.maxStudents) {
        return res.status(400).json({ 
          message: `Target class capacity exceeded. Available spots: ${targetClass.maxStudents - targetClass.currentStudentCount}` 
        });
      }
      
      // Track class changes for updating counts
      const classChanges = {};
      
      // Update each student
      for (const student of students) {
        const oldClassId = student.currentClass._id.toString();
        
        // Track class count changes
        if (!classChanges[oldClassId]) {
          classChanges[oldClassId] = 0;
        }
        classChanges[oldClassId] -= 1;
        
        // Add to previous classes
        student.previousClasses.push({
          class: student.currentClass._id,
          academicYear: student.currentClass.academicYear,
          result
        });
        
        // Update current class
        student.currentClass = targetClassId;
        await student.save();
      }
      
      // Update class student counts
      for (const [classId, change] of Object.entries(classChanges)) {
        await Class.findByIdAndUpdate(classId, {
          $inc: { currentStudentCount: change }
        });
      }
      
      // Update target class count
      await Class.findByIdAndUpdate(targetClassId, {
        $inc: { currentStudentCount: students.length }
      });
      
      res.json({
        message: `${students.length} students promoted successfully`,
        promotedCount: students.length
      });
      
    } catch (error) {
      console.error('Promote students error:', error);
      res.status(500).json({ message: 'Failed to promote students' });
    }
  }
);

// @route   GET /api/students/class/:classId
// @desc    Get students by class ID
// @access  Private
router.get('/class/:classId', 
  verifyToken, 
  async (req, res) => {
    try {
      const { page = 1, limit = 50 } = req.query;
      
      // Check access permissions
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
      
      const query = {
        currentClass: req.params.classId
      };
      
      const students = await Student.find(query)
        .select('enrollmentNumber fullName email dateOfBirth gender guardian status')
        .sort({ enrollmentNumber: 1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
      
      const total = await Student.countDocuments(query);
      
      res.json({
        students,
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total
      });
      
    } catch (error) {
      console.error('Get students by class error:', error);
      res.status(500).json({ message: 'Failed to fetch students' });
    }
  }
);

// @route   GET /api/students/stats/dashboard
// @desc    Get student statistics for dashboard
// @access  Private
router.get('/stats/dashboard', 
  verifyToken, 
  async (req, res) => {
    try {
      let query = {};
      
      // Role-based filtering
      if (req.userRole === 'teacher') {
        const Teacher = require('../models/Teacher');
        const teacher = await Teacher.findOne({ user: req.userId });
        
        if (teacher) {
          const teacherClassIds = [
            ...teacher.classesTaught,
            ...(teacher.classInCharge ? [teacher.classInCharge] : [])
          ];
          query.currentClass = { $in: teacherClassIds };
        }
      }
      
      const totalStudents = await Student.countDocuments(query);
      
      // Recent enrollments (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const recentEnrollments = await Student.countDocuments({
        ...query,
        createdAt: { $gte: thirtyDaysAgo }
      });
      
      // Students by gender
      const studentsByGender = await Student.aggregate([
        { $match: query },
        {
          $group: {
            _id: '$gender',
            count: { $sum: 1 }
          }
        }
      ]);
      
      // Students by grade (if admin)
      let studentsByGrade = [];
      if (req.userRole === 'admin') {
        studentsByGrade = await Student.aggregate([
          { $match: query },
          {
            $lookup: {
              from: 'classes',
              localField: 'currentClass',
              foreignField: '_id',
              as: 'class'
            }
          },
          { $unwind: '$class' },
          {
            $group: {
              _id: '$class.grade',
              count: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } }
        ]);
      }
      
      res.json({
        totalStudents,
        recentEnrollments,
        studentsByGender,
        studentsByGrade
      });
      
    } catch (error) {
      console.error('Get student stats error:', error);
      res.status(500).json({ message: 'Failed to fetch student statistics' });
    }
  }
);

module.exports = router;
