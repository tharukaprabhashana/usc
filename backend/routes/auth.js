const express = require('express');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const Teacher = require('../models/Teacher');
const { userValidation, validate } = require('../middleware/validation');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// Rate limiting for authentication routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each IP to 20 requests per windowMs (increased from 5)
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Generate JWT tokens
const generateTokens = (userId, role) => {
  const accessToken = jwt.sign(
    { userId, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
  );
  
  const refreshToken = jwt.sign(
    { userId, role, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
  
  return { accessToken, refreshToken };
};

// @route   POST /api/auth/register
// @desc    Register a new user (admin only in production)
// @access  Public (should be protected in production)
router.post('/register', 
  authLimiter,
  validate(userValidation.register),
  async (req, res) => {
    try {
      const { email, password, role } = req.body;
      
      // Check if user already exists
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists with this email' });
      }
      
      // Create new user
      const user = new User({
        email: email.toLowerCase(),
        password,
        role
      });
      
      await user.save();
      
      // Generate tokens
      const { accessToken, refreshToken } = generateTokens(user._id, user.role);
      
      // Store refresh token
      user.refreshTokens.push({
        token: refreshToken,
        createdAt: new Date()
      });
      await user.save();
      
      // Update last login
      user.lastLogin = new Date();
      await user.save();
      
      res.status(201).json({
        message: 'User registered successfully',
        user: {
          id: user._id,
          email: user.email,
          role: user.role
        },
        accessToken,
        refreshToken
      });
      
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ 
        message: 'Registration failed',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }
);

// @route   POST /api/auth/register-admin
// @desc    Create the first admin account (only if none exists)
// @access  Public (guarded by single-admin check)
router.post('/register-admin', authLimiter, async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    // Allow creating admin only if there is no existing admin
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount > 0) {
      return res.status(403).json({
        message: 'An admin already exists. Please contact the existing admin to create users.'
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ message: 'User already exists with this email' });
    }

    // Create new admin user (password hashing handled by User model pre-save hook)
    const user = new User({
      name: name.trim(),
      email: email.toLowerCase(),
      password,
      role: 'admin'
    });

    await user.save();

    // Issue tokens and store refresh token (same pattern as login)
    const { accessToken, refreshToken } = generateTokens(user._id, user.role);
    user.refreshTokens.push({ token: refreshToken, createdAt: new Date() });
    user.lastLogin = new Date();
    await user.save();

    return res.status(201).json({
      message: 'Admin account created successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        lastLogin: user.lastLogin
      },
      accessToken,
      refreshToken
    });
  } catch (error) {
    console.error('Register admin error:', error);
    return res.status(500).json({ message: 'Registration failed' });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login',
  authLimiter,
  validate(userValidation.login),
  async (req, res) => {
    try {
      const { email, password } = req.body;
      
      // Find user and include password for comparison
      const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
      
      if (!user || !user.isActive) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
      
      // Check password
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
      
      // Generate tokens
      const { accessToken, refreshToken } = generateTokens(user._id, user.role);
      
      // Store refresh token
      user.refreshTokens.push({
        token: refreshToken,
        createdAt: new Date()
      });
      
      // Update last login
      user.lastLogin = new Date();
      await user.save();
      
      // Get additional user info based on role
      let userProfile = {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        lastLogin: user.lastLogin
      };
      
      if (user.role === 'teacher') {
        const teacher = await Teacher.findOne({ user: user._id })
          .populate('subjectsTaught', 'subjectName subjectCode')
          .populate('classesTaught', 'grade section academicYear')
          .populate('classInCharge', 'grade section academicYear');
        
        if (teacher) {
          userProfile.teacherInfo = {
            id: teacher._id,
            fullName: teacher.fullName,
            employeeId: teacher.employeeId,
            subjectsTaught: teacher.subjectsTaught,
            classesTaught: teacher.classesTaught,
            classInCharge: teacher.classInCharge
          };
        }
      }
      
      res.json({
        message: 'Login successful',
        user: userProfile,
        accessToken,
        refreshToken
      });
      
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ 
        message: 'Login failed',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }
);

// @route   POST /api/auth/refresh
// @desc    Refresh access token
// @access  Public (requires refresh token)
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(401).json({ message: 'Refresh token is required' });
    }
    
    // Verify refresh token
    const decoded = jwt.verify(
      refreshToken, 
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
    );
    
    if (decoded.type !== 'refresh') {
      return res.status(401).json({ message: 'Invalid token type' });
    }
    
    // Find user and check if refresh token exists
    const user = await User.findById(decoded.userId);
    
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }
    
    const tokenExists = user.refreshTokens.some(t => t.token === refreshToken);
    if (!tokenExists) {
      return res.status(401).json({ message: 'Refresh token not found' });
    }
    
    // Generate new tokens
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user._id, user.role);
    
    // Remove old refresh token and add new one
    user.refreshTokens = user.refreshTokens.filter(t => t.token !== refreshToken);
    user.refreshTokens.push({
      token: newRefreshToken,
      createdAt: new Date()
    });
    await user.save();
    
    res.json({
      message: 'Token refreshed successfully',
      accessToken,
      refreshToken: newRefreshToken
    });
    
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({ message: 'Invalid refresh token' });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user (invalidate refresh token)
// @access  Private
router.post('/logout', verifyToken, async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (refreshToken) {
      // Remove refresh token from database
      await User.findByIdAndUpdate(req.userId, {
        $pull: { refreshTokens: { token: refreshToken } }
      });
    }
    
    res.json({ message: 'Logged out successfully' });
    
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Logout failed' });
  }
});

