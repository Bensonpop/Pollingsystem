# 🗳️ Polling System (NestJS + PostgreSQL)

A production-ready polling system API built with NestJS and PostgreSQL, featuring JWT authentication, role-based access control, and comprehensive poll management capabilities. Users can create public or private polls, vote on active polls, and view real-time results with built-in security guards and business rule enforcement.

## ✨ Features

### Authentication & Authorization
- **User Registration & Login** - Secure JWT-based authentication with bcrypt password hashing
- **Role-Based Access Control** - Two roles (Admin/User) with different permission levels
- **JWT Token Management** - 1-hour token expiry with secure validation

### Poll Management (Admin Only)
- **Create Polls** - Create public or private polls with multiple options
- **Edit Polls** - Update poll details and options (only for active polls)
- **Delete Polls** - Remove polls and associated data
- **My Polls** - View all polls created by the logged-in admin
- **Private Poll Invitations** - Invite specific users to private polls

### Voting System (All Users)
- **View Active Polls** - List all accessible polls (public + invited private polls)
- **Cast Votes** - Vote on poll options with duplicate prevention
- **One Vote Per User** - Enforced at database and guard level
- **Real-Time Vote Counts** - View current vote statistics

### Poll Features
- **Public & Private Polls** - Control poll visibility and access
- **Poll Expiry** - Maximum 2-hour duration with automatic expiry enforcement
- **Results Visibility** - View results after poll expires or after voting
- **Vote Analytics** - See vote counts and percentages for each option

### Security & Validation
- **JwtAuthGuard** - Protects all routes requiring authentication
- **RolesGuard** - Enforces role-based permissions
- **PollAccessGuard** - Controls access to private polls
- **PollExpiryGuard** - Prevents voting/editing on expired polls
- **VoteGuard** - Prevents duplicate voting
- **DTO Validation** - Input validation with class-validator

## 🛠️ Tech Stack

