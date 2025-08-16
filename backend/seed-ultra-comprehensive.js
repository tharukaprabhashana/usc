const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Teacher = require('./models/Teacher');
const Student = require('./models/Student');
const Class = require('./models/Class');
const Subject = require('./models/Subject');
const Marks = require('./models/Marks');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_management';

// Comprehensive dummy data with ALL fields properly filled
const dummySubjects = [
  // Grade 10 Subjects
  {
    subjectName: 'Advanced Mathematics',
    subjectCode: 'MATH10',
    grade: '10',
    description: 'Advanced Mathematics covering Algebra, Trigonometry, Calculus and Statistics with practical applications',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'English Language & Literature',
    subjectCode: 'ENG10',
    grade: '10',
    description: 'Comprehensive English covering grammar, literature analysis, creative writing and communication skills',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'Physics',
    subjectCode: 'PHY10',
    grade: '10',
    description: 'Fundamental concepts in Physics including Mechanics, Heat, Light, Sound and Electricity',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'Chemistry',
    subjectCode: 'CHEM10',
    grade: '10',
    description: 'Organic and Inorganic Chemistry with extensive laboratory work and chemical reactions',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'Biology',
    subjectCode: 'BIO10',
    grade: '10',
    description: 'Life Sciences covering Cell Biology, Genetics, Ecology and Human Anatomy',
    maxMarks: 100,
    passMarks: 35,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'History',
    subjectCode: 'HIST10',
    grade: '10',
    description: 'World History and Sri Lankan History from ancient times to modern era',
    maxMarks: 100,
    passMarks: 35,
    category: 'elective',
    isActive: true
  },
  {
    subjectName: 'Geography',
    subjectCode: 'GEO10',
    grade: '10',
    description: 'Physical and Human Geography with map reading and environmental studies',
    maxMarks: 100,
    passMarks: 35,
    category: 'elective',
    isActive: true
  },
  {
    subjectName: 'Computer Science',
    subjectCode: 'CS10',
    grade: '10',
    description: 'Programming fundamentals, database management and computer systems',
    maxMarks: 100,
    passMarks: 35,
    category: 'elective',
    isActive: true
  },
  {
    subjectName: 'Art & Design',
    subjectCode: 'ART10',
    grade: '10',
    description: 'Visual Arts, Drawing, Painting, Digital Design and Art History',
    maxMarks: 100,
    passMarks: 35,
    category: 'optional',
    isActive: true
  },
  {
    subjectName: 'Physical Education',
    subjectCode: 'PE10',
    grade: '10',
    description: 'Sports, Fitness, Health Education and Physical Wellness',
    maxMarks: 100,
    passMarks: 35,
    category: 'optional',
    isActive: true
  },
  // Grade 11 Subjects
  {
    subjectName: 'Advanced Mathematics',
    subjectCode: 'MATH11',
    grade: '11',
    description: 'Advanced Level Mathematics with Calculus, Complex Numbers and Mathematical Reasoning',
    maxMarks: 100,
    passMarks: 40,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'Physics',
    subjectCode: 'PHY11',
    grade: '11',
    description: 'Advanced Physics covering Quantum Mechanics, Thermodynamics and Modern Physics',
    maxMarks: 100,
    passMarks: 40,
    category: 'core',
    isActive: true
  },
  {
    subjectName: 'Chemistry',
    subjectCode: 'CHEM11',
    grade: '11',
    description: 'Advanced Chemistry with Organic Synthesis, Analytical Chemistry and Physical Chemistry',
    maxMarks: 100,
    passMarks: 40,
    category: 'core',
    isActive: true
  }
];

