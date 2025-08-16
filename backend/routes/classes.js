const express = require('express');
const Class = require('../models/Class');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const { verifyToken, requireRole } = require('../middleware/auth');
const { classValidation, validate } = require('../middleware/validation');

const router = express.Router();

// @route   POST /api/classes
// @desc    Create a new class
// @access  Private (Admin)
router.post('/', 
  verifyToken, 
  requireRole('admin'),
  validate(classValidation.create),
  async (req, res) => {
    try {
      const { academicYear, grade, section, classTeacher, maxStudents, subjects } = req.body;
      
      // Check if class already exists for this academic year
      const existingClass = await Class.findOne({
        academicYear,
        grade,
        section: section.toUpperCase()
      });
      
      if (existingClass) {
        return res.status(400).json({ 
          message: `Class ${grade}${section.toUpperCase()} already exists for academic year ${academicYear}` 
        });
      }
      
      // Verify class teacher if provided
      if (classTeacher) {
        const teacher = await Teacher.findById(classTeacher);
        if (!teacher) {
          return res.status(400).json({ message: 'Invalid class teacher' });
        }
        
        // Check if teacher is already assigned as class teacher elsewhere
        const teacherAlreadyAssigned = await Class.findOne({
          classTeacher,
          academicYear,
          status: 'active'
        });
        
        if (teacherAlreadyAssigned) {
          return res.status(400).json({ 
            message: 'Teacher is already assigned as class teacher for another class this academic year' 
          });
        }
      }
      
      // Create class
      const newClass = new Class({
        academicYear,
        grade,
        section: section.toUpperCase(),
        classTeacher,
        maxStudents: maxStudents || 40,
        subjects: subjects || []
      });
      
      await newClass.save();
      
      // Update teacher's classInCharge if class teacher is assigned
      if (classTeacher) {
        await Teacher.findByIdAndUpdate(classTeacher, {
          classInCharge: newClass._id,
          $addToSet: { classesTaught: newClass._id }
        });
      }
      
      // Populate references for response
      await newClass.populate([
        { path: 'classTeacher', select: 'fullName employeeId' },
        { path: 'subjects', select: 'subjectName subjectCode' }
      ]);
      
      res.status(201).json({
        message: 'Class created successfully',
        class: newClass
      });
      
    } catch (error) {
      console.error('Create class error:', error);
      res.status(500).json({ 
        message: 'Failed to create class',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }
);

// @route   GET /api/classes
// @desc    Get all classes
// @access  Private (Admin)
router.get('/', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const { 
        page = 1, 
        limit = 10, 
        academicYear, 
        grade, 
        search 
      } = req.query;
      
      // Build query
      let query = {};
      
      if (academicYear) {
        query.academicYear = parseInt(academicYear);
      }
      
      if (grade) {
        query.grade = grade;
      }
      
      if (search) {
        query.$or = [
          { grade: { $regex: search, $options: 'i' } },
          { section: { $regex: search, $options: 'i' } },
          { className: { $regex: search, $options: 'i' } }
        ];
      }
      
      console.log('🔍 GET CLASSES DEBUG:');
      console.log('Query params:', req.query);
      console.log('Final query:', query);
      
      // Execute query with pagination
      const classes = await Class.find(query)
        .populate('classTeacher', 'fullName employeeId')
        .populate('subjects', 'subjectName subjectCode')
        .sort({ academicYear: -1, grade: 1, section: 1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
      
      const total = await Class.countDocuments(query);
      
      console.log('Query results:', { found: classes.length, total, page, limit });
      
      res.json({
        classes,
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total
      });
      
    } catch (error) {
      console.error('Get classes error:', error);
      res.status(500).json({ message: 'Failed to fetch classes' });
    }
  }
);

// @route   GET /api/classes/:id
// @desc    Get class by ID
// @access  Private (Admin)
router.get('/:id', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const classData = await Class.findById(req.params.id)
        .populate('classTeacher', 'fullName employeeId phone email')
        .populate('subjects', 'subjectName subjectCode grade maxMarks');
      
      if (!classData) {
        return res.status(404).json({ message: 'Class not found' });
      }
      
      // Get student count
      const studentCount = await Student.countDocuments({ 
        currentClass: classData._id, 
        status: 'active' 
      });
      
      res.json({ 
        class: {
          ...classData.toObject(),
          actualStudentCount: studentCount
        }
      });
      
    } catch (error) {
      console.error('Get class error:', error);
      res.status(500).json({ message: 'Failed to fetch class' });
    }
  }
);

// @route   PUT /api/classes/:id
// @desc    Update class
// @access  Private (Admin)
router.put('/:id', 
  verifyToken, 
  requireRole('admin'),
  validate(classValidation.update),
  async (req, res) => {
    try {
      const classData = await Class.findById(req.params.id);
      
      if (!classData) {
        return res.status(404).json({ message: 'Class not found' });
      }
      
      const { classTeacher, maxStudents, subjects, status } = req.body;
      
      // Handle class teacher change
      if (classTeacher !== undefined) {
        // Remove previous class teacher assignment
        if (classData.classTeacher) {
          await Teacher.findByIdAndUpdate(classData.classTeacher, {
            $unset: { classInCharge: 1 },
            $pull: { classesTaught: classData._id }
          });
        }
        
        // Assign new class teacher
        if (classTeacher) {
          const teacher = await Teacher.findById(classTeacher);
          if (!teacher) {
            return res.status(400).json({ message: 'Invalid class teacher' });
          }
          
          // Check if teacher is already class teacher elsewhere
          const teacherAlreadyAssigned = await Class.findOne({
            classTeacher,
            academicYear: classData.academicYear,
            status: 'active',
            _id: { $ne: classData._id }
          });
          
          if (teacherAlreadyAssigned) {
            return res.status(400).json({ 
              message: 'Teacher is already assigned as class teacher for another class this academic year' 
            });
          }
          
          await Teacher.findByIdAndUpdate(classTeacher, {
            classInCharge: classData._id,
            $addToSet: { classesTaught: classData._id }
          });
        }
        
        classData.classTeacher = classTeacher;
      }
      
      // Update other fields
      if (maxStudents !== undefined) {
        // Check if reducing capacity below current student count
        if (maxStudents < classData.currentStudentCount) {
          return res.status(400).json({ 
            message: `Cannot reduce capacity below current student count (${classData.currentStudentCount})` 
          });
        }
        classData.maxStudents = maxStudents;
      }
      
      if (subjects !== undefined) {
        classData.subjects = subjects;
      }
      
      if (status !== undefined) {
        classData.status = status;
      }
      
      await classData.save();
      
      // Populate references for response
      await classData.populate([
        { path: 'classTeacher', select: 'fullName employeeId' },
        { path: 'subjects', select: 'subjectName subjectCode' }
      ]);
      
      res.json({
        message: 'Class updated successfully',
        class: classData
      });
      
    } catch (error) {
      console.error('Update class error:', error);
      res.status(500).json({ message: 'Failed to update class' });
    }
  }
);

// @route   DELETE /api/classes/:id
// @desc    Delete class permanently
// @access  Private (Admin)
router.delete('/:id', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const classData = await Class.findById(req.params.id);
      
      if (!classData) {
        return res.status(404).json({ message: 'Class not found' });
      }
      
      // Check if class has active students
      const studentCount = await Student.countDocuments({ 
        currentClass: classData._id, 
        status: 'active' 
      });
      
      if (studentCount > 0) {
        return res.status(400).json({ 
          message: `Cannot delete class with ${studentCount} active students. Please transfer students first.` 
        });
      }
      
      // Remove class teacher assignment first
      if (classData.classTeacher) {
        await Teacher.findByIdAndUpdate(classData.classTeacher, {
          $unset: { classInCharge: 1 },
          $pull: { classesTaught: classData._id }
        });
      }
      
      // Permanently delete the class from database
      await Class.findByIdAndDelete(req.params.id);
      
      res.json({ message: 'Class deleted successfully' });
      
    } catch (error) {
      console.error('Delete class error:', error);
      res.status(500).json({ message: 'Failed to delete class' });
    }
  }
);