// @route   POST /api/auth/logout-all
// @desc    Logout from all devices (invalidate all refresh tokens)
// @access  Private
router.post('/logout-all', verifyToken, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.userId, {
      refreshTokens: []
    });
    
    res.json({ message: 'Logged out from all devices successfully' });
    
  } catch (error) {
    console.error('Logout all error:', error);
    res.status(500).json({ message: 'Logout failed' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
// @access  Private
router.get('/me', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    let userProfile = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt
    };
    
    if (user.role === 'teacher') {
      const teacher = await Teacher.findOne({ user: user._id })
        .populate('subjectsTaught', 'subjectName subjectCode')
        .populate('classesTaught', 'grade section academicYear')
        .populate('classInCharge', 'grade section academicYear');
      
      if (teacher) {
        userProfile.teacherInfo = teacher;
      }
    }
    
    res.json({ user: userProfile });
    
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Failed to get user profile' });
  }
});

// @route   GET /api/auth/profile
// @desc    Get current user profile (alias for /me)
// @access  Private
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    let userProfile = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt
    };
    
    if (user.role === 'teacher') {
      const teacher = await Teacher.findOne({ user: user._id })
        .populate('subjectsTaught', 'subjectName subjectCode')
        .populate('classesTaught', 'grade section academicYear')
        .populate('classInCharge', 'grade section academicYear');
      
      if (teacher) {
        userProfile.teacherInfo = teacher;
      }
    }
    
    res.json({ user: userProfile });
    
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Failed to get user profile' });
  }
});

// @route   PUT /api/auth/change-password
// @desc    Change user password
// @access  Private
router.put('/change-password', 
  verifyToken,
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: 'Current password and new password are required' });
      }
      
      if (newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters long' });
      }
      
      // Get user with password
      const user = await User.findById(req.userId).select('+password');
      
      // Verify current password
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }
      
      // Update password
      user.password = newPassword;
      await user.save();
      
      // Invalidate all refresh tokens to force re-login on all devices
      user.refreshTokens = [];
      await user.save();
      
      res.json({ message: 'Password changed successfully. Please login again.' });
      
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ message: 'Failed to change password' });
    }
  }
);

module.exports = router;
