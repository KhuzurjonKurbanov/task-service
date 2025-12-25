# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Production-ready REST API built with Express, TypeScript, Prisma ORM, JWT authentication, and role-based access control (RBAC). Database: PostgreSQL.

## Development Commands

### Setup
```bash
npm install                    # Install dependencies
cp .env.example .env           # Create environment file (configure DATABASE_URL and secrets)
npm run db:migrate             # Run database migrations
npm run db:seed                # Seed database with roles, permissions, and sample data
npm run dev                    # Start development server
```

### Database Operations
```bash
npm run db:generate            # Generate Prisma client
npm run db:migrate             # Create and apply migrations (dev)
npm run db:migrate:prod        # Apply migrations (production)
npm run db:push                # Push schema without migration (dev only)
npm run db:seed                # Seed database
npm run db:studio              # Open Prisma Studio GUI
npm run db:reset               # Reset database (WARNING: deletes all data)
```

### Development
```bash
npm run dev                    # Start development server with hot-reload
npm run build                  # Build for production
npm start                      # Start production server
```

### Test Credentials (after seeding)
- Admin: `admin@example.com` / `Password123!`
- Manager: `manager@example.com` / `Password123!`
- User: `user@example.com` / `Password123!`

## Architecture

### Folder Structure

```
src/
├── config/                    # Configuration
│   ├── database.ts            # Prisma client singleton
│   ├── env.ts                 # Environment validation (Zod)
│   └── jwt.ts                 # JWT configuration
│
├── core/                      # Domain layer
│   ├── entities/              # Domain models with business logic
│   │   ├── user.entity.ts
│   │   ├── task.entity.ts
│   │   └── ...
│   ├── dtos/                  # Data Transfer Objects (Zod schemas)
│   │   ├── auth/
│   │   ├── user/
│   │   └── task/
│   └── interfaces/            # Shared interfaces
│       └── auth-user.interface.ts
│
├── modules/                   # Feature modules
│   ├── auth/                  # Authentication module
│   ├── user/                  # User management
│   └── task/                  # Task management
│
├── middleware/                # Express middleware
│   ├── auth.middleware.ts     # JWT verification
│   ├── permission.middleware.ts # Permission checking
│   ├── validate.middleware.ts # Zod validation
│   └── error-handler.middleware.ts
│
├── utils/                     # Utility functions
│   ├── errors/                # Custom error classes
│   ├── password.util.ts       # bcrypt hashing
│   ├── jwt.util.ts            # JWT generation/verification
│   └── pagination.util.ts     # Pagination helpers
│
├── app.ts                     # Express app setup
└── server.ts                  # Server entry point
```

### Layer Separation

**Critical Rule**: Each layer must remain independent:

1. **Controllers** (HTTP Layer)
   - Handle HTTP requests/responses only
   - NO business logic
   - NO direct database access
   - Can use: Request, Response, NextFunction

2. **Services** (Business Layer)
   - Business logic and validation
   - Orchestrate repository calls
   - Work with Entities (domain models)
   - NO Express types (Request, Response)
   - NO Prisma types exposed to controllers

3. **Repositories** (Data Layer)
   - Direct database access only
   - CRUD operations, filtering, pagination
   - Convert Prisma models to Entities
   - NO business logic

4. **DTOs** (Transfer Layer)
   - Input validation with Zod
   - Request/Response shapes
   - Type inference for TypeScript

5. **Entities** (Domain Layer)
   - Domain models with business methods
   - Independent of database structure

### Module Pattern

Each module follows the repository pattern:

```
src/modules/{module}/
├── {module}.repository.ts     # Database access layer
├── {module}.service.ts        # Business logic layer
├── {module}.controller.ts     # HTTP layer
└── {module}.routes.ts         # Route definitions
```

**Data Flow**: Request → Middleware → Route → Controller → Service → Repository → Database

## Authentication & Authorization

### Authentication (JWT)

The API uses JWT-based authentication with access and refresh tokens:

- **Access Token**: Short-lived (15min), sent with each request in `Authorization: Bearer <token>`
- **Refresh Token**: Long-lived (7 days), used to obtain new access tokens

