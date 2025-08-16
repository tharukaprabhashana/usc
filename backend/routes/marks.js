const express = require('express');
const Marks = require('../models/Marks');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const Teacher = require('../models/Teacher');
const { verifyToken, requireRole, requireTeacherAccess } = require('../middleware/auth');
const { marksValidation, validate } = require('../middleware/validation');

const router = express.Router();

// @route   POST /api/marks
// @desc    Create or update marks entry
// @access  Private (Admin/Teacher)
router.post('/', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  validate(marksValidation.create),
  async (req, res) => {
    try {
      const { 
        student, 
        class: classId, 
        academicYear, 
        term, 
        examType, 
        subjectMarks 
      } = req.body;
      
      // Verify student exists and belongs to the class
      const studentData = await Student.findById(student)
        .populate('currentClass');
      
      if (!studentData) {
        return res.status(404).json({ message: 'Student not found' });
      }
      
      if (studentData.currentClass._id.toString() !== classId) {
        return res.status(400).json({ 
          message: 'Student does not belong to the specified class' 
        });
      }
      
      // Verify class exists
      const classData = await Class.findById(classId);
      if (!classData) {
        return res.status(404).json({ message: 'Class not found' });
      }
      
      // For teachers, verify they have access to this class
      if (req.userRole === 'teacher') {
        const teacher = await Teacher.findOne({ user: req.userId });
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        const hasAccess = teacher.classesTaught.some(
          cls => cls.toString() === classId
        ) || (teacher.classInCharge && teacher.classInCharge.toString() === classId);
        
        if (!hasAccess) {
          return res.status(403).json({ 
            message: 'Access denied. You do not have permission for this class.' 
          });
        }
      }
      
      // Verify all subjects belong to the class
      const classSubjects = classData.subjects.map(s => s.toString());
      const providedSubjects = subjectMarks.map(sm => sm.subject);
      
      const invalidSubjects = providedSubjects.filter(
        subjectId => !classSubjects.includes(subjectId)
      );
      
      if (invalidSubjects.length > 0) {
        return res.status(400).json({ 
          message: 'Some subjects do not belong to the specified class' 
        });
      }
      
      // Check for existing marks entry
      const existingMarks = await Marks.findOne({
        student,
        class: classId,
        academicYear,
        term,
        examType: examType || 'final'
      });
      
      if (existingMarks) {
        return res.status(400).json({ 
          message: 'Marks already exist for this student, class, term, and exam type. Use PUT to update.' 
        });
      }
      
      // Get teacher ID for lastUpdatedBy
      let teacherId = null;
      if (req.userRole === 'teacher') {
        const teacher = await Teacher.findOne({ user: req.userId });
        teacherId = teacher._id;
      } else {
        // For admin, we might want to assign a default teacher or leave it as admin
        const classTeacher = await Teacher.findById(classData.classTeacher);
        teacherId = classTeacher ? classTeacher._id : null;
      }
      
      if (!teacherId) {
        return res.status(400).json({ message: 'Unable to determine teacher for marks entry' });
      }
      
      // Create marks entry
      const marks = new Marks({
        student,
        class: classId,
        academicYear,
        term,
        examType: examType || 'final',
        subjectMarks,
        lastUpdatedBy: teacherId
      });
      
      await marks.save();
      
      // Populate references for response
      await marks.populate([
        { path: 'student', select: 'enrollmentNumber fullName' },
        { path: 'class', select: 'grade section academicYear' },
        { path: 'subjectMarks.subject', select: 'subjectName subjectCode' },
        { path: 'lastUpdatedBy', select: 'fullName employeeId' }
      ]);
      
      res.status(201).json({
        message: 'Marks created successfully',
        marks
      });
      
    } catch (error) {
      console.error('Create marks error:', error);
      res.status(500).json({ 
        message: 'Failed to create marks',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }
);

// @route   POST /api/marks/bulk
// @desc    Create multiple marks entries (bulk)
// @access  Private (Admin/Teacher)
router.post('/bulk', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      const marksArray = req.body;
      
      if (!Array.isArray(marksArray) || marksArray.length === 0) {
        return res.status(400).json({ message: 'Request body must be a non-empty array of marks' });
      }
      
      const results = [];
      const errors = [];
      
      // Process each marks entry
      for (let i = 0; i < marksArray.length; i++) {
        try {
          const { 
            student, 
            class: classId, 
            academicYear, 
            term, 
            examType, 
            subjectMarks 
          } = marksArray[i];
          
          // Verify student exists and belongs to the class
          const studentData = await Student.findById(student)
            .populate('currentClass');
          
          if (!studentData) {
            errors.push({ index: i, error: 'Student not found', studentId: student });
            continue;
          }
          
          if (studentData.currentClass._id.toString() !== classId) {
            errors.push({ 
              index: i, 
              error: 'Student does not belong to the specified class',
              studentId: student 
            });
            continue;
          }
          
          // Verify class exists
          const classData = await Class.findById(classId);
          if (!classData) {
            errors.push({ index: i, error: 'Class not found', classId });
            continue;
          }
          
          // For teachers, verify they have access to this class
          if (req.userRole === 'teacher') {
            const teacher = await Teacher.findOne({ user: req.userId });
            if (!teacher) {
              return res.status(404).json({ message: 'Teacher profile not found' });
            }
            
            const hasAccess = teacher.classesTaught.some(
              cls => cls.toString() === classId
            ) || (teacher.classInCharge && teacher.classInCharge.toString() === classId);
            
            if (!hasAccess) {
              return res.status(403).json({ 
                message: 'Access denied. You do not have permission for this class.' 
              });
            }
          }
          
          // Verify all subjects belong to the class
          const classSubjects = classData.subjects.map(s => s.toString());
          const providedSubjects = subjectMarks.map(sm => sm.subject);
          
          const invalidSubjects = providedSubjects.filter(
            subjectId => !classSubjects.includes(subjectId)
          );
          
          if (invalidSubjects.length > 0) {
            errors.push({ 
              index: i, 
              error: 'Some subjects do not belong to the specified class',
              studentId: student 
            });
            continue;
          }
          
          // Get teacher ID for lastUpdatedBy
          let teacherId = null;
          if (req.userRole === 'teacher') {
            const teacher = await Teacher.findOne({ user: req.userId });
            teacherId = teacher._id;
          } else {
            const classTeacher = await Teacher.findById(classData.classTeacher);
            teacherId = classTeacher ? classTeacher._id : null;
          }

          if (!teacherId) {
            errors.push({ 
              index: i, 
              error: 'Unable to determine teacher for marks entry',
              studentId: student 
            });
            continue;
          }

          // Check if a marks record already exists for this student/class/term/exam combination
          let existingMarksRecord = await Marks.findOne({
            student,
            class: classId,
            academicYear,
            term,
            examType: examType || 'final'
          });

          if (existingMarksRecord) {
            // Update existing record by adding/updating subject marks
            for (const subjectMark of subjectMarks) {
              const existingSubjectIndex = existingMarksRecord.subjectMarks.findIndex(
                sm => sm.subject.toString() === subjectMark.subject.toString()
              );

              if (existingSubjectIndex > -1) {
                // Update existing subject mark
                existingMarksRecord.subjectMarks[existingSubjectIndex] = subjectMark;
              } else {
                // Add new subject mark
                existingMarksRecord.subjectMarks.push(subjectMark);
              }
            }

            existingMarksRecord.lastUpdatedBy = teacherId;
            await existingMarksRecord.save();

            // Populate references for response
            await existingMarksRecord.populate([
              { path: 'student', select: 'enrollmentNumber fullName' },
              { path: 'class', select: 'grade section academicYear' },
              { path: 'subjectMarks.subject', select: 'subjectName subjectCode' },
              { path: 'lastUpdatedBy', select: 'fullName employeeId' }
            ]);

            results.push({ index: i, marks: existingMarksRecord, action: 'updated' });
          } else {
            // Create new marks record
            try {
              const marks = new Marks({
                student,
                class: classId,
                academicYear,
                term,
                examType: examType || 'final',
                subjectMarks: subjectMarks,
                lastUpdatedBy: teacherId
              });

              await marks.save();

              // Populate references for response
              await marks.populate([
                { path: 'student', select: 'enrollmentNumber fullName' },
                { path: 'class', select: 'grade section academicYear' },
                { path: 'subjectMarks.subject', select: 'subjectName subjectCode' },
                { path: 'lastUpdatedBy', select: 'fullName employeeId' }
              ]);

              results.push({ index: i, marks, action: 'created' });
            } catch (error) {
              console.error('Error creating marks:', error);
              errors.push({
                index: i,
                error: 'Failed to create marks: ' + error.message,
                studentId: student
              });
            }
          }
          
        } catch (error) {
          console.error(`Error processing marks entry ${i}:`, error);
          errors.push({ 
            index: i, 
            error: error.message,
            studentId: marksArray[i]?.student 
          });
        }
      }
      
      const response = {
        message: `Bulk operation completed. ${results.length} successful, ${errors.length} failed.`,
        successful: results.length,
        failed: errors.length,
        results,
        errors
      };
      
      // Return 207 (Multi-Status) if there were partial failures, otherwise 201
      const statusCode = errors.length > 0 ? 207 : 201;
      res.status(statusCode).json(response);
      
    } catch (error) {
      console.error('Bulk create marks error:', error);
      res.status(500).json({ 
        message: 'Failed to process bulk marks creation',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }
);

// @route   GET /api/marks
// @desc    Get marks with filters
// @access  Private (Admin/Teacher)
router.get('/', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      const { 
        page = 1, 
        limit = 10, 
        classId, 
        studentId, 
        term, 
        academicYear, 
        examType,
        isPublished,
        subjectId
      } = req.query;
      
      // Build query
      let query = {};
      
      if (classId) query.class = classId;
      if (studentId) query.student = studentId;
      if (term) query.term = term;
      if (academicYear) query.academicYear = parseInt(academicYear);
      if (examType) query.examType = examType;
      if (isPublished !== undefined) query.isPublished = isPublished === 'true';
      if (subjectId) {
        // Filter marks records that contain the specified subject in subjectMarks
        query.subjectMarks = { $elemMatch: { subject: subjectId } };
      }
      
      // Role-based filtering for teachers
      if (req.userRole === 'teacher') {
        const teacher = await Teacher.findOne({ user: req.userId });
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        // Get classes the teacher has access to
        const teacherClassIds = [
          ...teacher.classesTaught,
          ...(teacher.classInCharge ? [teacher.classInCharge] : [])
        ];
        
        // If classId is specified, check if teacher has access
        if (classId) {
          if (!teacherClassIds.some(id => id.toString() === classId)) {
            return res.status(403).json({ 
              message: 'Access denied. You do not have permission for this class.' 
            });
          }
        } else {
          // Filter to only teacher's classes
          query.class = { $in: teacherClassIds };
        }
      }
      
      // Execute query with pagination
      const marks = await Marks.find(query)
        .populate('student', 'enrollmentNumber fullName')
        .populate('class', 'grade section academicYear')
        .populate('subjectMarks.subject', 'subjectName subjectCode')
        .populate('lastUpdatedBy', 'fullName employeeId')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
      
      const total = await Marks.countDocuments(query);
      
      res.json({
        marks,
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total
      });
      
    } catch (error) {
      console.error('Get marks error:', error);
      res.status(500).json({ message: 'Failed to fetch marks' });
    }
  }
);

// @route   GET /api/marks/statistics
// @desc    Get marks statistics
// @access  Private (Admin/Teacher)
router.get('/statistics', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      const { classId, subjectId, term, academicYear } = req.query;
      
      // Build query
      let query = {};
      if (classId) query.class = classId;
      if (term) query.term = term;
      if (academicYear) query.academicYear = academicYear;
      
      // Get all marks
      const marks = await Marks.find(query)
        .populate('student', 'enrollmentNumber fullName')
        .populate('class', 'grade section academicYear')
        .populate('subjectMarks.subject', 'subjectName subjectCode maxMarks');
      
      // Calculate statistics
      const totalStudents = [...new Set(marks.map(m => m.student._id.toString()))].length;
      const totalSubjects = subjectId ? 1 : [...new Set(marks.flatMap(m => m.subjectMarks.map(sm => sm.subject._id.toString())))].length;
      
      let subjectStats = {};
      marks.forEach(mark => {
        mark.subjectMarks.forEach(sm => {
          if (!subjectId || sm.subject._id.toString() === subjectId) {
            const subjectName = sm.subject.subjectName;
            if (!subjectStats[subjectName]) {
              subjectStats[subjectName] = {
                totalMarks: 0,
                maxMarks: 0,
                count: 0,
                passed: 0,
                failed: 0
              };
            }
            
            subjectStats[subjectName].totalMarks += sm.marksObtained;
            subjectStats[subjectName].maxMarks += sm.maxMarks;
            subjectStats[subjectName].count++;
            
            const percentage = (sm.marksObtained / sm.maxMarks) * 100;
            if (percentage >= 35) {
              subjectStats[subjectName].passed++;
            } else {
              subjectStats[subjectName].failed++;
            }
          }
        });
      });
      
      // Calculate averages
      Object.keys(subjectStats).forEach(subject => {
        const stats = subjectStats[subject];
        stats.averageMarks = stats.count > 0 ? stats.totalMarks / stats.count : 0;
        stats.averagePercentage = stats.count > 0 ? (stats.totalMarks / stats.maxMarks) * 100 : 0;
        stats.passRate = stats.count > 0 ? (stats.passed / stats.count) * 100 : 0;
      });
      
      res.json({
        totalStudents,
        totalSubjects,
        totalMarksRecords: marks.length,
        subjectStats
      });
      
    } catch (error) {
      console.error('Get marks statistics error:', error);
      res.status(500).json({ message: 'Failed to fetch marks statistics' });
    }
  }
);

