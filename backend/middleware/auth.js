const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Teacher = require('../models/Teacher');

// Verify JWT token
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Access token is required' });
    }
    
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Find user and check if still active
    const user = await User.findById(decoded.userId).select('-password -refreshTokens');
    
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid token or user not found' });
    }
    
    req.user = user;
    req.userId = user._id;
    req.userRole = user.role;
    
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid token' });
    }
    
    console.error('Token verification error:', error);
    res.status(500).json({ message: 'Token verification failed' });
  }
};

// Require specific role
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    
    const userRoles = Array.isArray(roles) ? roles : [roles];
    
    if (!userRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `Access denied. Required role: ${userRoles.join(' or ')}` 
      });
    }
    
    next();
  };
};

// Check if teacher has access to specific class or student
const requireTeacherAccess = async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return next(); // Admins have access to everything
    }
    
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    // Find teacher profile
    const teacher = await Teacher.findOne({ user: req.user._id })
      .populate('classesTaught classInCharge');
    
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher profile not found' });
    }
    
    req.teacher = teacher;
    
    // Extract classId from params or body
    const classId = req.params.classId || req.body.classId || req.query.classId;
    
    if (classId) {
      // Check if teacher teaches this class or is class teacher
      const hasAccess = teacher.classesTaught.some(cls => cls._id.toString() === classId) ||
                       (teacher.classInCharge && teacher.classInCharge._id.toString() === classId);
      
      if (!hasAccess) {
        return res.status(403).json({ 
          message: 'Access denied. You do not have permission for this class.' 
        });
      }
    }
    
    next();
  } catch (error) {
    console.error('Teacher access check error:', error);
    res.status(500).json({ message: 'Access verification failed' });
  }
};

// Check if teacher can access specific student
const requireStudentAccess = async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return next(); // Admins have access to everything
    }
    
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const Student = require('../models/Student');
    const studentId = req.params.studentId || req.params.id;
    
    if (studentId) {
      const student = await Student.findById(studentId).populate('currentClass');
      
      if (!student) {
        return res.status(404).json({ message: 'Student not found' });
      }
      
      // Get teacher's classes
      const teacher = await Teacher.findOne({ user: req.user._id });
      
      if (!teacher) {
        return res.status(404).json({ message: 'Teacher profile not found' });
      }
      
      // Check if teacher teaches student's current class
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
    
    next();
  } catch (error) {
    console.error('Student access check error:', error);
    res.status(500).json({ message: 'Access verification failed' });
  }
};

// Optional authentication (for public endpoints that can benefit from user context)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('-password -refreshTokens');
      
      if (user && user.isActive) {
        req.user = user;
        req.userId = user._id;
        req.userRole = user.role;
      }
    }
    
    next();
  } catch (error) {
    // Ignore token errors for optional auth
    next();
  }
};

module.exports = {
  verifyToken,
  requireRole,
  requireTeacherAccess,
  requireStudentAccess,
  optionalAuth
};
