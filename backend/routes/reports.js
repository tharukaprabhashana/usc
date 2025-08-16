const express = require('express');
const Marks = require('../models/Marks');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const Teacher = require('../models/Teacher');
const ReportGenerator = require('../utils/reportGenerator');
const ExcelReportGenerator = require('../utils/excelReportGenerator');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/reports/student/:studentId
// @desc    Generate student report card
// @access  Private (Admin/Teacher)
router.get('/student/:studentId', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      const { term, academicYear, examType = 'final', format = 'pdf' } = req.query;
      
      if (!term) {
        return res.status(400).json({ message: 'Term is required' });
      }
      
      // Get student data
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
      
      // Get marks data
      const query = {
        student: req.params.studentId,
        term,
        examType,
        isPublished: true
      };
      
      if (academicYear) {
        query.academicYear = parseInt(academicYear);
      } else {
        query.academicYear = student.currentClass.academicYear;
      }
      
      const marks = await Marks.findOne(query)
        .populate('subjectMarks.subject', 'subjectName subjectCode maxMarks')
        .populate('lastUpdatedBy', 'fullName employeeId');
      
      if (!marks) {
        return res.status(404).json({ 
          message: 'No published marks found for the specified criteria' 
        });
      }
      
      if (format === 'excel') {
        // Generate Excel report
        const workbook = await ExcelReportGenerator.generateStudentMarksExcel(
          student, marks, student.currentClass
        );
        
        res.setHeader(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="report_${student.enrollmentNumber}_${term}.xlsx"`
        );
        
        await workbook.xlsx.write(res);
        res.end();
        
      } else {
        // Generate PDF report
        const pdfBuffer = await ReportGenerator.generateStudentReportCard(
          student, marks, student.currentClass
        );
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="report_${student.enrollmentNumber}_${term}.pdf"`
        );
        
        res.send(pdfBuffer);
      }
      
    } catch (error) {
      console.error('Generate student report error:', error);
      res.status(500).json({ message: 'Failed to generate student report' });
    }
  }
);

// @route   GET /api/reports/class/:classId
// @desc    Generate class progress report
// @access  Private (Admin/Teacher)
router.get('/class/:classId', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      const { term, academicYear, examType = 'final', format = 'pdf' } = req.query;
      
      if (!term) {
        return res.status(400).json({ message: 'Term is required' });
      }
      
      // Check teacher access
      if (req.userRole === 'teacher') {
        const teacher = await Teacher.findOne({ user: req.userId });
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        const hasAccess = teacher.classesTaught.some(
          cls => cls.toString() === req.params.classId
        ) || (teacher.classInCharge && 
             teacher.classInCharge.toString() === req.params.classId);
        
        if (!hasAccess) {
          return res.status(403).json({ 
            message: 'Access denied. You do not have permission for this class.' 
          });
        }
      }
      
      // Get class data
      const classData = await Class.findById(req.params.classId)
        .populate('subjects', 'subjectName subjectCode maxMarks');
      
      if (!classData) {
        return res.status(404).json({ message: 'Class not found' });
      }
      
      // Get marks data
      const query = {
        class: req.params.classId,
        term,
        examType,
        isPublished: true
      };
      
      if (academicYear) {
        query.academicYear = parseInt(academicYear);
      } else {
        query.academicYear = classData.academicYear;
      }
      
      const marks = await Marks.find(query)
        .populate('student', 'enrollmentNumber fullName')
        .populate('subjectMarks.subject', 'subjectName subjectCode maxMarks')
        .sort({ overallPercentage: -1 }); // Sort by percentage for ranking
      
      if (marks.length === 0) {
        return res.status(404).json({ 
          message: 'No published marks found for the specified criteria' 
        });
      }
      
      // Calculate rankings
      marks.forEach((mark, index) => {
        mark.rank = index + 1;
      });
      
      // Calculate statistics
      const statistics = {
        totalStudents: marks.length,
        subjectStats: {}
      };
      
      classData.subjects.forEach(subject => {
        const subjectMarks = marks.map(mark => {
          const subjectMark = mark.subjectMarks.find(
            sm => sm.subject._id.toString() === subject._id.toString()
          );
          return subjectMark ? subjectMark.marksObtained : 0;
        }).filter(mark => mark > 0);
        
        if (subjectMarks.length > 0) {
          statistics.subjectStats[subject.subjectCode] = {
            subjectName: subject.subjectName,
            maxMarks: subject.maxMarks,
            highest: Math.max(...subjectMarks),
            lowest: Math.min(...subjectMarks),
            average: Math.round(subjectMarks.reduce((a, b) => a + b, 0) / subjectMarks.length),
            passCount: subjectMarks.filter(mark => (mark / subject.maxMarks) * 100 >= 35).length
          };
        }
      });
      
      if (format === 'excel') {
        // Generate Excel report
        const workbook = await ExcelReportGenerator.generateClassProgressExcel(
          classData, marks, statistics
        );
        
        res.setHeader(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="class_report_${classData.grade}${classData.section}_${term}.xlsx"`
        );
        
        await workbook.xlsx.write(res);
        res.end();
        
      } else {
        // Generate PDF report
        const pdfBuffer = await ReportGenerator.generateClassProgressReport(
          classData, marks, statistics
        );
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="class_report_${classData.grade}${classData.section}_${term}.pdf"`
        );
        
        res.send(pdfBuffer);
      }
      
    } catch (error) {
      console.error('Generate class report error:', error);
      res.status(500).json({ message: 'Failed to generate class report' });
    }
  }
);