// @route   GET /api/marks/:id
// @desc    Get marks by ID
// @access  Private (Admin/Teacher)
router.get('/:id', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      const marks = await Marks.findById(req.params.id)
        .populate('student', 'enrollmentNumber fullName email')
        .populate('class', 'grade section academicYear className')
        .populate('subjectMarks.subject', 'subjectName subjectCode maxMarks passMarks')
        .populate('lastUpdatedBy', 'fullName employeeId');
      
      if (!marks) {
        return res.status(404).json({ message: 'Marks not found' });
      }
      
      // Check teacher access
      if (req.userRole === 'teacher') {
        const teacher = await Teacher.findOne({ user: req.userId });
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        const hasAccess = teacher.classesTaught.some(
          cls => cls.toString() === marks.class._id.toString()
        ) || (teacher.classInCharge && 
             teacher.classInCharge.toString() === marks.class._id.toString());
        
        if (!hasAccess) {
          return res.status(403).json({ 
            message: 'Access denied. You do not have permission for this marks entry.' 
          });
        }
      }
      
      res.json({ marks });
      
    } catch (error) {
      console.error('Get marks error:', error);
      res.status(500).json({ message: 'Failed to fetch marks' });
    }
  }
);

// @route   PUT /api/marks/:id
// @desc    Update marks
// @access  Private (Admin/Teacher)
router.put('/:id', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  validate(marksValidation.update),
  async (req, res) => {
    try {
      const marks = await Marks.findById(req.params.id);
      
      if (!marks) {
        return res.status(404).json({ message: 'Marks not found' });
      }
      
      // Check teacher access
      if (req.userRole === 'teacher') {
        const teacher = await Teacher.findOne({ user: req.userId });
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        const hasAccess = teacher.classesTaught.some(
          cls => cls.toString() === marks.class.toString()
        ) || (teacher.classInCharge && 
             teacher.classInCharge.toString() === marks.class.toString());
        
        if (!hasAccess) {
          return res.status(403).json({ 
            message: 'Access denied. You do not have permission to update this marks entry.' 
          });
        }
        
        // Update lastUpdatedBy to current teacher
        marks.lastUpdatedBy = teacher._id;
      }
      
      // Update marks fields
      if (req.body.subjectMarks) {
        marks.subjectMarks = req.body.subjectMarks;
      }
      
      if (req.body.isPublished !== undefined) {
        marks.isPublished = req.body.isPublished;
        if (req.body.isPublished) {
          marks.publishedAt = new Date();
        }
      }
      
      await marks.save();
      
      // Populate references for response
      await marks.populate([
        { path: 'student', select: 'enrollmentNumber fullName' },
        { path: 'class', select: 'grade section academicYear' },
        { path: 'subjectMarks.subject', select: 'subjectName subjectCode' },
        { path: 'lastUpdatedBy', select: 'fullName employeeId' }
      ]);
      
      res.json({
        message: 'Marks updated successfully',
        marks
      });
      
    } catch (error) {
      console.error('Update marks error:', error);
      res.status(500).json({ message: 'Failed to update marks' });
    }
  }
);

