const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Teacher = require('./models/Teacher');
const Class = require('./models/Class');
const Subject = require('./models/Subject');
const Student = require('./models/Student');
const Marks = require('./models/Marks');

const seedData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Teacher.deleteMany({});
    await Class.deleteMany({});
    await Subject.deleteMany({});
    await Student.deleteMany({});
    await Marks.deleteMany({});
    console.log('Cleared existing data');

    // Create admin user
    const adminUser = await User.create({
      name: 'System Administrator',
      email: 'admin@school.com',
      password: 'admin123',
      role: 'admin',
    });
    console.log('Created admin user');

    // Create teacher user
    const teacherUser = await User.create({
      name: 'John Smith',
      email: 'teacher@school.com',
      password: 'teacher123',
      role: 'teacher',
    });
    console.log('Created teacher user');

    // Create teacher profile
    const teacher = await Teacher.create({
      user: teacherUser._id,
      fullName: 'John Smith',
      employeeId: 'T001',
      department: 'Mathematics',
      qualification: 'M.Sc Mathematics',
      experience: 5,
      dateOfJoining: new Date('2020-01-15'),
      phone: '+1234567890',
      address: {
        street: '123 Teacher Street',
        city: 'Education City',
        state: 'Knowledge State',
        zipCode: '12345',
        country: 'Academia'
      },
      status: 'active',
    });
    console.log('Created teacher profile');

    // Create subjects
    const subjects = await Subject.create([
      {
        subjectName: 'Mathematics',
        subjectCode: 'MATH101',
        grade: '10',
        description: 'Basic Mathematics for Grade 10',
        credits: 4,
        teachers: [teacher._id],
      },
      {
        subjectName: 'English',
        subjectCode: 'ENG101',
        grade: '10',
        description: 'English Language and Literature',
        credits: 3,
        teachers: [],
      },
      {
        subjectName: 'Science',
        subjectCode: 'SCI101',
        grade: '10',
        description: 'General Science',
        credits: 4,
        teachers: [],
      },
      {
        subjectName: 'History',
        subjectCode: 'HIST101',
        grade: '10',
        description: 'World History',
        credits: 3,
        teachers: [],
      },
    ]);
    console.log('Created subjects');

    // Create classes
    const classes = await Class.create([
      {
        academicYear: 2024,
        grade: '10',
        section: 'A',
        className: 'Grade 10A',
        maxStudents: 30,
        classTeacher: teacher._id,
        subjects: subjects.map(s => s._id),
        teachers: [teacher._id],
      },
      {
        academicYear: 2024,
        grade: '10',
        section: 'B',
        className: 'Grade 10B',
        maxStudents: 30,
        subjects: subjects.map(s => s._id),
        teachers: [],
      },
      {
        academicYear: 2024,
        grade: '9',
        section: 'A',
        className: 'Grade 9A',
        maxStudents: 25,
        subjects: subjects.slice(0, 3).map(s => s._id),
        teachers: [],
      },
    ]);
    console.log('Created classes');

    // Create students
    const students = await Student.create([
      {
        fullName: 'Alice Johnson',
        email: 'alice.johnson@student.school.com',
        enrollmentNumber: 'S2024001',
        dateOfBirth: new Date('2008-03-15'),
        gender: 'female',
        currentClass: classes[0]._id,
        yearOfEnrollment: 2024,
        guardian: {
          name: 'Robert Johnson',
          relationship: 'father',
          phone: '+1234567891',
          email: 'robert.johnson@parent.com'
        },
        address: {
          street: '456 Student Lane',
          city: 'Education City',
          state: 'Knowledge State',
          zipCode: '12345',
          country: 'Academia'
        },
        status: 'active',
      },
      {
        fullName: 'Bob Smith',
        email: 'bob.smith@student.school.com',
        enrollmentNumber: 'S2024002',
        dateOfBirth: new Date('2008-07-22'),
        gender: 'male',
        currentClass: classes[0]._id,
        yearOfEnrollment: 2024,
        guardian: {
          name: 'William Smith',
          relationship: 'father',
          phone: '+1234567892',
          email: 'william.smith@parent.com'
        },
        address: {
          street: '789 Learning Ave',
          city: 'Education City',
          state: 'Knowledge State',
          zipCode: '12345',
          country: 'Academia'
        },
        status: 'active',
      },
      {
        fullName: 'Carol Davis',
        email: 'carol.davis@student.school.com',
        enrollmentNumber: 'S2024003',
        dateOfBirth: new Date('2008-11-08'),
        gender: 'female',
        currentClass: classes[1]._id,
        yearOfEnrollment: 2024,
        guardian: {
          name: 'Susan Davis',
          relationship: 'mother',
          phone: '+1234567893',
          email: 'susan.davis@parent.com'
        },
        address: {
          street: '321 Education Blvd',
          city: 'Education City',
          state: 'Knowledge State',
          zipCode: '12345',
          country: 'Academia'
        },
        status: 'active',
      },
    ]);
    console.log('Created students');

    // Create sample marks
    const marks = [];
    for (const student of students) {
      // Create subject marks for each student
      const subjectMarks = [];
      const studentClass = classes.find(c => c._id.equals(student.currentClass));
      
      if (studentClass) {
        for (const subjectId of studentClass.subjects) {
          const marksObtained = Math.floor(Math.random() * 40) + 60; // Random marks between 60-100
          const maxMarks = 100;
          const percentage = (marksObtained / maxMarks) * 100;
          
          let grade = 'F';
          if (percentage >= 95) grade = 'A+';
          else if (percentage >= 90) grade = 'A';
          else if (percentage >= 85) grade = 'A-';
          else if (percentage >= 80) grade = 'B+';
          else if (percentage >= 75) grade = 'B';
          else if (percentage >= 70) grade = 'B-';
          else if (percentage >= 65) grade = 'C+';
          else if (percentage >= 60) grade = 'C';
          else if (percentage >= 55) grade = 'C-';
          else if (percentage >= 50) grade = 'D+';
          else if (percentage >= 45) grade = 'D';
          
          subjectMarks.push({
            subject: subjectId,
            marksObtained: marksObtained,
            maxMarks: maxMarks,
            grade: grade,
            percentage: percentage,
            isPassed: percentage >= 40,
            remarks: 'Good performance'
          });
        }
        
        const totalMarks = subjectMarks.reduce((sum, mark) => sum + mark.marksObtained, 0);
        const maxTotalMarks = subjectMarks.reduce((sum, mark) => sum + mark.maxMarks, 0);
        const overallPercentage = (totalMarks / maxTotalMarks) * 100;
        
        let overallGrade = 'F';
        if (overallPercentage >= 95) overallGrade = 'A+';
        else if (overallPercentage >= 90) overallGrade = 'A';
        else if (overallPercentage >= 85) overallGrade = 'A-';
        else if (overallPercentage >= 80) overallGrade = 'B+';
        else if (overallPercentage >= 75) overallGrade = 'B';
        else if (overallPercentage >= 70) overallGrade = 'B-';
        else if (overallPercentage >= 65) overallGrade = 'C+';
        else if (overallPercentage >= 60) overallGrade = 'C';
        else if (overallPercentage >= 55) overallGrade = 'C-';
        else if (overallPercentage >= 50) overallGrade = 'D+';
        else if (overallPercentage >= 45) overallGrade = 'D';
        
        marks.push({
          student: student._id,
          class: student.currentClass,
          academicYear: 2024,
          term: '1st Term',
          examType: 'midterm',
          subjectMarks: subjectMarks,
          totalMarks: totalMarks,
          maxTotalMarks: maxTotalMarks,
          overallPercentage: overallPercentage,
          overallGrade: overallGrade,
          lastUpdatedBy: teacher._id,
          isPublished: true,
          publishedAt: new Date()
        });
      }
    }
    
    await Marks.create(marks);
    console.log('Created sample marks');

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('Admin: admin@school.com / admin123');
    console.log('Teacher: teacher@school.com / teacher123');
    console.log('\n📊 Sample Data Created:');
    console.log(`- ${await User.countDocuments()} users`);
    console.log(`- ${await Teacher.countDocuments()} teachers`);
    console.log(`- ${await Class.countDocuments()} classes`);
    console.log(`- ${await Subject.countDocuments()} subjects`);
    console.log(`- ${await Student.countDocuments()} students`);
    console.log(`- ${await Marks.countDocuments()} marks records`);

  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
    process.exit(0);
  }
};

// Run seeder
seedData();
