// Clear Database Data - Keep Admin Only
const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_management';

async function clearData() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    
    const db = mongoose.connection.db;
    
    console.log('📊 Current data counts:');
    const collections = ['users', 'students', 'teachers', 'classes', 'subjects', 'marks'];
    
    for (const collection of collections) {
      const count = await db.collection(collection).countDocuments();
      console.log(`${collection}:`, count);
    }
    
    console.log('\n🗑️ Clearing data...');
    
    // Clear all collections except keep admin users
    await db.collection('marks').deleteMany({});
    console.log('✅ Cleared marks');
    
    await db.collection('students').deleteMany({});
    console.log('✅ Cleared students');
    
    await db.collection('teachers').deleteMany({});
    console.log('✅ Cleared teachers');
    
    await db.collection('classes').deleteMany({});
    console.log('✅ Cleared classes');
    
    await db.collection('subjects').deleteMany({});
    console.log('✅ Cleared subjects');
    
    // Keep only admin users
    const result = await db.collection('users').deleteMany({ role: { $ne: 'admin' } });
    console.log('✅ Cleared non-admin users:', result.deletedCount);
    
    console.log('\n📊 Remaining data counts:');
    for (const collection of collections) {
      const count = await db.collection(collection).countDocuments();
      console.log(`${collection}:`, count);
    }
    
    console.log('\n👤 Remaining admin users:');
    const adminUsers = await db.collection('users').find({ role: 'admin' }, { email: 1, role: 1 }).toArray();
    console.log(adminUsers);
    
    console.log('\n✅ Database cleared successfully!');
    console.log('📧 Admin login preserved: admin@school.com / admin123');
    
  } catch (error) {
    console.error('❌ Error clearing data:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

clearData();