// @route   DELETE /api/marks/:id
// @desc    Delete marks
// @access  Private (Admin)
router.delete('/:id', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const marks = await Marks.findById(req.params.id);
      
      if (!marks) {
        return res.status(404).json({ message: 'Marks not found' });
      }
      
      await Marks.findByIdAndDelete(req.params.id);
      
      res.json({ message: 'Marks deleted successfully' });
      
    } catch (error) {
      console.error('Delete marks error:', error);
      res.status(500).json({ message: 'Failed to delete marks' });
    }
  }
);

// @route   GET /api/marks/student/:studentId
// @desc    Get all marks for a specific student
// @access  Private (Admin/Teacher)
router.get('/student/:studentId', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      const { academicYear, term, isPublished } = req.query;
      
      // Verify student exists
      const student = await Student.findById(req.params.studentId)
        .populate('currentClass');
      
      if (!student) {
        return res.status(404).json({ message: 'Student not found' });
      }
      
      // Check teacher access
      if (req.userRole === 'teacher') {
        const teacher = await Teacher.findOne({ user: req.userId });
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        const hasAccess = teacher.classesTaught.some(
          cls => cls.toString() === student.currentClass._id.toString()
        ) || (teacher.classInCharge && 
             teacher.classInCharge.toString() === student.currentClass._id.toString());
        
        if (!hasAccess) {
          return res.status(403).json({ 
            message: 'Access denied. You do not have permission for this student.' 
          });
        }
      }
      
      // Build query
      let query = { student: req.params.studentId };
      
      if (academicYear) query.academicYear = parseInt(academicYear);
      if (term) query.term = term;
      if (isPublished !== undefined) query.isPublished = isPublished === 'true';
      
      const marks = await Marks.find(query)
        .populate('class', 'grade section academicYear')
        .populate('subjectMarks.subject', 'subjectName subjectCode maxMarks')
        .populate('lastUpdatedBy', 'fullName employeeId')
        .sort({ academicYear: -1, term: 1 });
      
      res.json({ 
        marks,
        student: {
          id: student._id,
          enrollmentNumber: student.enrollmentNumber,
          fullName: student.fullName,
          currentClass: student.currentClass
        }
      });
      
    } catch (error) {
      console.error('Get student marks error:', error);
      res.status(500).json({ message: 'Failed to fetch student marks' });
    }
  }
);