- **Framework**: [NestJS](https://nestjs.com/) 11.x - Progressive Node.js framework
- **Language**: [TypeScript](https://www.typescriptlang.org/) 5.x - Type-safe JavaScript
- **Database**: [PostgreSQL](https://www.postgresql.org/) - Relational database
- **ORM**: [TypeORM](https://typeorm.io/) 0.3.x - Database abstraction layer
- **Authentication**: [Passport JWT](http://www.passportjs.org/) - JWT strategy for authentication
- **Validation**: [class-validator](https://github.com/typestack/class-validator) & [class-transformer](https://github.com/typestack/class-transformer) - DTO validation
- **Password Hashing**: [bcrypt](https://www.npmjs.com/package/bcrypt) - Secure password hashing
- **Configuration**: [@nestjs/config](https://docs.nestjs.com/techniques/configuration) - Environment variable management
- **Docker**: Optional containerization support

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **PostgreSQL** (v12 or higher) - [Download](https://www.postgresql.org/download/)
- **npm** or **yarn** - Package manager
- **Git** - Version control (optional)

## ⚙️ Installation & Setup

### Option 1: Local Setup

#### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/backend-polling-system.git
cd backend-polling-system
```

#### 2. Install Dependencies
```bash
npm install
```

#### 3. Configure Environment Variables
Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Edit the `.env` file with your configuration:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=polling_db

# Application Configuration
PORT=3000
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=1h
```

#### 4. Create PostgreSQL Database
```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE polling_db;

# Exit psql
\q
```

#### 5. Run the Application
```bash
# Development mode (with hot reload)
npm run start:dev

# Production build
npm run build
npm run start:prod
```

The API will be available at **`http://localhost:3000`**

---

### Option 2: Docker Setup (Optional)

#### 1. Using Docker Compose
```bash
# Build and start containers
docker-compose up -d

# View logs
docker-compose logs -f

# Stop containers
docker-compose down
```

#### 2. Manual Docker Build
```bash
# Build image
docker build -t polling-system .

# Run container
docker run -p 3000:3000 --env-file .env polling-system
```

## 🔐 Environment Variables

The following environment variables are required in your `.env` file:

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `DB_HOST` | PostgreSQL host address | `localhost` | ✅ |
| `DB_PORT` | PostgreSQL port | `5432` | ✅ |
| `DB_USERNAME` | Database username | `postgres` | ✅ |
| `DB_PASSWORD` | Database password | - | ✅ |
| `DB_DATABASE` | Database name | `polling_db` | ✅ |
| `PORT` | Application port | `3000` | ❌ |
| `NODE_ENV` | Environment mode | `development` | ❌ |
| `JWT_SECRET` | Secret key for JWT signing | - | ✅ |
| `JWT_EXPIRES_IN` | JWT token expiration time | `1h` | ❌ |

**⚠️ Security Note:** Never commit your `.env` file to version control. Use `.env.example` as a template.

---

## 🧪 Testing the API

### Quick Test with cURL

#### 1. Register an Admin User
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@test.com",
    "password": "admin123",
    "role": "admin"
  }'
```

#### 2. Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@test.com",
    "password": "admin123"
  }'
```

**Response:** Copy the `access_token` from the response.

#### 3. Create a Poll
```bash
curl -X POST http://localhost:3000/polls \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Favorite Framework?",
    "description": "Vote for your favorite",
    "isPublic": true,
    "expiresInMinutes": 60,
    "options": [
      {"text": "NestJS"},
      {"text": "Express"},
      {"text": "Fastify"}
    ]
  }'
```

### Using REST Client (VS Code)
Open the `test-api.http` file in VS Code with the [REST Client extension](https://marketplace.visualstudio.com/items?itemName=humao.rest-client) and execute requests directly.

## 📖 API Endpoints

### Authentication (No Auth Required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/auth/register` | Register new user (admin/user) |
| `POST` | `/auth/login` | Login and receive JWT token |

### Admin Routes (Requires: JWT + Admin Role)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/polls` | Create new poll with options |
| `PUT` | `/polls/:id` | Update poll (only active polls) |
| `DELETE` | `/polls/:id` | Delete poll |
| `GET` | `/polls/my` | Get all polls created by admin |

### User Routes (Requires: JWT Authentication)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/polls` | List all active accessible polls |
| `GET` | `/polls/:id` | View poll details with vote counts |
| `POST` | `/polls/:id/vote` | Cast vote on a poll option |
| `GET` | `/polls/:id/results` | View poll results (if expired or voted) |

For detailed API documentation with request/response examples, see the included documentation files.

## 🔒 Security Features

1. **JWT Authentication** - All routes protected with JWT tokens
2. **Role-Based Access** - Admin and User roles with different permissions
3. **Password Hashing** - bcrypt with salt rounds for secure password storage
4. **Input Validation** - DTO validation on all inputs using class-validator
5. **SQL Injection Protection** - TypeORM parameterized queries prevent SQL injection
6. **Private Poll Access** - Invitation-based access control for private polls
7. **Guard Composition** - Multiple security layers (Auth → Role → Access → Business Rules)

---

## 🎯 Business Rules

- ✅ **Admin Privileges** - Only Admins can create, edit, and delete polls
- ✅ **Poll Duration** - Maximum poll expiry: 2 hours (120 minutes)
- ✅ **Minimum Options** - At least 2 options required per poll
- ✅ **Vote Uniqueness** - One vote per user per poll (enforced by VoteGuard)
- ✅ **Expiry Enforcement** - No voting or editing after poll expires
- ✅ **Private Poll Access** - Only invited users can access/vote on private polls
- ✅ **Results Visibility** - Results visible after poll expires OR if user has voted
- ✅ **Creator Ownership** - Only poll creator can edit/delete their polls

---

## 🤖 AI-Assisted Development

This project was developed with the assistance of **AI tools** to enhance development speed and code quality:

### AI Tools Used
- **ChatGPT (OpenAI)** - Used for code generation, architecture design, and documentation
- **GitHub Copilot** - Code completion and suggestions during development

### How AI Was Utilized
1. **Entity & DTO Generation** - AI assisted in scaffolding TypeORM entities (Poll, PollOption, Vote, PrivatePollAccess) and DTOs with proper validation decorators
2. **Service Layer Logic** - AI helped generate boilerplate code for CRUD operations and complex business logic in PollsService
3. **Guard Implementation** - AI assisted in creating custom guards (PollAccessGuard, PollExpiryGuard, VoteGuard) with proper error handling
4. **Controller Endpoints** - AI helped structure RESTful endpoints with proper HTTP methods and status codes
5. **Documentation** - AI generated comprehensive API documentation, setup guides, and code comments
6. **Architecture Design** - AI provided guidance on NestJS best practices, module organization, and security patterns

### Human Oversight
- ✅ **All AI-generated code was thoroughly reviewed** for correctness, security, and adherence to best practices
- ✅ **Business logic was validated** to ensure all requirements were properly implemented
- ✅ **Security measures were verified** including authentication, authorization, and input validation
- ✅ **Code was tested** to ensure functionality and edge cases were handled correctly
- ✅ **Architecture decisions were refined** based on project-specific requirements

### Transparency Statement
While AI tools significantly accelerated the development process, all code has been manually reviewed, tested, and refined to ensure production-ready quality. The use of AI tools allowed for faster scaffolding and boilerplate generation, enabling more focus on business logic and architecture design.

## 📁 Project Structure

```
backend-polling-system/
│
├── src/
│   ├── auth/                           # Authentication Module
│   │   ├── decorators/
│   │   │   ├── current-user.decorator.ts    # Extract user from request
│   │   │   └── roles.decorator.ts           # Role metadata decorator
│   │   ├── dto/
│   │   │   ├── create-auth.dto.ts           # Registration & login DTOs
│   │   │   └── update-auth.dto.ts
│   │   ├── entities/
│   │   │   └── auth.entity.ts               # User entity
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts            # JWT authentication guard
│   │   │   └── roles.guard.ts               # Role-based authorization guard
│   │   ├── strategies/
│   │   │   └── jwt.strategy.ts              # Passport JWT strategy
│   │   ├── auth.controller.ts               # Auth endpoints
│   │   ├── auth.service.ts                  # Auth business logic
│   │   └── auth.module.ts
│   │
│   ├── polls/                          # Polls Module
│   │   ├── dto/
│   │   │   ├── create-poll.dto.ts           # Poll creation DTO
│   │   │   ├── update-poll.dto.ts           # Poll update DTO
│   │   │   └── vote.dto.ts                  # Vote DTO
│   │   ├── entities/
│   │   │   ├── poll.entity.ts               # Poll entity
│   │   │   ├── poll-option.entity.ts        # Poll option entity
│   │   │   ├── vote.entity.ts               # Vote entity
│   │   │   └── private-poll-access.entity.ts # Access control entity
│   │   ├── guards/
│   │   │   ├── poll-access.guard.ts         # Private poll access guard
│   │   │   ├── poll-expiry.guard.ts         # Poll expiry guard
│   │   │   └── vote.guard.ts                # Duplicate vote guard
│   │   ├── polls.controller.ts              # Poll endpoints
│   │   ├── polls.service.ts                 # Poll business logic
│   │   └── polls.module.ts
│   │
│   ├── app.module.ts                   # Root module
│   ├── app.controller.ts
│   ├── app.service.ts
│   └── main.ts                         # Application entry point
│
├── test/                               # Test files
├── .env.example                        # Environment variables template
├── .gitignore
├── nest-cli.json
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🗄️ Database Schema

### Tables
| Table | Description |
|-------|-------------|
| `users` | User accounts with roles (admin/user) |
| `polls` | Poll records with title, description, expiry |
| `poll_options` | Poll choices/options |
| `votes` | User votes on poll options |
| `private_poll_access` | Access control for private polls |

### Entity Relationships
```
User (1) ──────< (N) Poll (createdBy)
Poll (1) ──────< (N) PollOption (cascade delete)
PollOption (1) ──────< (N) Vote
User (1) ──────< (N) Vote
Poll (1) ──────< (N) PrivatePollAccess
User (1) ──────< (N) PrivatePollAccess
```

---

## 🚀 Available Scripts

```bash
# Install dependencies
npm install

# Development mode (with hot reload)
npm run start:dev

# Production build
npm run build
npm run start:prod

# Run tests
npm run test              # Unit tests
npm run test:e2e          # End-to-end tests
npm run test:cov          # Test coverage

# Code quality
npm run format            # Format code with Prettier
npm run lint              # Lint code with ESLint
```

## 🚢 Deployment

### Production Checklist
Before deploying to production, ensure you:

- [ ] Set `NODE_ENV=production` in your environment
- [ ] Use a strong, unique `JWT_SECRET`
- [ ] Disable TypeORM `synchronize` and use migrations
- [ ] Set up proper database backups
- [ ] Configure CORS for your frontend domain
- [ ] Set up SSL/TLS certificates
- [ ] Enable rate limiting
- [ ] Set up logging and monitoring
- [ ] Use environment-specific configuration files

### Deployment Options

#### Option 1: Traditional Hosting (VPS, EC2, etc.)
```bash
# Build the application
npm run build

# Start with PM2
npm install -g pm2
pm2 start dist/main.js --name polling-system

# Or use Docker
docker build -t polling-system .
docker run -d -p 3000:3000 --env-file .env polling-system
```

#### Option 2: Platform as a Service (Heroku, Railway, Render)
Most PaaS platforms will automatically detect and build your NestJS application. Ensure your `package.json` has the correct start script.

#### Option 3: Serverless (AWS Lambda, Google Cloud Functions)
Consider using the [NestJS Serverless](https://docs.nestjs.com/faq/serverless) adapter for serverless deployments.

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Please ensure your code follows the existing style and includes appropriate tests.

---

## 📝 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2025 Benson Benny

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 📞 Support & Contact

- **Issues**: Report bugs or request features via [GitHub Issues](https://github.com/bensonbenny/backend-polling-system/issues)
- **Documentation**: Check the included documentation files for detailed guides
- **NestJS Docs**: [https://docs.nestjs.com](https://docs.nestjs.com)

---

## 🙏 Acknowledgments

- Built with [NestJS](https://nestjs.com/) - A progressive Node.js framework
- Database powered by [PostgreSQL](https://www.postgresql.org/)
- ORM by [TypeORM](https://typeorm.io/)
- Authentication with [Passport](http://www.passportjs.org/)
- AI assistance from [OpenAI ChatGPT](https://openai.com/chatgpt)

---

<p align="center">
  Made with ❤️ using NestJS and AI assistance
</p>