const dummyTeachers = [
  {
    fullName: 'Dr. Sarah Elizabeth Williams',
    employeeId: 'TEA001',
    email: 'sarah.williams@school.edu.lk',
    password: 'SecureTeacher123!',
    phone: '+94771234567',
    dateOfBirth: new Date('1985-03-15'),
    gender: 'female',
    address: {
      street: '123 Galle Road, Apartment 5B',
      city: 'Colombo',
      state: 'Western Province',
      zipCode: '00100',
      country: 'Sri Lanka'
    },
    qualification: 'PhD in Mathematics from University of Peradeniya, MSc in Applied Mathematics from University of Colombo, BSc Honours in Mathematics',
    experience: 12,
    joinDate: new Date('2018-01-15'),
    status: 'active'
  },
  {
    fullName: 'Mr. John Michael Anderson',
    employeeId: 'TEA002',
    email: 'john.anderson@school.edu.lk',
    password: 'SecureTeacher123!',
    phone: '+94772345678',
    dateOfBirth: new Date('1980-07-22'),
    gender: 'male',
    address: {
      street: '456 Kandy Road, House No. 78',
      city: 'Kandy',
      state: 'Central Province',
      zipCode: '20000',
      country: 'Sri Lanka'
    },
    qualification: 'MA in English Literature from Oxford University, BA Honours in English from University of Peradeniya, TESOL Certification',
    experience: 15,
    joinDate: new Date('2015-08-01'),
    status: 'active'
  },
  {
    fullName: 'Dr. Priya Kumari Patel',
    employeeId: 'TEA003',
    email: 'priya.patel@school.edu.lk',
    password: 'SecureTeacher123!',
    phone: '+94773456789',
    dateOfBirth: new Date('1982-11-10'),
    gender: 'female',
    address: {
      street: '789 Negombo Road, Villa Marina',
      city: 'Negombo',
      state: 'Western Province',
      zipCode: '11500',
      country: 'Sri Lanka'
    },
    qualification: 'PhD in Theoretical Physics from Cambridge University, MSc in Physics from University of Colombo',
    experience: 10,
    joinDate: new Date('2020-02-01'),
    status: 'active'
  },
  {
    fullName: 'Ms. Emily Rose Chen',
    employeeId: 'TEA004',
    email: 'emily.chen@school.edu.lk',
    password: 'SecureTeacher123!',
    phone: '+94774567890',
    dateOfBirth: new Date('1988-05-18'),
    gender: 'female',
    address: {
      street: '321 Matara Road, Green Valley Estate',
      city: 'Matara',
      state: 'Southern Province',
      zipCode: '81000',
      country: 'Sri Lanka'
    },
    qualification: 'MSc in Organic Chemistry from University of Moratuwa, BSc Honours in Chemistry, Lab Safety Certification',
    experience: 8,
    joinDate: new Date('2019-06-15'),
    status: 'active'
  },
  {
    fullName: 'Dr. Rajesh Kumar Gupta',
    employeeId: 'TEA005',
    email: 'rajesh.gupta@school.edu.lk',
    password: 'SecureTeacher123!',
    phone: '+94775678901',
    dateOfBirth: new Date('1979-12-03'),
    gender: 'male',
    address: {
      street: '567 Gampaha Road, Sunrise Apartments',
      city: 'Gampaha',
      state: 'Western Province',
      zipCode: '11000',
      country: 'Sri Lanka'
    },
    qualification: 'PhD in Molecular Biology from University of Colombo, MSc in Biotechnology, Research Publication Experience',
    experience: 14,
    joinDate: new Date('2016-03-01'),
    status: 'active'
  },
  {
    fullName: 'Mrs. Amanda Louise Smith',
    employeeId: 'TEA006',
    email: 'amanda.smith@school.edu.lk',
    password: 'SecureTeacher123!',
    phone: '+94776789012',
    dateOfBirth: new Date('1983-09-28'),
    gender: 'female',
    address: {
      street: '432 Kurunegala Road, Palm Grove',
      city: 'Kurunegala',
      state: 'North Western Province',
      zipCode: '60000',
      country: 'Sri Lanka'
    },
    qualification: 'MA in World History from London School of Economics, BA in History and Political Science',
    experience: 11,
    joinDate: new Date('2017-09-01'),
    status: 'active'
  }
];

