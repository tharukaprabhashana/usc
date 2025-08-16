const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Teacher = require('./models/Teacher');
const Student = require('./models/Student');
const Class = require('./models/Class');
const Subject = require('./models/Subject');
const Marks = require('./models/Marks');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_management';

// Comprehensive dummy data
const dummySubjects = [
  {
    subjectName: 'Mathematics',
    subjectCode: 'MATH10',
    grade: '10',
    description: 'Advanced Mathematics covering Algebra, Calculus, and Statistics',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'English Literature',
    subjectCode: 'ENG10',
    grade: '10',
    description: 'Study of classic and contemporary English literature',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'Physics',
    subjectCode: 'PHY10',
    grade: '10',
    description: 'Fundamental concepts in Physics including Mechanics and Thermodynamics',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'Chemistry',
    subjectCode: 'CHEM10',
    grade: '10',
    description: 'Organic and Inorganic Chemistry with laboratory work',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'Biology',
    subjectCode: 'BIO10',
    grade: '10',
    description: 'Cell Biology, Genetics, and Human Anatomy',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'History',
    subjectCode: 'HIST10',
    grade: '10',
    description: 'World History and Sri Lankan History',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'Geography',
    subjectCode: 'GEO10',
    grade: '10',
    description: 'Physical and Human Geography with map studies',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'Information Technology',
    subjectCode: 'IT10',
    grade: '10',
    description: 'Computer Programming, Web Development, and Database Management',
    maxMarks: 100,
    passMarks: 35,
    category: 'elective',
    isActive: true
  },
  {
    subjectName: 'Art & Design',
    subjectCode: 'ART10',
    grade: '10',
    description: 'Visual Arts, Drawing, Painting, and Design Principles',
    maxMarks: 100,
    passMarks: 35,
    category: 'elective',
    isActive: true
  },
  {
    subjectName: 'Physical Education',
    subjectCode: 'PE10',
    grade: '10',
    description: 'Sports, Fitness, and Health Education',
    maxMarks: 100,
    passMarks: 35,
    category: 'optional',
    isActive: true
  }
];