**Endpoints**:
- `POST /auth/register` - Register new user (assigns "user" role by default)
- `POST /auth/login` - Login (returns access + refresh tokens)
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` - Invalidate refresh token
- `GET /auth/me` - Get current user profile (requires authentication)

### Authorization (RBAC)

Permission format: `resource:action` (e.g., `task:create`, `user:read:all`)

**Default Roles**:
- **user**: Basic permissions (manage own tasks and profile)
- **manager**: Extended read permissions (view all users/tasks)
- **admin**: Full system access (wildcard `*:*` permission)

**Middleware Usage**:
```typescript
// Require authentication
router.get('/protected', authenticate, handler);

// Require specific permission
router.get('/users', authenticate, requirePermission('user:read:all'), handler);

// Require specific role
router.delete('/users/:id', authenticate, requireAnyRole('admin'), handler);
```

**Service-Level Access Control**:
Services check ownership and permissions via `hasAllAccess` parameter:
```typescript
async findById(id: string, requestingUserId: string, hasAllAccess: boolean): Promise<TaskEntity> {
  const task = await this.taskRepository.findById(id);

  if (!hasAllAccess && task.userId !== requestingUserId) {
    throw new ForbiddenError('Access denied');
  }

  return task;
}
```

## Database Schema

Key models in [prisma/schema.prisma](prisma/schema.prisma):

- **User**: Authentication, profile, soft delete support
- **Role**: Role definitions (user, manager, admin)
- **Permission**: Granular permissions (resource:action format)
- **UserRole**: Many-to-many user-role mapping
- **RolePermission**: Many-to-many role-permission mapping
- **Task**: User tasks with priority, due dates, soft delete
- **RefreshToken**: Refresh token management

**Soft Delete**: Users and Tasks support soft delete (`isDeleted`, `deletedAt` fields)

## DTOs and Validation

All request validation uses Zod schemas in `src/core/dtos/`:

```typescript
// src/core/dtos/task/create-task.dto.ts
export const createTaskSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(255),
    description: z.string().max(1000).optional(),
    priority: z.enum(['low', 'medium', 'high']).default('medium'),
    dueDate: z.coerce.date().optional(),
  }),
});

export type CreateTaskDto = z.infer<typeof createTaskSchema>['body'];
```

**Zod Best Practices** (Zod 4.x compatible):
- Use `.coerce` for type conversion (e.g., `z.coerce.number()`)
- Use `.transform()` for custom transformations
- Use `.default()` for default values
- Infer types with `z.infer<typeof schema>`

## Repository Pattern

Repositories handle all database operations:

```typescript
// src/modules/user/user.repository.ts
export class UserRepository {
  async findAll(filters: UserFilters, pagination: PaginationOptions): Promise<PaginatedResult<UserEntity>> {
    const where = this.buildWhereClause(filters);

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: PaginationUtil.calculateSkip(pagination.page, pagination.limit),
        take: pagination.limit,
        orderBy: { [pagination.sortBy]: pagination.sortOrder },
      }),
      prisma.user.count({ where }),
    ]);

    return PaginationUtil.createResult(
      users.map(this.toDomain),
      pagination.page,
      pagination.limit,
      total
    );
  }

  private toDomain(prismaUser: PrismaUser): UserEntity {
    return new UserEntity({ /* map fields */ });
  }
}
```

**Key Features**:
- Pagination with skip/take
- Dynamic filtering with `buildWhereClause`
- Soft delete support
- Transaction support with `prisma.$transaction`
- Converts Prisma models to Entities via `toDomain()`

## Error Handling

**Error Classes** in `src/utils/errors/`:
- `AppError`: Base error class
- `UnauthorizedError`: 401
- `ForbiddenError`: 403
- `NotFoundError`: 404
- `ConflictError`: 409
- `ValidationError`: 400
- `BadRequestError`: 400

**Usage**:
```typescript
if (!user) {
  throw new NotFoundError('User not found');
}

