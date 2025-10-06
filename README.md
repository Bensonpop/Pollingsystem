# Polling System

A full-stack web application that enables users to create, participate in, and manage polls with real-time results and comprehensive analytics.

## Project Overview

The Polling System is a modern web application designed to facilitate democratic decision-making through interactive polls. Users can create polls with multiple options, vote on existing polls, and view real-time results with detailed analytics. The system supports role-based access control with distinct functionalities for administrators and regular users.

## Features

### Admin Features
- **Poll Management**: Create, edit, and delete polls
- **User Management**: View and manage user accounts
- **Analytics Dashboard**: Comprehensive voting statistics and trends
- **Poll Configuration**: Set poll duration, voting restrictions, and visibility settings
- **Real-time Monitoring**: Track active polls and voting patterns

### User Features
- **Poll Participation**: Vote on active polls with intuitive interface
- **Poll Discovery**: Browse and search available polls
- **Vote History**: Track personal voting history and preferences
- **Real-time Results**: View live poll results and statistics
- **User Authentication**: Secure registration and login system

### Core Functionalities
- **Real-time Updates**: Live poll results using modern web technologies
- **Responsive Design**: Mobile-friendly interface with Tailwind CSS
- **Data Validation**: Comprehensive input validation and error handling
- **Security**: JWT-based authentication and authorization
- **Database Management**: PostgreSQL with TypeORM for data persistence

## Tech Stack

### Frontend
- **React 19.1.1**: Modern UI library with hooks and context
- **TypeScript**: Type-safe JavaScript development
- **Vite**: Fast build tool and development server
- **Tailwind CSS 4.1.14**: Utility-first CSS framework
- **React Router DOM 7.9.3**: Client-side routing
- **React Query (TanStack) 5.90.2**: Server state management
- **Axios 1.12.2**: HTTP client for API requests
- **Recharts 2.15.4**: Data visualization and charts
- **JWT Decode 4.0.0**: JWT token handling

### Backend
- **NestJS 11.0.1**: Progressive Node.js framework
- **TypeScript 5.7.3**: Type-safe server-side development
- **TypeORM 0.3.27**: Object-relational mapping
- **PostgreSQL**: Robust relational database
- **JWT Authentication**: Secure token-based authentication
- **Passport.js**: Authentication middleware
- **Bcrypt**: Password hashing and security
- **Class Validator**: Request validation and transformation

### Database & DevOps
- **PostgreSQL 15**: Primary database
- **Docker & Docker Compose**: Containerization and orchestration
- **pgAdmin 4**: Database administration interface
- **Jest**: Testing framework for unit and integration tests

### Development Tools
- **ESLint**: Code linting and formatting
- **Prettier**: Code formatting
- **SWC**: Fast TypeScript/JavaScript compiler
- **Supertest**: HTTP assertion testing

## Setup Instructions

### Prerequisites
- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **Docker** and **Docker Compose** (for containerized setup)
- **PostgreSQL** (if running without Docker)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd nest
```

### 2. Backend Setup

#### Navigate to Backend Directory
```bash
cd backend-polling-system
```

#### Install Dependencies
```bash
npm install
```

#### Environment Configuration
1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Update the `.env` file with your configuration:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=polling_db

# Application Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
PORT=3000

# PgAdmin Configuration (Optional)
PGADMIN_EMAIL=admin@admin.com
PGADMIN_PASSWORD=admin
```

#### Database Setup (Docker Method - Recommended)
```bash
# Start PostgreSQL and pgAdmin containers
docker-compose up -d db pgadmin

# Wait for database to be ready, then run migrations
npm run start:dev
```

#### Database Setup (Manual Method)
1. Install PostgreSQL locally
2. Create database: `polling_db`
3. Update `.env` with your database credentials
4. Run the application to auto-create tables

### 3. Frontend Setup

#### Navigate to Frontend Directory
```bash
cd ../frontend
```

#### Install Dependencies
```bash
npm install
```

#### Environment Configuration
Create a `.env` file in the frontend directory:
```env
VITE_API_URL=http://localhost:3000
```

## Run Locally

### Option 1: Docker Compose (Recommended)
```bash
# From the backend-polling-system directory
docker-compose up
```
This will start:
- Backend API on `http://localhost:3000`
- PostgreSQL database on `localhost:5432`
- pgAdmin on `http://localhost:5050`