// @route   GET /api/marks/class/:classId/term/:term
// @desc    Get marks for all students in a class for a specific term
// @access  Private (Admin/Teacher)
router.get('/class/:classId/term/:term', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      const { classId, term } = req.params;
      const { academicYear, examType = 'final' } = req.query;
      
      // Check teacher access
      if (req.userRole === 'teacher') {
        const teacher = await Teacher.findOne({ user: req.userId });
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        const hasAccess = teacher.classesTaught.some(
          cls => cls.toString() === classId
        ) || (teacher.classInCharge && teacher.classInCharge.toString() === classId);
        
        if (!hasAccess) {
          return res.status(403).json({ 
            message: 'Access denied. You do not have permission for this class.' 
          });
        }
      }
      
      // Get class info
      const classData = await Class.findById(classId)
        .populate('subjects', 'subjectName subjectCode maxMarks');
      
      if (!classData) {
        return res.status(404).json({ message: 'Class not found' });
      }
      
      // Build query
      let query = {
        class: classId,
        term,
        examType
      };
      
      if (academicYear) {
        query.academicYear = parseInt(academicYear);
      } else {
        query.academicYear = classData.academicYear;
      }
      
      // Get marks for all students
      const marks = await Marks.find(query)
        .populate('student', 'enrollmentNumber fullName')
        .populate('subjectMarks.subject', 'subjectName subjectCode')
        .sort({ 'student.enrollmentNumber': 1 });
      
      // Calculate class statistics
      if (marks.length > 0) {
        const totalStudents = marks.length;
        const subjectStats = {};
        
        // Calculate subject-wise statistics
        classData.subjects.forEach(subject => {
          const subjectMarks = marks.map(mark => {
            const subjectMark = mark.subjectMarks.find(
              sm => sm.subject._id.toString() === subject._id.toString()
            );
            return subjectMark ? subjectMark.marksObtained : 0;
          }).filter(mark => mark > 0);
          
          if (subjectMarks.length > 0) {
            subjectStats[subject.subjectCode] = {
              subjectName: subject.subjectName,
              maxMarks: subject.maxMarks,
              highest: Math.max(...subjectMarks),
              lowest: Math.min(...subjectMarks),
              average: Math.round(subjectMarks.reduce((a, b) => a + b, 0) / subjectMarks.length),
              passCount: subjectMarks.filter(mark => (mark / subject.maxMarks) * 100 >= 35).length
            };
          }
        });
        
        res.json({
          marks,
          class: classData,
          statistics: {
            totalStudents,
            subjectStats
          }
        });
      } else {
        res.json({
          marks: [],
          class: classData,
          statistics: {
            totalStudents: 0,
            subjectStats: {}
          }
        });
      }
      
    } catch (error) {
      console.error('Get class marks error:', error);
      res.status(500).json({ message: 'Failed to fetch class marks' });
    }
  }
);

