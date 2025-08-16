# 🏫 School Data Management System

A comprehensive, full-stack web application for managing school data with role-based access control, built with modern technologies.

## 🚀 Features

### Authentication & Authorization
- JWT-based authentication with refresh tokens
- Role-based access control (Admin, Teacher)
- Secure password hashing with bcrypt
- Rate limiting and security middleware

### Student Management
- Complete student profile management
- Class assignment and tracking
- Bulk operations (import/export)
- Student search and filtering
- Academic progress tracking

### Teacher Management
- Teacher profile and credentials
- Subject and class assignments
- Teaching schedule management
- Performance tracking

### Academic Management
- Class creation and management
- Subject curriculum tracking
- Student-class assignments
- Teacher-subject assignments

### Marks & Assessment
- Comprehensive marks entry system
- Grade calculation and tracking
- Performance analytics
- Subject-wise assessment

### Reports & Analytics
- PDF report generation
- Excel export functionality
- Performance dashboards
- Statistical analysis
- Custom report builder

## 🛠️ Technology Stack

### Frontend
- **React 19** - Modern UI library
- **Vite** - Fast build tool and dev server
- **Material-UI (MUI)** - Component library
- **MUI DataGrid** - Advanced data tables
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Context API** - State management

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB ODM
- **JWT** - Authentication tokens
- **bcrypt** - Password hashing
- **Joi** - Data validation
- **PDFKit** - PDF generation
- **ExcelJS** - Excel file handling

## 📋 Prerequisites

Before running this application, make sure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** (v8 or higher)
- **MongoDB** (v5 or higher)

## 🚀 Quick Start

### Option 1: Using the start script (Recommended)

```bash
# Clone the repository
git clone <repository-url>
cd school-management-system

# Run the quick start script
./start.sh
```

### Option 2: Manual setup

1. **Clone and setup the project**
   ```bash
   git clone <repository-url>
   cd school-management-system
   ```

2. **Setup Backend**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your configuration
   npm start
   ```

3. **Setup Frontend**
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   # Edit .env with your configuration
   npm run dev
   ```

4. **Start MongoDB**
   ```bash
   # Ubuntu/Debian
   sudo systemctl start mongod
   
   # macOS (with Homebrew)
   brew services start mongodb-community
   
   # Windows
   net start MongoDB
   ```

## 🔧 Configuration

### Backend Configuration (.env)
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/school_management
JWT_SECRET=your-super-secret-jwt-key-here
JWT_REFRESH_SECRET=your-super-secret-refresh-key-here
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_ROUNDS=12
CORS_ORIGIN=http://localhost:3000
```

### Frontend Configuration (.env)
```env
VITE_API_URL=http://localhost:5000/api
```

## 🎯 Usage

### Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000

### Demo Credentials
```
Admin:
Email: admin@school.com
Password: admin123

Teacher:
Email: teacher@school.com
Password: teacher123
```

### API Endpoints

#### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/change-password` - Change password

#### Students
- `GET /api/students` - Get all students
- `POST /api/students` - Create student
- `GET /api/students/:id` - Get student by ID
- `PUT /api/students/:id` - Update student
- `DELETE /api/students/:id` - Delete student
- `POST /api/students/promote` - Bulk promote students

#### Teachers
- `GET /api/teachers` - Get all teachers
- `POST /api/teachers` - Create teacher
- `GET /api/teachers/:id` - Get teacher by ID
- `PUT /api/teachers/:id` - Update teacher
- `DELETE /api/teachers/:id` - Delete teacher

#### Classes
- `GET /api/classes` - Get all classes
- `POST /api/classes` - Create class
- `GET /api/classes/:id` - Get class by ID
- `PUT /api/classes/:id` - Update class
- `DELETE /api/classes/:id` - Delete class

#### Subjects
- `GET /api/subjects` - Get all subjects
- `POST /api/subjects` - Create subject
- `GET /api/subjects/:id` - Get subject by ID
- `PUT /api/subjects/:id` - Update subject
- `DELETE /api/subjects/:id` - Delete subject

#### Marks
- `GET /api/marks` - Get all marks
- `POST /api/marks` - Create mark
- `GET /api/marks/:id` - Get mark by ID
- `PUT /api/marks/:id` - Update mark
- `DELETE /api/marks/:id` - Delete mark
- `GET /api/marks/statistics` - Get marks statistics

#### Reports
- `GET /api/reports/student/:id/pdf` - Generate student PDF report
- `GET /api/reports/class/:id/pdf` - Generate class PDF report
- `GET /api/reports/student/:id/excel` - Generate student Excel report
- `GET /api/reports/class/:id/excel` - Generate class Excel report
- `GET /api/reports/analytics` - Get analytics data

## 🏗️ Project Structure

```
school-management-system/
├── backend/
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── middleware/      # Custom middleware
│   ├── utils/           # Utility functions
│   ├── package.json
│   └── server.js        # Entry point
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── contexts/    # React contexts
│   │   ├── services/    # API services
│   │   └── utils/       # Utility functions
│   ├── package.json
│   └── index.html
├── start.sh            # Quick start script
└── README.md
```

## 🔐 Security Features

- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Rate limiting on API endpoints
- CORS protection
- Input validation with Joi
- XSS protection
- HTTPS ready (production)

## 🚧 Development Status

### ✅ Completed Features
- Backend API with all endpoints
- Authentication system
- Database models and relationships
- Frontend shell with routing
- Login page
- Dashboard with statistics
- Students management (full CRUD)
- Protected routes
- Notification system
- API service layer

### 🔄 In Progress
- Teachers management page
- Classes management page
- Subjects management page
- Marks entry system
- Reports and analytics
- PDF/Excel generation
- Advanced filtering and search

### 📋 Planned Features
- Email notifications
- File upload for student photos
- Attendance tracking
- Grade book
- Parent portal
- Mobile responsive design
- Dark theme
- Advanced analytics
- Backup and restore

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📧 Support

For support and questions, please contact:
- Email: support@schoolmanagement.com
- Documentation: [Link to documentation]
- Issues: [GitHub Issues](repository-url/issues)

## 🙏 Acknowledgments

- Material-UI team for the excellent component library
- MongoDB team for the robust database
- Express.js community for the web framework
- React team for the UI library

---

**Made with ❤️ for education**