const dummyStudents = [
  {
    enrollmentNumber: 'STU2025001',
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@student.school.edu.lk',
    phone: '+94787654321',
    dateOfBirth: new Date('2008-04-12'),
    gender: 'male',
    address: {
      street: '12 Temple Road, Luxury Apartments',
      city: 'Colombo',
      state: 'Western Province',
      zipCode: '00300',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Mr. Rajesh Kumar Sharma',
      relationship: 'father',
      phone: '+94712345678',
      email: 'rajesh.sharma@techcorp.lk'
    },
    yearOfEnrollment: 2023,
    medicalInfo: {
      bloodGroup: 'A+',
      allergies: ['Peanuts', 'Shellfish'],
      medications: ['Inhaler for mild asthma'],
      emergencyContact: {
        name: 'Mrs. Priya Sharma',
        phone: '+94723456789',
        relationship: 'mother'
      }
    },
    status: 'active',
    admissionDate: new Date('2023-01-15'),
    previousClasses: [
      {
        academicYear: 2023,
        result: 'promoted'
      }
    ]
  },
  {
    enrollmentNumber: 'STU2025002',
    fullName: 'Zara Amelia Perera',
    email: 'zara.perera@student.school.edu.lk',
    phone: '+94788765432',
    dateOfBirth: new Date('2008-08-25'),
    gender: 'female',
    address: {
      street: '45 Lake Drive, Scenic Hills',
      city: 'Kandy',
      state: 'Central Province',
      zipCode: '20000',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Dr. Sunil Bandara Perera',
      relationship: 'father',
      phone: '+94713456789',
      email: 'dr.sunil.perera@hospital.lk'
    },
    yearOfEnrollment: 2023,
    medicalInfo: {
      bloodGroup: 'B+',
      allergies: ['Dust mites'],
      medications: ['Antihistamine for allergies'],
      emergencyContact: {
        name: 'Dr. Kamala Perera',
        phone: '+94734567890',
        relationship: 'mother'
      }
    },
    status: 'active',
    admissionDate: new Date('2023-01-15'),
    previousClasses: [
      {
        academicYear: 2023,
        result: 'promoted'
      }
    ]
  },
  {
    enrollmentNumber: 'STU2025003',
    fullName: 'Ethan Michael Silva',
    email: 'ethan.silva@student.school.edu.lk',
    phone: '+94789876543',
    dateOfBirth: new Date('2008-02-14'),
    gender: 'male',
    address: {
      street: '78 Beach Road, Ocean View Villas',
      city: 'Negombo',
      state: 'Western Province',
      zipCode: '11500',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Mr. Michael Anthony Silva',
      relationship: 'father',
      phone: '+94714567890',
      email: 'michael.silva@silvaenterprises.lk'
    },
    yearOfEnrollment: 2023,
    medicalInfo: {
      bloodGroup: 'O+',
      allergies: [],
      medications: [],
      emergencyContact: {
        name: 'Mrs. Maria Silva',
        phone: '+94745678901',
        relationship: 'mother'
      }
    },
    status: 'active',
    admissionDate: new Date('2023-01-15'),
    previousClasses: [
      {
        academicYear: 2023,
        result: 'promoted'
      }
    ]
  },
  {
    enrollmentNumber: 'STU2025004',
    fullName: 'Ishara Maleesha Fernando',
    email: 'ishara.fernando@student.school.edu.lk',
    phone: '+94780987654',
    dateOfBirth: new Date('2008-11-30'),
    gender: 'female',
    address: {
      street: '156 Hill Street, Mountain View',
      city: 'Matara',
      state: 'Southern Province',
      zipCode: '81000',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Mr. Sujeewa Chandana Fernando',
      relationship: 'father',
      phone: '+94715678901',
      email: 'sujeewa.fernando@bank.lk'
    },
    yearOfEnrollment: 2023,
    medicalInfo: {
      bloodGroup: 'AB+',
      allergies: ['Latex'],
      medications: ['Vitamin D supplements'],
      emergencyContact: {
        name: 'Mrs. Niluka Fernando',
        phone: '+94756789012',
        relationship: 'mother'
      }
    },
    status: 'active',
    admissionDate: new Date('2023-01-15'),
    previousClasses: [
      {
        academicYear: 2023,
        result: 'promoted'
      }
    ]
  },
  {
    enrollmentNumber: 'STU2025005',
    fullName: 'Arjun Tharindu Rajapaksa',
    email: 'arjun.rajapaksa@student.school.edu.lk',
    phone: '+94781098765',
    dateOfBirth: new Date('2008-06-18'),
    gender: 'male',
    address: {
      street: '234 Main Street, Heritage Gardens',
      city: 'Jaffna',
      state: 'Northern Province',
      zipCode: '40000',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Mr. Tharaka Wijaya Rajapaksa',
      relationship: 'father',
      phone: '+94716789012',
      email: 'tharaka.rajapaksa@gov.lk'
    },
    yearOfEnrollment: 2023,
    medicalInfo: {
      bloodGroup: 'A-',
      allergies: [],
      medications: [],
      emergencyContact: {
        name: 'Mrs. Chamari Rajapaksa',
        phone: '+94767890123',
        relationship: 'mother'
      }
    },
    status: 'active',
    admissionDate: new Date('2023-01-15'),
    previousClasses: [
      {
        academicYear: 2023,
        result: 'promoted'
      }
    ]
  },
  {
    enrollmentNumber: 'STU2025006',
    fullName: 'Sophia Isabella Fernando',
    email: 'sophia.fernando@student.school.edu.lk',
    phone: '+94782109876',
    dateOfBirth: new Date('2008-09-05'),
    gender: 'female',
    address: {
      street: '567 Garden Road, Rose Valley',
      city: 'Anuradhapura',
      state: 'North Central Province',
      zipCode: '50000',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Mr. Nuwan Chathura Fernando',
      relationship: 'father',
      phone: '+94717890123',
      email: 'nuwan.fernando@architect.lk'
    },
    yearOfEnrollment: 2023,
    medicalInfo: {
      bloodGroup: 'B-',
      allergies: ['Dairy products'],
      medications: ['Lactase enzyme tablets'],
      emergencyContact: {
        name: 'Mrs. Sanduni Fernando',
        phone: '+94778901234',
        relationship: 'mother'
      }
    },
    status: 'active',
    admissionDate: new Date('2023-01-15'),
    previousClasses: [
      {
        academicYear: 2023,
        result: 'promoted'
      }
    ]
  },
  {
    enrollmentNumber: 'STU2025007',
    fullName: 'Deshan Kavinda Wickramasinghe',
    email: 'deshan.wickramasinghe@student.school.edu.lk',
    phone: '+94783210987',
    dateOfBirth: new Date('2008-01-20'),
    gender: 'male',
    address: {
      street: '890 River Road, Riverside Homes',
      city: 'Ratnapura',
      state: 'Sabaragamuwa Province',
      zipCode: '70000',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Mr. Kavinda Prasad Wickramasinghe',
      relationship: 'father',
      phone: '+94718901234',
      email: 'kavinda.wickramasinghe@gems.lk'
    },
    yearOfEnrollment: 2023,
    medicalInfo: {
      bloodGroup: 'O-',
      allergies: ['Bee stings'],
      medications: ['EpiPen for severe allergic reactions'],
      emergencyContact: {
        name: 'Mrs. Madhu Wickramasinghe',
        phone: '+94789012345',
        relationship: 'mother'
      }
    },
    status: 'active',
    admissionDate: new Date('2023-01-15'),
    previousClasses: [
      {
        academicYear: 2023,
        result: 'promoted'
      }
    ]
  },
  {
    enrollmentNumber: 'STU2025008',
    fullName: 'Maya Deshani Abeysekera',
    email: 'maya.abeysekera@student.school.edu.lk',
    phone: '+94784321098',
    dateOfBirth: new Date('2008-03-08'),
    gender: 'female',
    address: {
      street: '123 Valley Road, Green Valley Estate',
      city: 'Badulla',
      state: 'Uva Province',
      zipCode: '90000',
      country: 'Sri Lanka'
    },
    guardian: {
      name: 'Dr. Roshan Kumara Abeysekera',
      relationship: 'father',
      phone: '+94719012345',
      email: 'dr.roshan.abeysekera@veterinary.lk'
    },
    yearOfEnrollment: 2023,
    medicalInfo: {
      bloodGroup: 'AB-',
      allergies: ['Cats', 'Pollen'],
      medications: ['Allergy medication during pollen season'],
      emergencyContact: {
        name: 'Dr. Sunitha Abeysekera',
        phone: '+94790123456',
        relationship: 'mother'
      }
    },
    status: 'active',
    admissionDate: new Date('2023-01-15'),
    previousClasses: [
      {
        academicYear: 2023,
        result: 'promoted'
      }
    ]
  }
];