// @route   POST /api/marks/bulk-publish
// @desc    Bulk publish marks for a class and term
// @access  Private (Admin/Teacher)
router.post('/bulk-publish', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      const { classId, term, academicYear, examType = 'final', isPublished = true } = req.body;
      
      if (!classId || !term) {
        return res.status(400).json({ message: 'Class ID and term are required' });
      }
      
      // Check teacher access
      if (req.userRole === 'teacher') {
        const teacher = await Teacher.findOne({ user: req.userId });
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        const hasAccess = teacher.classesTaught.some(
          cls => cls.toString() === classId
        ) || (teacher.classInCharge && teacher.classInCharge.toString() === classId);
        
        if (!hasAccess) {
          return res.status(403).json({ 
            message: 'Access denied. You do not have permission for this class.' 
          });
        }
      }
      
      // Build query
      let query = {
        class: classId,
        term,
        examType
      };
      
      if (academicYear) {
        query.academicYear = parseInt(academicYear);
      }
      
      // Update marks
      const updateData = {
        isPublished,
        publishedAt: isPublished ? new Date() : null
      };
      
      const result = await Marks.updateMany(query, updateData);
      
      res.json({
        message: `${result.modifiedCount} marks entries ${isPublished ? 'published' : 'unpublished'} successfully`,
        modifiedCount: result.modifiedCount
      });
      
    } catch (error) {
      console.error('Bulk publish marks error:', error);
      res.status(500).json({ message: 'Failed to bulk publish marks' });
    }
  }
);

module.exports = router;
