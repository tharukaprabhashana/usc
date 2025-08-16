const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Teacher = require('./models/Teacher');
const Class = require('./models/Class');
const Subject = require('./models/Subject');
const Student = require('./models/Student');
const Marks = require('./models/Marks');

const seedEnhancedData = async () => {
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

    // Create users and teachers
    const users = await User.create([
      {
        name: 'System Administrator',
        email: 'admin@school.com',
        password: 'admin123',
        role: 'admin',
      },
      {
        name: 'Dr. Sarah Johnson',
        email: 'sarah.johnson@school.com',
        password: 'teacher123',
        role: 'teacher',
      },
      {
        name: 'Prof. Michael Brown',
        email: 'michael.brown@school.com',
        password: 'teacher123',
        role: 'teacher',
      },
      {
        name: 'Ms. Emily Davis',
        email: 'emily.davis@school.com',
        password: 'teacher123',
        role: 'teacher',
      },
      {
        name: 'Mr. David Wilson',
        email: 'david.wilson@school.com',
        password: 'teacher123',
        role: 'teacher',
      }
    ]);
    console.log('Created users');

    // Create teacher profiles
    const teachers = await Teacher.create([
      {
        user: users[1]._id,
        fullName: 'Dr. Sarah Johnson',
        employeeId: 'T001',
        phone: '+1234567890',
        dateOfBirth: new Date('1980-05-15'),
        gender: 'female',
        qualification: 'Ph.D. in Mathematics',
        experience: 12,
        address: {
          street: '123 Teacher Lane',
          city: 'Education City',
          state: 'Knowledge State',
          zipCode: '12345',
          country: 'Sri Lanka'
        },
        status: 'active',
      },
      {
        user: users[2]._id,
        fullName: 'Prof. Michael Brown',
        employeeId: 'T002',
        phone: '+1234567891',
        dateOfBirth: new Date('1975-08-22'),
        gender: 'male',
        qualification: 'M.Sc. in Physics',
        experience: 15,
        address: {
          street: '456 Science Ave',
          city: 'Education City',
          state: 'Knowledge State',
          zipCode: '12345',
          country: 'Sri Lanka'
        },
        status: 'active',
      },
      {
        user: users[3]._id,
        fullName: 'Ms. Emily Davis',
        employeeId: 'T003',
        phone: '+1234567892',
        dateOfBirth: new Date('1985-03-10'),
        gender: 'female',
        qualification: 'M.A. in English Literature',
        experience: 8,
        address: {
          street: '789 Literature St',
          city: 'Education City',
          state: 'Knowledge State',
          zipCode: '12345',
          country: 'Sri Lanka'
        },
        status: 'active',
      },
      {
        user: users[4]._id,
        fullName: 'Mr. David Wilson',
        employeeId: 'T004',
        phone: '+1234567893',
        dateOfBirth: new Date('1978-11-18'),
        gender: 'male',
        qualification: 'M.Sc. in History',
        experience: 10,
        address: {
          street: '321 History Blvd',
          city: 'Education City',
          state: 'Knowledge State',
          zipCode: '12345',
          country: 'Sri Lanka'
        },
        status: 'active',
      }
    ]);
    console.log('Created teacher profiles');

    // Create subjects
    const subjects = await Subject.create([
      {
        subjectName: 'Mathematics',
        subjectCode: 'MATH10',
        grade: '10',
        maxMarks: 100,
        passMarks: 35,
        category: 'core',
        description: 'Advanced Mathematics for Grade 10',
        isActive: true,
      },
      {
        subjectName: 'English',
        subjectCode: 'ENG10',
        grade: '10',
        maxMarks: 100,
        passMarks: 35,
        category: 'core',
        description: 'English Language and Literature',
        isActive: true,
      },
      {
        subjectName: 'Science',
        subjectCode: 'SCI10',
        grade: '10',
        maxMarks: 100,
        passMarks: 35,
        category: 'core',
        description: 'Physics, Chemistry, and Biology',
        isActive: true,
      },
      {
        subjectName: 'History',
        subjectCode: 'HIST10',
        grade: '10',
        maxMarks: 100,
        passMarks: 35,
        category: 'core',
        description: 'World and Sri Lankan History',
        isActive: true,
      },
      {
        subjectName: 'Geography',
        subjectCode: 'GEO10',
        grade: '10',
        maxMarks: 100,
        passMarks: 35,
        category: 'elective',
        description: 'Physical and Human Geography',
        isActive: true,
      },
      {
        subjectName: 'ICT',
        subjectCode: 'ICT10',
        grade: '10',
        maxMarks: 100,
        passMarks: 35,
        category: 'elective',
        description: 'Information and Communication Technology',
        isActive: true,
      }
    ]);
    console.log('Created subjects');

    // Create classes
    const classes = await Class.create([
      {
        academicYear: 2025,
        grade: '10',
        section: 'A',
        className: 'Grade 10A',
        classTeacher: teachers[0]._id,
        maxStudents: 35,
        subjects: subjects.slice(0, 4).map(s => s._id),
        status: 'active',
      },
      {
        academicYear: 2025,
        grade: '10',
        section: 'B',
        className: 'Grade 10B',
        classTeacher: teachers[1]._id,
        maxStudents: 35,
        subjects: subjects.slice(0, 4).map(s => s._id),
        status: 'active',
      },
      {
        academicYear: 2025,
        grade: '9',
        section: 'A',
        className: 'Grade 9A',
        classTeacher: teachers[2]._id,
        maxStudents: 30,
        subjects: subjects.slice(0, 3).map(s => s._id),
        status: 'active',
      },
      {
        academicYear: 2025,
        grade: '11',
        section: 'A',
        className: 'Grade 11A',
        classTeacher: teachers[3]._id,
        maxStudents: 25,
        subjects: subjects.map(s => s._id),
        status: 'active',
      }
    ]);
    console.log('Created classes');

    // Update teachers with subject assignments
    await Teacher.findByIdAndUpdate(teachers[0]._id, {
      subjectsTaught: [subjects[0]._id], // Mathematics
      classesTaught: [classes[0]._id, classes[1]._id],
      classInCharge: classes[0]._id
    });

    await Teacher.findByIdAndUpdate(teachers[1]._id, {
      subjectsTaught: [subjects[2]._id], // Science
      classesTaught: [classes[0]._id, classes[1]._id],
      classInCharge: classes[1]._id
    });

    await Teacher.findByIdAndUpdate(teachers[2]._id, {
      subjectsTaught: [subjects[1]._id], // English
      classesTaught: [classes[0]._id, classes[2]._id],
      classInCharge: classes[2]._id
    });

    await Teacher.findByIdAndUpdate(teachers[3]._id, {
      subjectsTaught: [subjects[3]._id, subjects[4]._id], // History, Geography
      classesTaught: [classes[3]._id],
      classInCharge: classes[3]._id
    });

    // Create more diverse students
    const studentNames = [
      'Amal Perera', 'Sunil Fernando', 'Kamala Silva', 'Nimal Jayawardena',
      'Priya Gunaratne', 'Rohan Mendis', 'Anjali Wickramasinghe', 'Kasun Rajapaksa',
      'Dilini Senaratne', 'Thilak Bandara', 'Malika Amarasinghe', 'Chathura Liyanage',
      'Sanduni Pathirana', 'Hasitha Premadasa', 'Kavindi Dissanayake', 'Nuwan Chandrasekara',
      'Sachini Wijesinghe', 'Buddhika Rathnayake', 'Ishara Gunasekara', 'Tharushi Rodrigo'
    ];

    const students = [];
    for (let i = 0; i < studentNames.length; i++) {
      const name = studentNames[i];
      const classIndex = i % classes.length;
      const enrollmentNumber = `S2025${String(i + 1).padStart(3, '0')}`;
      
      students.push({
        fullName: name,
        enrollmentNumber: enrollmentNumber,
        dateOfBirth: new Date(2008 + Math.floor(Math.random() * 3), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        gender: i % 2 === 0 ? 'male' : 'female',
        currentClass: classes[classIndex]._id,
        yearOfEnrollment: 2025,
        guardian: {
          name: `Parent of ${name}`,
          relationship: i % 3 === 0 ? 'father' : i % 3 === 1 ? 'mother' : 'guardian',
          phone: `+94${String(Math.floor(Math.random() * 900000000) + 100000000)}`,
          email: `parent${i + 1}@email.com`
        },
        address: {
          street: `${i + 1} Student Street`,
          city: 'Colombo',
          state: 'Western Province',
          zipCode: '00100',
          country: 'Sri Lanka'
        },
        status: 'active',
      });
    }

    const createdStudents = await Student.create(students);
    console.log('Created students');

    // Update class student counts
    for (const cls of classes) {
      const studentCount = createdStudents.filter(s => s.currentClass.equals(cls._id)).length;
      await Class.findByIdAndUpdate(cls._id, { currentStudentCount: studentCount });
    }

    // Create comprehensive marks data
    const marks = [];
    const terms = ['1st Term', '2nd Term', '3rd Term'];
    const examTypes = ['midterm', 'final'];

    for (const student of createdStudents) {
      const studentClass = classes.find(c => c._id.equals(student.currentClass));
      
      if (studentClass) {
        for (const term of terms) {
          for (const examType of examTypes) {
            const subjectMarks = [];
            
            for (const subjectId of studentClass.subjects) {
              // Generate realistic marks (some students perform better in certain subjects)
              const basePerformance = 60 + Math.random() * 30; // 60-90% base
              const subjectVariation = (Math.random() - 0.5) * 20; // ±10% variation
              const marksObtained = Math.max(30, Math.min(100, Math.floor(basePerformance + subjectVariation)));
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
                isPassed: percentage >= 35,
                remarks: percentage >= 80 ? 'Excellent' : percentage >= 60 ? 'Good' : percentage >= 35 ? 'Satisfactory' : 'Needs Improvement'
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
              academicYear: 2025,
              term: term,
              examType: examType,
              subjectMarks: subjectMarks,
              totalMarks: totalMarks,
              maxTotalMarks: maxTotalMarks,
              overallPercentage: overallPercentage,
              overallGrade: overallGrade,
              lastUpdatedBy: teachers[Math.floor(Math.random() * teachers.length)]._id,
              isPublished: true,
              publishedAt: new Date()
            });
          }
        }
      }
    }
    
    await Marks.create(marks);
    console.log('Created comprehensive marks data');

    console.log('\n🎉 Enhanced database seeded successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('Admin: admin@school.com / admin123');
    console.log('Teachers:');
    console.log('  sarah.johnson@school.com / teacher123');
    console.log('  michael.brown@school.com / teacher123');
    console.log('  emily.davis@school.com / teacher123');
    console.log('  david.wilson@school.com / teacher123');
    
    console.log('\n📊 Enhanced Sample Data Created:');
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

// Run enhanced seeder
seedEnhancedData();