const dummyTeachers = [
  {
    fullName: 'Dr. Sarah Williams',
    employeeId: 'EMP001',
    email: 'sarah.williams@school.com',
    password: 'teacher123',
    phone: '+94771234567',
    dateOfBirth: new Date('1985-03-15'),
    gender: 'female',
    address: {
      street: '123 Galle Road',
      city: 'Colombo',
      state: 'Western Province',
      zipCode: '00100',
      country: 'Sri Lanka'
    },
    qualification: 'PhD in Mathematics, MSc in Applied Mathematics',
    experience: 12,
    joiningDate: new Date('2018-01-15'),
    salary: 85000,
    subjectCode: 'MATH10',
    status: 'active'
  },
  {
    fullName: 'Mr. John Anderson',
    employeeId: 'EMP002',
    email: 'john.anderson@school.com',
    password: 'teacher123',
    phone: '+94772345678',
    dateOfBirth: new Date('1980-07-22'),
    gender: 'male',
    address: {
      street: '456 Kandy Road',
      city: 'Kandy',
      state: 'Central Province',
      zipCode: '20000',
      country: 'Sri Lanka'
    },
    qualification: 'MA in English Literature, BA Honors in English',
    experience: 15,
    joiningDate: new Date('2015-08-01'),
    salary: 78000,
    subjectCode: 'ENG10',
    status: 'active'
  },
  {
    fullName: 'Dr. Priya Patel',
    employeeId: 'EMP003',
    email: 'priya.patel@school.com',
    password: 'teacher123',
    phone: '+94773456789',
    dateOfBirth: new Date('1982-11-10'),
    gender: 'female',
    address: {
      street: '789 Negombo Road',
      city: 'Negombo',
      state: 'Western Province',
      zipCode: '11500',
      country: 'Sri Lanka'
    },
    qualification: 'PhD in Physics, MSc in Theoretical Physics',
    experience: 10,
    joiningDate: new Date('2020-02-01'),
    salary: 90000,
    subjectCode: 'PHY10',
    status: 'active'
  },
  {
    fullName: 'Ms. Emily Chen',
    employeeId: 'EMP004',
    email: 'emily.chen@school.com',
    password: 'teacher123',
    phone: '+94774567890',
    dateOfBirth: new Date('1988-05-18'),
    gender: 'female',
    address: {
      street: '321 Matara Road',
      city: 'Matara',
      state: 'Southern Province',
      zipCode: '81000',
      country: 'Sri Lanka'
    },
    qualification: 'MSc in Chemistry, BSc Honors in Chemistry',
    experience: 8,
    joiningDate: new Date('2019-07-15'),
    salary: 72000,
    subjectCode: 'CHEM10',
    status: 'active'
  },
  {
    fullName: 'Mr. David Kumar',
    employeeId: 'EMP005',
    email: 'david.kumar@school.com',
    password: 'teacher123',
    phone: '+94775678901',
    dateOfBirth: new Date('1983-09-25'),
    gender: 'male',
    address: {
      street: '654 Jaffna Road',
      city: 'Jaffna',
      state: 'Northern Province',
      zipCode: '40000',
      country: 'Sri Lanka'
    },
    qualification: 'MSc in Biology, BSc in Biological Sciences',
    experience: 11,
    joiningDate: new Date('2017-03-20'),
    salary: 75000,
    subjectCode: 'BIO10',
    status: 'active'
  },
  {
    fullName: 'Mrs. Rachel Fernando',
    employeeId: 'EMP006',
    email: 'rachel.fernando@school.com',
    password: 'teacher123',
    phone: '+94776789012',
    dateOfBirth: new Date('1986-12-08'),
    gender: 'female',
    address: {
      street: '987 Gampaha Road',
      city: 'Gampaha',
      state: 'Western Province',
      zipCode: '11000',
      country: 'Sri Lanka'
    },
    qualification: 'MA in History, BA in History & Archaeology',
    experience: 9,
    joiningDate: new Date('2018-09-10'),
    salary: 68000,
    subjectCode: 'HIST10',
    status: 'active'
  }
];

const dummyClasses = [
  {
    className: 'Grade 10 Science A',
    grade: '10',
    section: 'A',
    academicYear: 2025,
    maxStudents: 35,
    currentStudentCount: 0,
    status: 'active'
  },
  {
    className: 'Grade 10 Science B',
    grade: '10',
    section: 'B',
    academicYear: 2025,
    maxStudents: 35,
    currentStudentCount: 0,
    status: 'active'
  },
  {
    className: 'Grade 11 Science A',
    grade: '11',
    section: 'A',
    academicYear: 2025,
    maxStudents: 30,
    currentStudentCount: 0,
    status: 'active'
  },
  {
    className: 'Grade 12 Science A',
    grade: '12',
    section: 'A',
    academicYear: 2025,
    maxStudents: 28,
    currentStudentCount: 0,
    status: 'active'
  }
];