### Option 2: Manual Setup

#### Start Backend Server
```bash
# From backend-polling-system directory
npm run start:dev
```
Backend will be available at `http://localhost:3000`

#### Start Frontend Development Server
```bash
# From frontend directory (in a new terminal)
npm run dev
```
Frontend will be available at `http://localhost:5173`

### Database Administration
Access pgAdmin at `http://localhost:5050`:
- Email: `admin@admin.com`
- Password: `admin`

## Testing Instructions

### Backend Testing

#### Unit Tests
```bash
cd backend-polling-system
npm run test
```

#### Test Coverage
```bash
npm run test:cov
```

#### End-to-End Tests
```bash
npm run test:e2e
```

#### Workflow Tests
```bash
npm run test:workflow
```

### Frontend Testing
```bash
cd frontend
npm run lint
```

### Manual Testing Scenarios

#### 1. User Registration and Authentication
- Navigate to `/register`
- Create a new user account
- Login with created credentials
- Verify JWT token storage and authentication state

#### 2. Poll Creation (Admin)
- Login as admin user
- Navigate to dashboard
- Create a new poll with multiple options
- Set poll duration and visibility settings
- Verify poll appears in active polls list

#### 3. Voting Process
- Login as regular user
- Browse available polls
- Cast votes on different polls
- Verify vote confirmation and result updates

#### 4. Real-time Results
- Open poll details in multiple browser tabs
- Cast votes and observe real-time updates
- Verify chart and statistics accuracy

#### 5. Poll Management
- Test poll editing and deletion (admin only)
- Verify poll status changes (active/closed)
- Test poll search and filtering functionality

### Database Seeding
```bash
cd backend-polling-system
npm run seed
```
This will populate the database with sample polls and users for testing.

## API Documentation

The backend provides RESTful API endpoints:

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `GET /auth/profile` - Get user profile

### Polls
- `GET /polls` - Get all polls
- `POST /polls` - Create new poll (admin only)
- `GET /polls/:id` - Get poll details
- `PUT /polls/:id` - Update poll (admin only)
- `DELETE /polls/:id` - Delete poll (admin only)
- `POST /polls/:id/vote` - Cast vote
- `GET /polls/:id/results` - Get poll results

## AI Assistance

This project was developed with significant assistance from ChatGPT, which contributed to various aspects of the development process:

### Code Generation
- **Backend Architecture**: ChatGPT helped design the NestJS application structure, including modules, controllers, services, and DTOs following best practices
- **Frontend Components**: Generated React components with TypeScript interfaces, hooks, and modern patterns
- **Database Schema**: Assisted in designing TypeORM entities and relationships for polls, users, and votes
- **Authentication System**: Provided JWT-based authentication implementation with Passport.js integration

### Debugging and Problem Solving
- **TypeScript Issues**: Resolved complex type definitions and generic constraints
- **Database Relations**: Fixed TypeORM relationship configurations and query optimization
- **React State Management**: Debugged React Query integration and state synchronization issues
- **CORS and API Integration**: Resolved cross-origin requests and API endpoint connectivity

### Documentation and Best Practices
- **Code Comments**: Generated comprehensive inline documentation and JSDoc comments
- **Testing Strategies**: Provided Jest test cases and testing patterns for both unit and integration tests
- **Error Handling**: Implemented robust error handling patterns across frontend and backend
- **Security Practices**: Ensured proper input validation, password hashing, and JWT security

### Development Speed and Quality Impact
- **Rapid Prototyping**: Accelerated initial development by 60-70% through code scaffolding and boilerplate generation
- **Code Quality**: Improved code consistency and adherence to TypeScript and React best practices
- **Learning Acceleration**: Provided explanations of complex concepts like TypeORM decorators, NestJS guards, and React Query patterns
- **Documentation Quality**: Enhanced project documentation with comprehensive setup instructions and feature descriptions

The AI assistance was particularly valuable in:
1. **Reducing Development Time**: Complex features that would typically take days were implemented in hours
2. **Code Quality Assurance**: Consistent coding patterns and proper error handling throughout the application
3. **Learning Enhancement**: Understanding of advanced TypeScript patterns and modern React development
4. **Problem Resolution**: Quick identification and resolution of bugs and configuration issues

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the UNLICENSED License - see the package.json file for details.

## Support

For support and questions, please open an issue in the repository or contact the development team.
