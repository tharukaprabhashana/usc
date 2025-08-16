const Joi = require('joi');

// User validation schemas
const userValidation = {
  register: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Password must be at least 6 characters long',
      'any.required': 'Password is required'
    }),
    role: Joi.string().valid('teacher', 'admin').required().messages({
      'any.only': 'Role must be either teacher or admin',
      'any.required': 'Role is required'
    })
  }),
  
  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  })
};

// Teacher validation schema
const teacherValidation = {
  create: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    fullName: Joi.string().max(100).required(),
    employeeId: Joi.string().required(),
    phone: Joi.string().pattern(/^\+?[\d\s-()]+$/).optional(),
    address: Joi.object({
      street: Joi.string().optional(),
      city: Joi.string().optional(),
      state: Joi.string().optional(),
      zipCode: Joi.string().optional(),
      country: Joi.string().default('Sri Lanka')
    }).optional(),
    dateOfBirth: Joi.date().optional(),
    gender: Joi.string().valid('male', 'female', 'other').optional(),
    qualification: Joi.string().optional(),
    experience: Joi.number().min(0).optional(),
    subjectsTaught: Joi.array().items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/)).optional(),
    classesTaught: Joi.array().items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/)).optional(),
    classInCharge: Joi.alternatives().try(
      Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
      Joi.string().allow('')
    ).optional()
  }),
  
  update: Joi.object({
    fullName: Joi.string().max(100).optional(),
    phone: Joi.string().pattern(/^\+?[\d\s-()]+$/).optional(),
    address: Joi.object({
      street: Joi.string().optional(),
      city: Joi.string().optional(),
      state: Joi.string().optional(),
      zipCode: Joi.string().optional(),
      country: Joi.string().optional()
    }).optional(),
    dateOfBirth: Joi.date().optional(),
    gender: Joi.string().valid('male', 'female', 'other').optional(),
    qualification: Joi.string().optional(),
    experience: Joi.number().min(0).optional(),
    subjectsTaught: Joi.array().items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/)).optional(),
    classesTaught: Joi.array().items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/)).optional(),
    classInCharge: Joi.alternatives().try(
      Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
      Joi.string().allow('')
    ).optional(),
    status: Joi.string().valid('active', 'inactive', 'on-leave').optional()
  })
};

// Student validation schema
const studentValidation = {
  create: Joi.object({
    enrollmentNumber: Joi.string().required(),
    fullName: Joi.string().max(100).required(),
    email: Joi.string().email().optional(),
    phone: Joi.string().pattern(/^\+?[\d\s-()]+$/).optional(),
    dateOfBirth: Joi.date().required(),
    gender: Joi.string().valid('male', 'female', 'other').required(),
    address: Joi.object({
      street: Joi.string().optional(),
      city: Joi.string().optional(),
      state: Joi.string().optional(),
      zipCode: Joi.string().optional(),
      country: Joi.string().default('Sri Lanka')
    }).optional(),
    guardian: Joi.object({
      name: Joi.string().required(),
      relationship: Joi.string().valid('father', 'mother', 'guardian').required(),
      phone: Joi.string().required(),
      email: Joi.string().email().optional()
    }).required(),
    yearOfEnrollment: Joi.number().min(2000).required(),
    currentClass: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
    medicalInfo: Joi.object({
      bloodGroup: Joi.string().valid('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-').optional(),
      allergies: Joi.array().items(Joi.string()).optional(),
      medications: Joi.array().items(Joi.string()).optional(),
      emergencyContact: Joi.object({
        name: Joi.string().optional(),
        phone: Joi.string().optional(),
        relationship: Joi.string().optional()
      }).optional()
    }).optional()
  }),
  
  update: Joi.object({
    fullName: Joi.string().max(100).optional(),
    email: Joi.string().email().optional(),
    phone: Joi.string().pattern(/^\+?[\d\s-()]+$/).optional(),
    dateOfBirth: Joi.date().optional(),
    gender: Joi.string().valid('male', 'female', 'other').optional(),
    address: Joi.object({
      street: Joi.string().optional(),
      city: Joi.string().optional(),
      state: Joi.string().optional(),
      zipCode: Joi.string().optional(),
      country: Joi.string().optional()
    }).optional(),
    guardian: Joi.object({
      name: Joi.string().optional(),
      relationship: Joi.string().valid('father', 'mother', 'guardian').optional(),
      phone: Joi.string().optional(),
      email: Joi.string().email().optional()
    }).optional(),
    currentClass: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).optional(),
    medicalInfo: Joi.object({
      bloodGroup: Joi.string().valid('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-').optional(),
      allergies: Joi.array().items(Joi.string()).optional(),
      medications: Joi.array().items(Joi.string()).optional(),
      emergencyContact: Joi.object({
        name: Joi.string().optional(),
        phone: Joi.string().optional(),
        relationship: Joi.string().optional()
      }).optional()
    }).optional(),
    status: Joi.string().valid('active', 'inactive', 'transferred', 'graduated').optional()
  })
};