// @route   GET /api/classes/academic-year/:year
// @desc    Get classes by academic year
// @access  Private (Admin)
router.get('/academic-year/:year', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const academicYear = parseInt(req.params.year);
      
      const classes = await Class.find({ 
        academicYear
      })
        .populate('classTeacher', 'fullName employeeId')
        .populate('subjects', 'subjectName subjectCode')
        .sort({ grade: 1, section: 1 });
      
      res.json({ classes });
      
    } catch (error) {
      console.error('Get classes by academic year error:', error);
      res.status(500).json({ message: 'Failed to fetch classes' });
    }
  }
);

// @route   GET /api/classes/teacher/:teacherId
// @desc    Get classes taught by a specific teacher
// @access  Private (Admin)
router.get('/teacher/:teacherId', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const teacher = await Teacher.findById(req.params.teacherId)
        .populate('classesTaught', 'grade section academicYear currentStudentCount maxStudents')
        .populate('classInCharge', 'grade section academicYear currentStudentCount maxStudents');
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher not found' });
      }
      
      res.json({
        classesTaught: teacher.classesTaught,
        classInCharge: teacher.classInCharge
      });
      
    } catch (error) {
      console.error('Get classes by teacher error:', error);
      res.status(500).json({ message: 'Failed to fetch teacher classes' });
    }
  }
);