if (user.email !== newEmail && await this.findByEmail(newEmail)) {
  throw new ConflictError('Email already in use');
}
```

**Global Error Handler** (in [src/middleware/error-handler.middleware.ts](src/middleware/error-handler.middleware.ts)):
- Catches all errors
- Maps Prisma errors to appropriate HTTP codes
- Returns consistent error response format

## Environment Variables

Required variables (see [.env.example](.env.example)):

```bash
NODE_ENV=development
PORT=3000
DATABASE_URL="postgresql://..."
JWT_SECRET="minimum-32-characters"
JWT_EXPIRES_IN="15m"
REFRESH_TOKEN_SECRET="minimum-32-characters"
REFRESH_TOKEN_EXPIRES_IN="7d"
BCRYPT_SALT_ROUNDS=10
```

**Validation**: Environment variables are validated at startup using Zod in [src/config/env.ts](src/config/env.ts)

## Business Rules

### Task Module
- **Task Limit**: Users can have maximum 5 active (not completed) tasks
- **Delete Rule**: Completed tasks cannot be deleted
- **Completion**: Tasks can only be marked complete once (idempotent)
- **Ownership**: Users can only access their own tasks (unless they have `task:read:all` permission)

### User Module
- **Email Uniqueness**: Enforced at both application and database level
- **Soft Delete**: Users are soft-deleted, not hard-deleted
- **Password**: Min 8 characters, must contain uppercase, lowercase, and number

## Adding New Features

### Adding a New Module

1. **Create Repository**:
   ```typescript
   export class FooRepository {
     async findById(id: string): Promise<FooEntity | null> { /* ... */ }
     private toDomain(prismaFoo: PrismaFoo): FooEntity { /* ... */ }
   }
   ```

2. **Create Service**:
   ```typescript
   export class FooService {
     private fooRepository: FooRepository;

     async findById(id: string): Promise<FooEntity> {
       const foo = await this.fooRepository.findById(id);
       if (!foo) throw new NotFoundError('Foo not found');
       return foo;
     }
   }
   ```

3. **Create Controller**:
   ```typescript
   const fooService = new FooService();

   export const getFoo = async (req: Request, res: Response, next: NextFunction) => {
     try {
       const foo = await fooService.findById(req.params.id);
       res.json({ success: true, data: foo.toJSON() });
     } catch (error) {
       next(error);
     }
   };
   ```

4. **Create Routes**:
   ```typescript
   router.get('/:id', authenticate, requirePermission('foo:read'), getFoo);
   ```

5. **Register in app.ts**:
   ```typescript
   app.use('/foos', fooRoutes);
   ```

### Adding New Permissions

1. Update [prisma/seed.ts](prisma/seed.ts) with new permission
2. Run `npm run db:seed` to update database
3. Use in middleware: `requirePermission('resource:action')`

## API Response Format

**Success Response**:
```json
{
  "success": true,
  "data": { /* ... */ },
  "meta": { /* pagination info */ }
}
```

**Error Response**:
```json
{
  "success": false,
  "code": "NOT_FOUND",
  "message": "User not found",
  "details": { /* optional */ }
}
```

## Common Patterns

### Pagination
```typescript
const result = await service.findAll(queryDto);
// result.data: Array of entities
// result.meta: { page, limit, total, totalPages, hasNextPage, hasPreviousPage }
```

### Entity to JSON
```typescript
const user = await userService.findById(id);
res.json({ success: true, data: user.toJSON() });
```

### Permission Checking in Controller
```typescript
const hasAllAccess = req.user!.permissions.includes('task:read:all');
const task = await taskService.findById(id, req.user!.id, hasAllAccess);
```

### Transaction Example
```typescript
return prisma.$transaction(async (tx) => {
  const user = await tx.user.create({ data: userData });
  await tx.userRole.create({ data: { userId: user.id, roleId } });
  return user;
});
```

## Testing the API

Use the seeded credentials or register a new user:

```bash
# Register
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Password123!","firstName":"Test"}'

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Password123!"}'

# Use access token for authenticated requests
curl -X GET http://localhost:3000/auth/me \
  -H "Authorization: Bearer <access_token>"
```
