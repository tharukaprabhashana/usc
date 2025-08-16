const express = require('express');
const User = require('../models/User');
const Teacher = require('../models/Teacher');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users
// @desc    Get all users (admin only)
// @access  Private (Admin)
router.get('/', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const { page = 1, limit = 10, role, isActive, search } = req.query;
      
      // Build query
      let query = {};
      
      if (role) {
        query.role = role;
      }
      
      if (isActive !== undefined) {
        query.isActive = isActive === 'true';
      }
      
      if (search) {
        query.email = { $regex: search, $options: 'i' };
      }
      
      // Execute query with pagination
      const users = await User.find(query)
        .select('-password -refreshTokens')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
      
      const total = await User.countDocuments(query);
      
      res.json({
        users,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
      });
      
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({ message: 'Failed to fetch users' });
    }
  }
);

// @route   GET /api/users/:id
// @desc    Get user by ID (admin only)
// @access  Private (Admin)
router.get('/:id', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const user = await User.findById(req.params.id)
        .select('-password -refreshTokens');
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      let userProfile = user.toObject();
      
      // Get additional info for teachers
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
      console.error('Get user error:', error);
      res.status(500).json({ message: 'Failed to fetch user' });
    }
  }
);

// @route   PUT /api/users/:id/status
// @desc    Update user status (activate/deactivate)
// @access  Private (Admin)
router.put('/:id/status', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const { isActive } = req.body;
      
      if (typeof isActive !== 'boolean') {
        return res.status(400).json({ message: 'isActive must be a boolean value' });
      }
      
      const user = await User.findById(req.params.id);
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      // Prevent admin from deactivating themselves
      if (req.userId.toString() === user._id.toString() && !isActive) {
        return res.status(400).json({ message: 'You cannot deactivate your own account' });
      }
      
      user.isActive = isActive;
      await user.save();
      
      // If deactivating, remove all refresh tokens
      if (!isActive) {
        user.refreshTokens = [];
        await user.save();
      }
      
      res.json({ 
        message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
        user: {
          id: user._id,
          email: user.email,
          role: user.role,
          isActive: user.isActive
        }
      });
      
    } catch (error) {
      console.error('Update user status error:', error);
      res.status(500).json({ message: 'Failed to update user status' });
    }
  }
);

// @route   DELETE /api/users/:id
// @desc    Delete user (admin only)
// @access  Private (Admin)
router.delete('/:id', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const user = await User.findById(req.params.id);
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      // Prevent admin from deleting themselves
      if (req.userId.toString() === user._id.toString()) {
        return res.status(400).json({ message: 'You cannot delete your own account' });
      }
      
      // If teacher, also delete teacher profile
      if (user.role === 'teacher') {
        await Teacher.findOneAndDelete({ user: user._id });
      }
      
      await User.findByIdAndDelete(req.params.id);
      
      res.json({ message: 'User deleted successfully' });
      
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ message: 'Failed to delete user' });
    }
  }
);

// @route   GET /api/users/stats/dashboard
// @desc    Get user statistics for dashboard
// @access  Private (Admin)
router.get('/stats/dashboard', 
  verifyToken, 
  requireRole('admin'), 
  async (req, res) => {
    try {
      const totalUsers = await User.countDocuments();
      const activeUsers = await User.countDocuments({ isActive: true });
      const totalTeachers = await User.countDocuments({ role: 'teacher' });
      const totalAdmins = await User.countDocuments({ role: 'admin' });
      
      // Recent registrations (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const recentRegistrations = await User.countDocuments({
        createdAt: { $gte: thirtyDaysAgo }
      });
      
      // Users by role
      const usersByRole = await User.aggregate([
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 }
          }
        }
      ]);
      
      res.json({
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        totalTeachers,
        totalAdmins,
        recentRegistrations,
        usersByRole
      });
      
    } catch (error) {
      console.error('Get user stats error:', error);
      res.status(500).json({ message: 'Failed to fetch user statistics' });
    }
  }
);

module.exports = router;