const dummyStudents = [
  {
    fullName: 'Aarav Sharma',
    enrollmentNumber: 'STU2025001',
    email: 'aarav.sharma@student.school.com',
    dateOfBirth: new Date('2008-04-12'),
    gender: 'male',
    phone: '+94787654321',
    address: {
      street: '12 Temple Road',
      city: 'Colombo',
      state: 'Western Province',
      zipCode: '00300',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Mr. Raj Sharma',
      relationship: 'father',
      phone: '+94712345678',
      email: 'raj.sharma@email.com',
      occupation: 'Software Engineer',
      address: {
        street: '12 Temple Road',
        city: 'Colombo',
        state: 'Western Province',
        zipCode: '00300',
        country: 'Sri Lanka'
      }
    },
    bloodGroup: 'A+',
    medicalConditions: 'None',
    emergencyContact: {
      name: 'Mrs. Priya Sharma',
      phone: '+94723456789',
      relationship: 'mother'
    },
    admissionDate: new Date('2023-01-15'),
    yearOfEnrollment: 2023,
    previousSchool: 'Royal College Colombo',
    status: 'active'
  },
  {
    fullName: 'Zara Perera',
    enrollmentNumber: 'STU2025002',
    email: 'zara.perera@student.school.com',
    dateOfBirth: new Date('2008-08-25'),
    gender: 'female',
    phone: '+94788765432',
    address: {
      street: '45 Lake Drive',
      city: 'Kandy',
      state: 'Central Province',
      zipCode: '20000',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Dr. Sunil Perera',
      relationship: 'father',
      phone: '+94713456789',
      email: 'sunil.perera@email.com',
      occupation: 'Medical Doctor',
      address: {
        street: '45 Lake Drive',
        city: 'Kandy',
        state: 'Central Province',
        zipCode: '20000',
        country: 'Sri Lanka'
      }
    },
    bloodGroup: 'B+',
    medicalConditions: 'Mild Asthma',
    emergencyContact: {
      name: 'Mrs. Kamala Perera',
      phone: '+94734567890',
      relationship: 'mother'
    },
    admissionDate: new Date('2023-01-15'),
    yearOfEnrollment: 2023,
    previousSchool: 'Trinity College Kandy',
    status: 'active'
  },
  {
    fullName: 'Ethan Silva',
    enrollmentNumber: 'STU2025003',
    email: 'ethan.silva@student.school.com',
    dateOfBirth: new Date('2008-02-14'),
    gender: 'male',
    phone: '+94789876543',
    address: {
      street: '78 Beach Road',
      city: 'Negombo',
      state: 'Western Province',
      zipCode: '11500',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Mr. Michael Silva',
      relationship: 'father',
      phone: '+94714567890',
      email: 'michael.silva@email.com',
      occupation: 'Business Owner',
      address: {
        street: '78 Beach Road',
        city: 'Negombo',
        state: 'Western Province',
        zipCode: '11500',
        country: 'Sri Lanka'
      }
    },
    bloodGroup: 'O+',
    medicalConditions: 'None',
    emergencyContact: {
      name: 'Mrs. Sarah Silva',
      phone: '+94745678901',
      relationship: 'mother'
    },
    admissionDate: new Date('2023-01-15'),
    yearOfEnrollment: 2023,
    previousSchool: 'St. Joseph\'s College',
    status: 'active'
  },
  {
    fullName: 'Maya Wickramasinghe',
    enrollmentNumber: 'STU2025004',
    email: 'maya.wickramasinghe@student.school.com',
    dateOfBirth: new Date('2008-11-30'),
    gender: 'female',
    phone: '+94780987654',
    address: {
      street: '156 Hill Street',
      city: 'Matara',
      state: 'Southern Province',
      zipCode: '81000',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Prof. Chandana Wickramasinghe',
      relationship: 'father',
      phone: '+94715678901',
      email: 'chandana.w@email.com',
      occupation: 'University Professor',
      address: {
        street: '156 Hill Street',
        city: 'Matara',
        state: 'Southern Province',
        zipCode: '81000',
        country: 'Sri Lanka'
      }
    },
    bloodGroup: 'AB+',
    medicalConditions: 'Allergic to Peanuts',
    emergencyContact: {
      name: 'Dr. Nilanthi Wickramasinghe',
      phone: '+94756789012',
      relationship: 'mother'
    },
    admissionDate: new Date('2023-01-15'),
    yearOfEnrollment: 2023,
    previousSchool: 'Rahula College Matara',
    status: 'active'
  },
  {
    fullName: 'Arjun Rajapaksa',
    enrollmentNumber: 'STU2025005',
    email: 'arjun.rajapaksa@student.school.com',
    dateOfBirth: new Date('2008-06-18'),
    gender: 'male',
    phone: '+94781098765',
    address: {
      street: '234 Main Street',
      city: 'Jaffna',
      state: 'Northern Province',
      zipCode: '40000',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Mr. Tharaka Rajapaksa',
      relationship: 'father',
      phone: '+94716789012',
      email: 'tharaka.r@email.com',
      occupation: 'Government Officer',
      address: {
        street: '234 Main Street',
        city: 'Jaffna',
        state: 'Northern Province',
        zipCode: '40000',
        country: 'Sri Lanka'
      }
    },
    bloodGroup: 'A-',
    medicalConditions: 'None',
    emergencyContact: {
      name: 'Mrs. Chamari Rajapaksa',
      phone: '+94767890123',
      relationship: 'mother'
    },
    admissionDate: new Date('2023-01-15'),
    yearOfEnrollment: 2023,
    previousSchool: 'Jaffna Hindu College',
    status: 'active'
  },
  {
    fullName: 'Sophia Fernando',
    enrollmentNumber: 'STU2025006',
    email: 'sophia.fernando@student.school.com',
    dateOfBirth: new Date('2008-09-05'),
    gender: 'female',
    phone: '+94782109876',
    address: {
      street: '67 Park Avenue',
      city: 'Gampaha',
      state: 'Western Province',
      zipCode: '11000',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Mr. Rohan Fernando',
      relationship: 'father',
      phone: '+94717890123',
      email: 'rohan.fernando@email.com',
      occupation: 'Architect',
      address: {
        street: '67 Park Avenue',
        city: 'Gampaha',
        state: 'Western Province',
        zipCode: '11000',
        country: 'Sri Lanka'
      }
    },
    bloodGroup: 'B-',
    medicalConditions: 'Wears Glasses',
    emergencyContact: {
      name: 'Mrs. Shalini Fernando',
      phone: '+94778901234',
      relationship: 'mother'
    },
    admissionDate: new Date('2023-01-15'),
    yearOfEnrollment: 2023,
    previousSchool: 'Holy Family Convent',
    status: 'active'
  }
];