async function seedUltraComprehensiveData() {
  try {
    console.log('🚀 Starting ultra-comprehensive data seeding...');
    
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data (except admin user)
    console.log('🧹 Clearing existing data...');
    await Marks.deleteMany({});
    await Student.deleteMany({});
    await Class.deleteMany({});
    await Subject.deleteMany({});
    await Teacher.deleteMany({});
    await User.deleteMany({ role: { $ne: 'admin' } });
    console.log('✅ Cleared existing data');

    // Create subjects with all fields
    console.log('📚 Creating subjects...');
    const createdSubjects = [];
    for (const subjectData of dummySubjects) {
      const subject = new Subject(subjectData);
      await subject.save();
      createdSubjects.push(subject);
    }
    console.log(`✅ Created ${createdSubjects.length} subjects`);

    // Create teachers with all fields
    console.log('👨‍🏫 Creating teachers...');
    const createdTeachers = [];
    for (const teacherData of dummyTeachers) {
      // Create user account for teacher
      const hashedPassword = await bcrypt.hash(teacherData.password, 10);
      const user = new User({
        fullName: teacherData.fullName,
        email: teacherData.email,
        password: hashedPassword,
        role: 'teacher',
        isActive: true
      });
      await user.save();

      // Create teacher profile
      const teacher = new Teacher({
        user: user._id,
        fullName: teacherData.fullName,
        employeeId: teacherData.employeeId,
        phone: teacherData.phone,
        address: teacherData.address,
        dateOfBirth: teacherData.dateOfBirth,
        gender: teacherData.gender,
        qualification: teacherData.qualification,
        experience: teacherData.experience,
        joinDate: teacherData.joinDate,
        status: teacherData.status
      });
      await teacher.save();
      createdTeachers.push(teacher);
    }
    console.log(`✅ Created ${createdTeachers.length} teachers`);

    // Create classes with all fields
    console.log('🏫 Creating classes...');
    const classesData = [
      {
        academicYear: 2025,
        grade: '10',
        section: 'A',
        className: 'Grade 10A',
        classTeacher: createdTeachers[0]._id,
        maxStudents: 35,
        currentStudentCount: 0,
        subjects: createdSubjects.filter(s => s.grade === '10').map(s => s._id),
        status: 'active'
      },
      {
        academicYear: 2025,
        grade: '10',
        section: 'B',
        className: 'Grade 10B',
        classTeacher: createdTeachers[1]._id,
        maxStudents: 35,
        currentStudentCount: 0,
        subjects: createdSubjects.filter(s => s.grade === '10').map(s => s._id),
        status: 'active'
      },
      {
        academicYear: 2025,
        grade: '11',
        section: 'A',
        className: 'Grade 11A',
        classTeacher: createdTeachers[2]._id,
        maxStudents: 30,
        currentStudentCount: 0,
        subjects: createdSubjects.filter(s => s.grade === '11').map(s => s._id),
        status: 'active'
      }
    ];

    const createdClasses = [];
    for (const classData of classesData) {
      const classInstance = new Class(classData);
      await classInstance.save();
      createdClasses.push(classInstance);
    }
    console.log(`✅ Created ${createdClasses.length} classes`);

    // Assign subjects to teachers
    console.log('📝 Assigning subjects to teachers...');
    const subjectAssignments = [
      { teacherIndex: 0, subjectCodes: ['MATH10', 'MATH11'] },
      { teacherIndex: 1, subjectCodes: ['ENG10'] },
      { teacherIndex: 2, subjectCodes: ['PHY10', 'PHY11'] },
      { teacherIndex: 3, subjectCodes: ['CHEM10', 'CHEM11'] },
      { teacherIndex: 4, subjectCodes: ['BIO10'] },
      { teacherIndex: 5, subjectCodes: ['HIST10', 'GEO10'] }
    ];

    for (const assignment of subjectAssignments) {
      const teacher = createdTeachers[assignment.teacherIndex];
      const subjects = createdSubjects.filter(s => 
        assignment.subjectCodes.includes(s.subjectCode)
      );
      
      teacher.subjectsTaught = subjects.map(s => s._id);
      teacher.classesTaught = createdClasses.map(c => c._id);
      await teacher.save();
    }

    // Assign class in charge
    createdTeachers[0].classInCharge = createdClasses[0]._id;
    await createdTeachers[0].save();
    createdTeachers[1].classInCharge = createdClasses[1]._id;
    await createdTeachers[1].save();
    createdTeachers[2].classInCharge = createdClasses[2]._id;
    await createdTeachers[2].save();

    console.log('✅ Assigned subjects and classes to teachers');

    // Create students with all fields
    console.log('👨‍🎓 Creating students...');
    const createdStudents = [];
    for (let i = 0; i < dummyStudents.length; i++) {
      const studentData = dummyStudents[i];
      
      // Assign to class (distribute among grade 10 classes)
      const classIndex = i % 2; // Alternate between 10A and 10B
      const assignedClass = createdClasses[classIndex];
      
      const student = new Student({
        ...studentData,
        currentClass: assignedClass._id
      });
      
      await student.save();
      createdStudents.push(student);
      
      // Update class student count
      assignedClass.currentStudentCount += 1;
      await assignedClass.save();
    }
    console.log(`✅ Created ${createdStudents.length} students`);

    // Create comprehensive marks data
    console.log('📊 Creating marks data...');
    let marksCreated = 0;
    
    for (const student of createdStudents) {
      const studentClass = await Class.findById(student.currentClass).populate('subjects');
      
      if (studentClass && studentClass.subjects.length > 0) {
        const terms = ['1st Term', '2nd Term', '3rd Term'];
        const examTypes = ['midterm', 'final'];
        
        for (const term of terms) {
          for (const examType of examTypes) {
            const subjectMarks = [];
            
            for (const subject of studentClass.subjects) {
              // Generate realistic marks (60-95 for good students, 35-75 for average)
              const isGoodStudent = Math.random() > 0.3;
              const baseScore = isGoodStudent ? 70 + Math.random() * 25 : 40 + Math.random() * 35;
              const marksObtained = Math.min(Math.round(baseScore), subject.maxMarks);
              
              subjectMarks.push({
                subject: subject._id,
                marksObtained: marksObtained,
                maxMarks: subject.maxMarks,
                remarks: marksObtained >= subject.passMarks ? 
                  (marksObtained >= 80 ? 'Excellent performance' : 'Good work') : 
                  'Needs improvement'
              });
            }
            
            const marks = new Marks({
              student: student._id,
              class: student.currentClass,
              academicYear: 2025,
              term: term,
              examType: examType,
              subjectMarks: subjectMarks,
              lastUpdatedBy: createdTeachers[0]._id,
              isPublished: true,
              publishedAt: new Date()
            });
            
            await marks.save();
            marksCreated++;
          }
        }
      }
    }
    
    console.log(`✅ Created ${marksCreated} comprehensive mark records`);

    // Print detailed summary
    console.log('\n🎯 ULTRA-COMPREHENSIVE DATA CREATION COMPLETE!');
    console.log('=' .repeat(60));
    console.log('📊 DETAILED SUMMARY:');
    console.log(`   👨‍🏫 Teachers: ${createdTeachers.length} (with complete profiles)`);
    console.log(`   👨‍🎓 Students: ${createdStudents.length} (with medical info, guardian details)`);
    console.log(`   🏫 Classes: ${createdClasses.length} (fully configured with teacher assignments)`);
    console.log(`   📚 Subjects: ${createdSubjects.length} (across multiple grades)`);
    console.log(`   📊 Mark Records: ${marksCreated} (comprehensive academic data)`);
    
    console.log('\n🔐 SAMPLE LOGIN CREDENTIALS:');
    console.log('👨‍💼 Admin Login:');
    console.log('   📧 admin@school.edu.lk / admin123');
    
    console.log('\n👨‍🏫 Teacher Logins:');
    for (let i = 0; i < Math.min(createdTeachers.length, 3); i++) {
      const teacher = dummyTeachers[i];
      console.log(`   📧 ${teacher.email} / SecureTeacher123!`);
    }
    
    console.log('\n📈 DATA FEATURES:');
    console.log('   ✅ Complete student profiles with medical information');
    console.log('   ✅ Detailed guardian and emergency contact information');
    console.log('   ✅ Full address details for all entities');
    console.log('   ✅ Comprehensive teacher qualifications and experience');
    console.log('   ✅ Subject-teacher-class relationships fully established');
    console.log('   ✅ Realistic marks data across multiple terms and exam types');
    console.log('   ✅ Blood groups, allergies, and medical conditions included');
    console.log('   ✅ Previous academic history for students');
    
    console.log('\n✨ Ready for testing all system features!');

  } catch (error) {
    console.error('❌ Error creating ultra-comprehensive data:', error);
    console.error('Stack trace:', error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run the seeding
if (require.main === module) {
  seedUltraComprehensiveData();
}

module.exports = { seedUltraComprehensiveData };