// @route   POST /api/classes/:id/assign-subjects
// @desc    Assign subjects to class
// @access  Private (Admin)
router.post('/:id/assign-subjects', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const { subjectIds } = req.body;
      
      if (!Array.isArray(subjectIds)) {
        return res.status(400).json({ message: 'subjectIds must be an array' });
      }
      
      const classData = await Class.findById(req.params.id);
      
      if (!classData) {
        return res.status(404).json({ message: 'Class not found' });
      }
      
      // Verify subjects exist and are for the correct grade
      const Subject = require('../models/Subject');
      const subjects = await Subject.find({ 
        _id: { $in: subjectIds },
        grade: classData.grade,
        isActive: true 
      });
      
      if (subjects.length !== subjectIds.length) {
        return res.status(400).json({ 
          message: 'Some subjects are invalid or not for the correct grade' 
        });
      }
      
      classData.subjects = subjectIds;
      await classData.save();
      
      await classData.populate('subjects', 'subjectName subjectCode grade');
      
      res.json({
        message: 'Subjects assigned successfully',
        subjects: classData.subjects
      });
      
    } catch (error) {
      console.error('Assign subjects error:', error);
      res.status(500).json({ message: 'Failed to assign subjects' });
    }
  }
);

// @route   GET /api/classes/stats/dashboard
// @desc    Get class statistics for dashboard
// @access  Private (Admin)
router.get('/stats/dashboard', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const totalClasses = await Class.countDocuments();
      const currentYear = new Date().getFullYear();
      
      const currentYearClasses = await Class.countDocuments({ 
        academicYear: currentYear
      });
      
      // Classes by grade
      const classesByGrade = await Class.aggregate([
        {
          $group: {
            _id: '$grade',
            count: { $sum: 1 },
            totalStudents: { $sum: '$currentStudentCount' },
            maxCapacity: { $sum: '$maxStudents' }
          }
        },
        { $sort: { _id: 1 } }
      ]);
      
      // Classes by academic year
      const classesByYear = await Class.aggregate([
        {
          $group: {
            _id: '$academicYear',
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: -1 } },
        { $limit: 5 }
      ]);
      
      // Capacity utilization
      const capacityStats = await Class.aggregate([
        {
          $group: {
            _id: null,
            totalCapacity: { $sum: '$maxStudents' },
            totalStudents: { $sum: '$currentStudentCount' }
          }
        }
      ]);
      
      const utilization = capacityStats.length > 0 
        ? Math.round((capacityStats[0].totalStudents / capacityStats[0].totalCapacity) * 100)
        : 0;
      
      res.json({
        totalClasses,
        currentYearClasses,
        classesByGrade,
        classesByYear,
        capacityUtilization: utilization
      });
      
    } catch (error) {
      console.error('Get class stats error:', error);
      res.status(500).json({ message: 'Failed to fetch class statistics' });
    }
  }
);

module.exports = router;