// @route   GET /api/reports/template/marks/:classId
// @desc    Generate marks entry template
// @access  Private (Admin/Teacher)
router.get('/template/marks/:classId', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      // Check teacher access
      if (req.userRole === 'teacher') {
        const teacher = await Teacher.findOne({ user: req.userId });
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        const hasAccess = teacher.classesTaught.some(
          cls => cls.toString() === req.params.classId
        ) || (teacher.classInCharge && 
             teacher.classInCharge.toString() === req.params.classId);
        
        if (!hasAccess) {
          return res.status(403).json({ 
            message: 'Access denied. You do not have permission for this class.' 
          });
        }
      }
      
      // Get class data
      const classData = await Class.findById(req.params.classId)
        .populate('subjects', 'subjectName subjectCode maxMarks');
      
      if (!classData) {
        return res.status(404).json({ message: 'Class not found' });
      }
      
      // Get students
      const students = await Student.find({ 
        currentClass: req.params.classId
      })
        .select('enrollmentNumber fullName')
        .sort({ enrollmentNumber: 1 });
      
      if (students.length === 0) {
        return res.status(404).json({ message: 'No students found in this class' });
      }
      
      // Generate Excel template
      const workbook = await ExcelReportGenerator.generateMarksTemplate(
        classData, classData.subjects, students
      );
      
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="marks_template_${classData.grade}${classData.section}.xlsx"`
      );
      
      await workbook.xlsx.write(res);
      res.end();
      
    } catch (error) {
      console.error('Generate marks template error:', error);
      res.status(500).json({ message: 'Failed to generate marks template' });
    }
  }
);

// @route   GET /api/reports/analytics/class/:classId
// @desc    Get class analytics data
// @access  Private (Admin/Teacher)
router.get('/analytics/class/:classId', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      const { academicYear } = req.query;
      
      // Check teacher access
      if (req.userRole === 'teacher') {
        const teacher = await Teacher.findOne({ user: req.userId });
        if (!teacher) {
          return res.status(404).json({ message: 'Teacher profile not found' });
        }
        
        const hasAccess = teacher.classesTaught.some(
          cls => cls.toString() === req.params.classId
        ) || (teacher.classInCharge && 
             teacher.classInCharge.toString() === req.params.classId);
        
        if (!hasAccess) {
          return res.status(403).json({ 
            message: 'Access denied. You do not have permission for this class.' 
          });
        }
      }
      
      // Get class data
      const classData = await Class.findById(req.params.classId);
      if (!classData) {
        return res.status(404).json({ message: 'Class not found' });
      }
      
      // Build base query
      let baseQuery = {
        class: req.params.classId,
        isPublished: true
      };
      
      if (academicYear) {
        baseQuery.academicYear = parseInt(academicYear);
      } else {
        baseQuery.academicYear = classData.academicYear;
      }
      
      // Term-wise performance
      const termPerformance = await Marks.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: '$term',
            averagePercentage: { $avg: '$overallPercentage' },
            studentCount: { $sum: 1 },
            passCount: {
              $sum: { $cond: [{ $gte: ['$overallPercentage', 35] }, 1, 0] }
            },
            excellentCount: {
              $sum: { $cond: [{ $gte: ['$overallPercentage', 85] }, 1, 0] }
            }
          }
        },
        { $sort: { _id: 1 } }
      ]);
      
      // Subject-wise performance across all terms
      const subjectPerformance = await Marks.aggregate([
        { $match: baseQuery },
        { $unwind: '$subjectMarks' },
        {
          $lookup: {
            from: 'subjects',
            localField: 'subjectMarks.subject',
            foreignField: '_id',
            as: 'subject'
          }
        },
        { $unwind: '$subject' },
        {
          $group: {
            _id: {
              subjectId: '$subject._id',
              subjectName: '$subject.subjectName',
              subjectCode: '$subject.subjectCode',
              term: '$term'
            },
            averageMarks: { $avg: '$subjectMarks.marksObtained' },
            averagePercentage: { $avg: '$subjectMarks.percentage' },
            maxMarks: { $first: '$subject.maxMarks' },
            passCount: {
              $sum: { $cond: [{ $gte: ['$subjectMarks.percentage', 35] }, 1, 0] }
            },
            studentCount: { $sum: 1 }
          }
        },
        {
          $group: {
            _id: {
              subjectId: '$_id.subjectId',
              subjectName: '$_id.subjectName',
              subjectCode: '$_id.subjectCode'
            },
            termData: {
              $push: {
                term: '$_id.term',
                averageMarks: '$averageMarks',
                averagePercentage: '$averagePercentage',
                maxMarks: '$maxMarks',
                passCount: '$passCount',
                studentCount: '$studentCount'
              }
            },
            overallAverage: { $avg: '$averagePercentage' }
          }
        },
        { $sort: { '_id.subjectName': 1 } }
      ]);
      
      // Grade distribution
      const gradeDistribution = await Marks.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: {
              term: '$term',
              grade: '$overallGrade'
            },
            count: { $sum: 1 }
          }
        },
        {
          $group: {
            _id: '$_id.term',
            grades: {
              $push: {
                grade: '$_id.grade',
                count: '$count'
              }
            }
          }
        },
        { $sort: { _id: 1 } }
      ]);
      
      // Top performers
      const topPerformers = await Marks.find(baseQuery)
        .populate('student', 'enrollmentNumber fullName')
        .sort({ overallPercentage: -1 })
        .limit(10)
        .select('student overallPercentage overallGrade term');
      
      // Improvement tracking
      const improvementData = await Marks.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: '$student',
            terms: {
              $push: {
                term: '$term',
                percentage: '$overallPercentage'
              }
            }
          }
        },
        {
          $lookup: {
            from: 'students',
            localField: '_id',
            foreignField: '_id',
            as: 'student'
          }
        },
        { $unwind: '$student' },
        {
          $project: {
            studentName: '$student.fullName',
            enrollmentNumber: '$student.enrollmentNumber',
            terms: 1,
            improvement: {
              $cond: {
                if: { $gt: [{ $size: '$terms' }, 1] },
                then: {
                  $subtract: [
                    { $arrayElemAt: ['$terms.percentage', -1] },
                    { $arrayElemAt: ['$terms.percentage', 0] }
                  ]
                },
                else: 0
              }
            }
          }
        },
        { $sort: { improvement: -1 } },
        { $limit: 10 }
      ]);
      
      res.json({
        classInfo: {
          id: classData._id,
          grade: classData.grade,
          section: classData.section,
          academicYear: classData.academicYear
        },
        termPerformance,
        subjectPerformance,
        gradeDistribution,
        topPerformers,
        improvementData
      });
      
    } catch (error) {
      console.error('Get class analytics error:', error);
      res.status(500).json({ message: 'Failed to fetch class analytics' });
    }
  }
);

// @route   GET /api/reports/analytics/student/:studentId
// @desc    Get student analytics data
// @access  Private (Admin/Teacher)
router.get('/analytics/student/:studentId', 
  verifyToken, 
  requireRole(['admin', 'teacher']),
  async (req, res) => {
    try {
      const { academicYear } = req.query;
      
      // Get student data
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
      
      // Build base query
      let baseQuery = {
        student: req.params.studentId,
        isPublished: true
      };
      
      if (academicYear) {
        baseQuery.academicYear = parseInt(academicYear);
      }
      
      // Get all marks
      const marks = await Marks.find(baseQuery)
        .populate('subjectMarks.subject', 'subjectName subjectCode maxMarks')
        .sort({ academicYear: 1, term: 1 });
      
      // Term-wise progress
      const termProgress = marks.map(mark => ({
        term: mark.term,
        academicYear: mark.academicYear,
        overallPercentage: mark.overallPercentage,
        overallGrade: mark.overallGrade,
        rank: mark.rank,
        totalMarks: mark.totalMarks,
        maxTotalMarks: mark.maxTotalMarks
      }));
      
      // Subject-wise performance
      const subjectPerformance = {};
      marks.forEach(mark => {
        mark.subjectMarks.forEach(subjectMark => {
          const subjectCode = subjectMark.subject.subjectCode;
          if (!subjectPerformance[subjectCode]) {
            subjectPerformance[subjectCode] = {
              subjectName: subjectMark.subject.subjectName,
              maxMarks: subjectMark.subject.maxMarks,
              termData: []
            };
          }
          
          subjectPerformance[subjectCode].termData.push({
            term: mark.term,
            academicYear: mark.academicYear,
            marksObtained: subjectMark.marksObtained,
            percentage: subjectMark.percentage,
            grade: subjectMark.grade
          });
        });
      });
      
      // Calculate trends
      const trends = {
        improving: 0,
        declining: 0,
        stable: 0
      };
      
      Object.values(subjectPerformance).forEach(subject => {
        if (subject.termData.length > 1) {
          const first = subject.termData[0].percentage;
          const last = subject.termData[subject.termData.length - 1].percentage;
          const difference = last - first;
          
          if (difference > 5) trends.improving++;
          else if (difference < -5) trends.declining++;
          else trends.stable++;
        }
      });
      
      res.json({
        studentInfo: {
          id: student._id,
          enrollmentNumber: student.enrollmentNumber,
          fullName: student.fullName,
          currentClass: student.currentClass
        },
        termProgress,
        subjectPerformance,
        trends,
        summary: {
          totalTerms: marks.length,
          averagePercentage: marks.length > 0 
            ? Math.round(marks.reduce((sum, mark) => sum + mark.overallPercentage, 0) / marks.length)
            : 0,
          bestPerformance: marks.length > 0 
            ? Math.max(...marks.map(mark => mark.overallPercentage))
            : 0,
          totalSubjects: Object.keys(subjectPerformance).length
        }
      });
      
    } catch (error) {
      console.error('Get student analytics error:', error);
      res.status(500).json({ message: 'Failed to fetch student analytics' });
    }
  }
);

// @route   GET /api/reports/analytics/overview
// @desc    Get overall system analytics
// @access  Private (Admin)
router.get('/analytics/overview', 
  verifyToken, 
  requireRole(['admin']),
  async (req, res) => {
    try {
      const { academicYear } = req.query;
      const currentYear = academicYear ? parseInt(academicYear) : new Date().getFullYear();
      
      // Get overall statistics
      const [
        totalStudents,
        totalTeachers,
        totalClasses,
        totalSubjects,
        recentMarks
      ] = await Promise.all([
        Student.countDocuments({}),
        Teacher.countDocuments({}),
        Class.countDocuments({ academicYear: currentYear }),
        Subject.countDocuments({}),
        Marks.find({ 
          academicYear: currentYear, 
          isPublished: true 
        }).sort({ createdAt: -1 }).limit(100)
      ]);

      // Calculate overall performance metrics
      const averagePerformance = recentMarks.length > 0 
        ? recentMarks.reduce((sum, mark) => sum + mark.overallPercentage, 0) / recentMarks.length
        : 0;

      // Grade distribution
      const gradeDistribution = recentMarks.reduce((acc, mark) => {
        acc[mark.overallGrade] = (acc[mark.overallGrade] || 0) + 1;
        return acc;
      }, {});

      res.json({
        totals: {
          students: totalStudents,
          teachers: totalTeachers,
          classes: totalClasses,
          subjects: totalSubjects
        },
        performance: {
          averagePercentage: averagePerformance,
          gradeDistribution
        },
        academicYear: currentYear
      });
      
    } catch (error) {
      console.error('Get overview analytics error:', error);
      res.status(500).json({ message: 'Failed to fetch overview analytics' });
    }
  }
);

module.exports = router;