// Class validation schema
const classValidation = {
  create: Joi.object({
    academicYear: Joi.number().min(2000).max(new Date().getFullYear() + 5).required(),
    grade: Joi.string().valid('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13').required(),
    section: Joi.string().max(5).required(),
    classTeacher: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).optional(),
    maxStudents: Joi.number().min(1).optional(),
    subjects: Joi.array().items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/)).optional()
  }),
  
  update: Joi.object({
    classTeacher: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).optional(),
    maxStudents: Joi.number().min(1).optional(),
    subjects: Joi.array().items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/)).optional(),
    status: Joi.string().valid('active', 'inactive', 'completed').optional()
  })
};

// Subject validation schema
const subjectValidation = {
  create: Joi.object({
    subjectName: Joi.string().max(100).required(),
    subjectCode: Joi.string().max(10).required(),
    grade: Joi.string().valid('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13').required(),
    maxMarks: Joi.number().min(1).max(1000).optional(),
    passMarks: Joi.number().min(0).optional(),
    category: Joi.string().valid('core', 'elective', 'optional').optional(),
    description: Joi.string().max(500).optional()
  }),
  
  update: Joi.object({
    subjectName: Joi.string().max(100).optional(),
    maxMarks: Joi.number().min(1).max(1000).optional(),
    passMarks: Joi.number().min(0).optional(),
    category: Joi.string().valid('core', 'elective', 'optional').optional(),
    description: Joi.string().max(500).optional(),
    isActive: Joi.boolean().optional()
  })
};

// Marks validation schema
const marksValidation = {
  create: Joi.object({
    student: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
    class: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
    academicYear: Joi.number().min(2000).required(),
    term: Joi.string().valid('1st Term', '2nd Term', '3rd Term').required(),
    examType: Joi.string().valid('midterm', 'final', 'quiz', 'assignment', 'project').optional(),
    subjectMarks: Joi.array().items(
      Joi.object({
        subject: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
        marksObtained: Joi.number().min(0).required(),
        maxMarks: Joi.number().min(1).required(),
        remarks: Joi.string().max(200).optional()
      })
    ).min(1).required()
  }),
  
  update: Joi.object({
    subjectMarks: Joi.array().items(
      Joi.object({
        subject: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
        marksObtained: Joi.number().min(0).required(),
        maxMarks: Joi.number().min(1).required(),
        remarks: Joi.string().max(200).optional()
      })
    ).optional(),
    isPublished: Joi.boolean().optional()
  })
};

// Validation middleware
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { 
      abortEarly: false,
      stripUnknown: true 
    });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      return res.status(400).json({
        message: 'Validation error',
        errors
      });
    }
    
    next();
  };
};

module.exports = {
  userValidation,
  teacherValidation,
  studentValidation,
  classValidation,
  subjectValidation,
  marksValidation,
  validate
};
