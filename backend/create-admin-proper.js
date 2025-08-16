// Create Admin User with proper password hashing
const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_management';

// Import the User model to use its schema and methods
const User = require('./models/User');

async function createAdminUser() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    
    console.log('👤 Creating admin user...');
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@school.com' });
    if (existingAdmin) {
      console.log('✅ Admin user already exists!');
      console.log('📧 Email:', existingAdmin.email);
      console.log('🔑 Role:', existingAdmin.role);
      return;
    }
    
    // Create admin user using the model (this will properly hash the password)
    const adminUser = new User({
      name: 'System Administrator',
      email: 'admin@school.com',
      password: 'admin123', // This will be hashed by the pre-save hook
      role: 'admin',
      isActive: true
    });
    
    await adminUser.save();
    
    console.log('✅ Admin user created successfully!');
    console.log('📧 Email: admin@school.com');
    console.log('🔒 Password: admin123');
    console.log('🔑 Role: admin');
    console.log('👤 Name: System Administrator');
    
    // Test the password immediately
    const testUser = await User.findOne({ email: 'admin@school.com' }).select('+password');
    const isPasswordValid = await testUser.comparePassword('admin123');
    console.log('🔐 Password validation test:', isPasswordValid ? '✅ PASSED' : '❌ FAILED');
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    if (error.code === 11000) {
      console.log('Note: Admin user already exists in database');
    }
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

createAdminUser();
