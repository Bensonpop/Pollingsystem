# PollingApp Frontend

A modern, dynamic polling system built with React, TypeScript, TailwindCSS, and React Query.

## 🚀 Features

- **Authentication**: JWT-based login and registration with role-based access control
- **Poll Management**: Create, view, vote, and manage polls
- **Real-time Updates**: React Query for efficient data fetching and caching
- **Role-Based Access**:
  - **Admin**: Create, edit, delete polls, view all polls
  - **User**: View and vote on accessible polls
- **Public & Private Polls**: Control poll visibility and access
- **Responsive Design**: Beautiful UI with TailwindCSS
- **Vote Results**: Real-time vote counting with percentage visualization

## 📦 Tech Stack

- **React 19** - UI framework
- **TypeScript** - Type safety
- **TailwindCSS** - Styling
- **React Query** - Data fetching and caching
- **React Router** - Routing
- **Axios** - HTTP client
- **Vite** - Build tool

## 🛠️ Setup

### Prerequisites

- Node.js 18+ installed
- Backend server running at `http://localhost:3000`

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

## 🔧 Environment Variables

Create a `.env` file in the root directory:

```env
VITE_API_BASE_URL=http://localhost:3000
```

## 📁 Project Structure

```
src/
├── components/          # Reusable components
│   ├── CreatePollModal.tsx
│   ├── PollCard.tsx
│   └── ProtectedRoute.tsx
├── pages/              # Page components
│   ├── Login.tsx
│   ├── Register.tsx
│   ├── PollsDashboard.tsx
│   └── PollDetails.tsx
├── services/           # API services
│   ├── auth.service.ts
│   └── poll.service.ts
├── context/            # React context
│   └── AuthContext.tsx
├── config/             # Configuration
│   └── api.config.ts
├── lib/                # Utilities
│   └── axios.ts
└── App.tsx             # Main app component
```

## 🔐 Authentication

The app uses JWT tokens stored in localStorage. Protected routes automatically redirect to login if not authenticated.

### User Roles

- **Admin**: Full access to create, edit, delete polls
- **User**: Can view and vote on accessible polls

## 🎯 API Integration

All API calls are made through Axios with automatic token injection. The base URL is configured via environment variables.

### Key Endpoints

- `POST /auth/login` - User login
- `POST /auth/register` - User registration
- `GET /auth/users` - Get all users (for invitations)
- `GET /polls` - Get all accessible polls
- `POST /polls` - Create new poll (admin only)
- `GET /polls/:id` - Get poll details
- `POST /polls/:id/vote` - Cast vote
- `GET /polls/:id/results` - Get poll results
- `DELETE /polls/:id` - Delete poll (admin only)

## 🎨 UI Components

- **Login/Register Pages**: Clean authentication forms
- **Poll Dashboard**: Grid view of active and expired polls
- **Create Poll Modal**: Dynamic form with options management
- **Poll Details**: Voting interface with real-time results
- **Poll Card**: Compact poll preview with status indicators

## 🚀 Build for Production

```bash
npm run build
```

The production build will be in the `dist/` directory.
