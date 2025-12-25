# Node.js + Prisma + TypeScript REST API

A production-ready REST API built with Express, TypeScript, Prisma ORM, featuring JWT authentication and role-based access control (RBAC).

## Features

- 🔐 **JWT Authentication** - Access and refresh tokens
- 👥 **Role-Based Access Control (RBAC)** - Flexible permission system
- 🏗️ **Clean Architecture** - Repository pattern with clear layer separation
- ✅ **Input Validation** - Zod schemas for all endpoints
- 📄 **Pagination** - Built-in pagination support with metadata
- 🗑️ **Soft Delete** - Soft delete for Users and Tasks
- 🔄 **Transaction Support** - Database transactions where needed
- 🛡️ **Type Safety** - Full TypeScript coverage
- 📝 **Business Rules** - Real-world business logic implementation

## Tech Stack

- **Runtime**: Node.js
- **Language**: TypeScript
- **Web Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Validation**: Zod
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcrypt

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd 01node-prisma-tasks
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and configure:
   - `DATABASE_URL` - PostgreSQL connection string
   - `JWT_SECRET` - Secret for access tokens (min 32 chars)
   - `REFRESH_TOKEN_SECRET` - Secret for refresh tokens (min 32 chars)

4. **Run database migrations**
   ```bash
   npm run db:migrate
   ```

5. **Seed the database**
   ```bash
   npm run db:seed
   ```

6. **Start development server**
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3000`

## Test Credentials

After seeding, you can use these credentials:

- **Admin**: `admin@example.com` / `Password123!`
- **Manager**: `manager@example.com` / `Password123!`
- **User**: `user@example.com` / `Password123!`

## API Endpoints

### Authentication

- `POST /auth/register` - Register new user
- `POST /auth/login` - Login
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` - Logout
- `GET /auth/me` - Get current user profile

### Users

- `GET /users` - List users (paginated)
- `GET /users/:id` - Get user by ID
- `POST /users` - Create user
- `PUT /users/:id` - Update user
- `DELETE /users/:id` - Delete user (soft delete)

### Tasks

- `GET /tasks` - List tasks (paginated)
- `GET /tasks/:id` - Get task by ID
- `GET /tasks/stats` - Get task statistics
- `POST /tasks` - Create task
- `PUT /tasks/:id` - Update task
- `PATCH /tasks/:id/complete` - Mark task as complete
- `DELETE /tasks/:id` - Delete task (soft delete)

## Project Structure

```
src/
├── config/                 # Configuration files
├── core/                   # Domain layer
│   ├── entities/           # Domain models
│   ├── dtos/               # Data Transfer Objects
│   └── interfaces/         # Shared interfaces
├── modules/                # Feature modules
│   ├── auth/               # Authentication
│   ├── user/               # User management
│   └── task/               # Task management
├── middleware/             # Express middleware
├── utils/                  # Utility functions
├── app.ts                  # Express app
└── server.ts               # Server entry point
```

## Architecture

This project follows clean architecture principles with clear separation of concerns:

- **Controllers**: Handle HTTP requests/responses
- **Services**: Business logic
- **Repositories**: Database access
- **DTOs**: Input validation and type safety
- **Entities**: Domain models

See [CLAUDE.md](CLAUDE.md) for detailed architecture documentation.

## Development

### Available Scripts

```bash
npm run dev            # Start development server
npm run build          # Build for production
npm start              # Start production server

npm run db:migrate     # Run migrations
npm run db:seed        # Seed database
npm run db:studio      # Open Prisma Studio
npm run db:reset       # Reset database
```

### Database Commands

```bash
npm run db:generate    # Generate Prisma client
npm run db:push        # Push schema changes (dev only)
```

## Business Rules

### Task Management

- Users can have a maximum of 5 active tasks
- Completed tasks cannot be deleted
- Tasks can only be marked complete once
- Users can only access their own tasks (unless they have admin permissions)

### User Management

- Email must be unique
- Passwords must be at least 8 characters with uppercase, lowercase, and numbers
- Users are soft-deleted, not hard-deleted
- Inactive or deleted users cannot login

## Role-Based Access Control

### Default Roles

- **User**: Basic permissions (manage own tasks and profile)
- **Manager**: Extended read permissions (view all users and tasks)
- **Admin**: Full system access

### Permission Format

Permissions follow the format `resource:action:scope`:

- `task:create` - Create tasks
- `task:read:own` - Read own tasks
- `task:read:all` - Read all tasks
- `user:update` - Update own profile
- `user:update:all` - Update any user
- `*:*` - Admin wildcard (all permissions)

## Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "code": "NOT_FOUND",
  "message": "User not found",
  "details": {}
}
```

Common status codes:
- `400` - Bad Request / Validation Error
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict
- `500` - Internal Server Error

## Example Usage

### Register

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "password": "Password123!",
    "firstName": "John",
    "lastName": "Doe"
  }'
```

### Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "password": "Password123!"
  }'
```

### Create Task

```bash
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "title": "Complete project documentation",
    "description": "Write comprehensive API docs",
    "priority": "high",
    "dueDate": "2025-12-31"
  }'
```

### Get Tasks (with pagination)

```bash
curl -X GET "http://localhost:3000/tasks?page=1&limit=10&sortBy=createdAt&sortOrder=desc" \
  -H "Authorization: Bearer <access_token>"
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