async function seedComprehensiveData() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data (except admin user)
    console.log('🗑️ Clearing existing data...');
    await Marks.deleteMany({});
    await Student.deleteMany({});
    await Teacher.deleteMany({});
    await Class.deleteMany({});
    await Subject.deleteMany({});
    await User.deleteMany({ role: { $ne: 'admin' } });
    console.log('✅ Existing data cleared');

    // Create subjects
    console.log('📚 Creating subjects...');
    const createdSubjects = await Subject.insertMany(dummySubjects);
    console.log(`✅ Created ${createdSubjects.length} subjects`);

    // Create teacher users and teachers
    console.log('👨‍🏫 Creating teachers...');
    const createdTeachers = [];
    
    for (let i = 0; i < dummyTeachers.length; i++) {
      const teacherData = dummyTeachers[i];
      
      // Create user account
      const user = new User({
        name: teacherData.fullName,
        email: teacherData.email,
        password: teacherData.password,
        role: 'teacher',
        isActive: true
      });
      await user.save();
      
      // Find the subject for this teacher
      const subject = createdSubjects.find(s => s.subjectCode === teacherData.subjectCode);
      
      // Create teacher profile
      const teacher = new Teacher({
        user: user._id,
        fullName: teacherData.fullName,
        employeeId: teacherData.employeeId,
        phone: teacherData.phone,
        dateOfBirth: teacherData.dateOfBirth,
        gender: teacherData.gender,
        address: teacherData.address,
        qualification: teacherData.qualification,
        experience: teacherData.experience,
        joiningDate: teacherData.joiningDate,
        salary: teacherData.salary,
        subjectsTaught: subject ? [subject._id] : [],
        classesTaught: [],
        status: teacherData.status
      });
      
      const savedTeacher = await teacher.save();
      createdTeachers.push(savedTeacher);
      
      console.log(`  ✓ Created teacher: ${teacherData.fullName}`);
    }
    
    console.log(`✅ Created ${createdTeachers.length} teachers`);

    // Create classes and assign teachers
    console.log('🏫 Creating classes...');
    const createdClasses = [];
    
    for (let i = 0; i < dummyClasses.length; i++) {
      const classData = dummyClasses[i];
      const teacher = createdTeachers[i % createdTeachers.length]; // Rotate teachers
      
      const classObj = new Class({
        className: classData.className,
        grade: classData.grade,
        section: classData.section,
        academicYear: classData.academicYear,
        maxStudents: classData.maxStudents,
        currentStudentCount: 0,
        classTeacher: teacher._id,
        subjects: createdSubjects.slice(0, 6).map(s => s._id), // Assign first 6 subjects
        status: classData.status
      });
      
      const savedClass = await classObj.save();
      createdClasses.push(savedClass);
      
      // Update teacher with class assignment
      teacher.classesTaught.push(savedClass._id);
      if (i < 2) { // First 2 teachers are class teachers
        teacher.classInCharge = savedClass._id;
      }
      await teacher.save();
      
      console.log(`  ✓ Created class: ${classData.className}`);
    }
    
    console.log(`✅ Created ${createdClasses.length} classes`);

    // Create students
    console.log('👨‍🎓 Creating students...');
    const createdStudents = [];
    
    for (let i = 0; i < dummyStudents.length; i++) {
      const studentData = dummyStudents[i];
      const assignedClass = createdClasses[i % createdClasses.length]; // Distribute students across classes
      
      const student = new Student({
        fullName: studentData.fullName,
        enrollmentNumber: studentData.enrollmentNumber,
        email: studentData.email,
        dateOfBirth: studentData.dateOfBirth,
        gender: studentData.gender,
        phone: studentData.phone,
        address: studentData.address,
        guardian: studentData.guardian,
        bloodGroup: studentData.bloodGroup,
        medicalConditions: studentData.medicalConditions,
        emergencyContact: studentData.emergencyContact,
        currentClass: assignedClass._id,
        admissionDate: studentData.admissionDate,
        yearOfEnrollment: studentData.yearOfEnrollment,
        previousSchool: studentData.previousSchool,
        status: studentData.status
      });
      
      const savedStudent = await student.save();
      createdStudents.push(savedStudent);
      
      // Update class student count
      assignedClass.currentStudentCount += 1;
      await assignedClass.save();
      
      console.log(`  ✓ Created student: ${studentData.fullName} → ${assignedClass.className}`);
    }
    
    console.log(`✅ Created ${createdStudents.length} students`);

    // Create sample marks
    console.log('📊 Creating sample marks...');
    const examTypes = ['midterm', 'final'];
    const terms = ['1st Term', '2nd Term'];
    let marksCreated = 0;

    // Get the first teacher to use as lastUpdatedBy
    const firstTeacher = createdTeachers[0];

    for (const examType of examTypes) {
      for (const term of terms) {
        for (const student of createdStudents) {
          const studentClass = await Class.findById(student.currentClass).populate('subjects');
          
          const subjectMarks = studentClass.subjects.slice(0, 4).map(subject => ({
            subject: subject._id,
            marksObtained: Math.floor(Math.random() * 30) + 70, // Random marks between 70-100
            maxMarks: 100,
            remarks: 'Good performance'
          }));

          const marks = new Marks({
            student: student._id,
            class: student.currentClass,
            academicYear: 2025,
            term: term,
            examType: examType,
            subjectMarks: subjectMarks,
            lastUpdatedBy: firstTeacher._id,
            isPublished: true,
            publishedAt: new Date()
          });

          await marks.save();
          marksCreated++;
        }
      }
    }

    console.log(`✅ Created ${marksCreated} mark records`);

    // Print summary
    console.log('\n📊 Data Creation Summary:');
    console.log(`   👨‍🏫 Teachers: ${createdTeachers.length}`);
    console.log(`   👨‍🎓 Students: ${createdStudents.length}`);
    console.log(`   🏫 Classes: ${createdClasses.length}`);
    console.log(`   📚 Subjects: ${createdSubjects.length}`);
    console.log(`   📊 Mark Records: ${marksCreated}`);
    
    console.log('\n🎓 Sample Teacher Logins:');
    for (const teacher of dummyTeachers.slice(0, 3)) {
      console.log(`   📧 ${teacher.email} / teacher123`);
    }
    
    console.log('\n✅ Comprehensive dummy data created successfully!');

  } catch (error) {
    console.error('❌ Error creating dummy data:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

seedComprehensiveData();
