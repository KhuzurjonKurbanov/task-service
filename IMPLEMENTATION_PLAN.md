# Implementation Plan: Production-Ready Backend Refactoring

## Executive Summary

This document outlines a comprehensive refactoring plan to transform the current basic Express/Prisma API into a production-ready backend service with proper architecture, authentication, authorization, and best practices.

---

## 1. New Folder Structure

```
src/
├── config/
│   ├── database.ts          # Prisma client configuration
│   ├── env.ts               # Environment variables validation
│   └── jwt.ts               # JWT configuration
│
├── core/
│   ├── entities/            # Domain models (business logic representation)
│   │   ├── user.entity.ts
│   │   ├── task.entity.ts
│   │   ├── role.entity.ts
│   │   └── permission.entity.ts
│   │
│   ├── dtos/                # Data Transfer Objects
│   │   ├── auth/
│   │   │   ├── login.dto.ts
│   │   │   ├── register.dto.ts
│   │   │   └── auth-response.dto.ts
│   │   ├── user/
│   │   │   ├── create-user.dto.ts
│   │   │   ├── update-user.dto.ts
│   │   │   ├── user-response.dto.ts
│   │   │   └── user-query.dto.ts
│   │   └── task/
│   │       ├── create-task.dto.ts
│   │       ├── update-task.dto.ts
│   │       ├── task-response.dto.ts
│   │       └── task-query.dto.ts
│   │
│   └── interfaces/          # Common interfaces
│       ├── paginated-response.interface.ts
│       ├── repository.interface.ts
│       └── auth-user.interface.ts
│
├── modules/
│   ├── auth/
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.routes.ts
│   │   └── strategies/
│   │       └── jwt.strategy.ts
│   │
│   ├── user/
│   │   ├── user.controller.ts
│   │   ├── user.service.ts
│   │   ├── user.repository.ts
│   │   └── user.routes.ts
│   │
│   ├── task/
│   │   ├── task.controller.ts
│   │   ├── task.service.ts
│   │   ├── task.repository.ts
│   │   └── task.routes.ts
│   │
│   └── role/
│       ├── role.controller.ts
│       ├── role.service.ts
│       ├── role.repository.ts
│       └── role.routes.ts
│
├── middleware/
│   ├── auth.middleware.ts       # JWT verification
│   ├── permission.middleware.ts # Permission checking
│   ├── validate.middleware.ts   # Zod validation
│   └── error-handler.middleware.ts
│
├── utils/
│   ├── errors/
│   │   ├── app-error.ts
│   │   ├── auth-error.ts
│   │   └── validation-error.ts
│   ├── password.util.ts         # bcrypt hashing
│   ├── jwt.util.ts              # JWT generation/verification
│   └── pagination.util.ts       # Pagination helpers
│
├── app.ts                       # Express app setup
└── server.ts                    # Server entry point
```

---

## 2. Database Schema Enhancements

### New Prisma Schema

```prisma
model User {
  id            String         @id @default(uuid())
  email         String         @unique
  password      String
  firstName     String?
  lastName      String?
  isActive      Boolean        @default(true)
  isDeleted     Boolean        @default(false)  // Soft delete
  deletedAt     DateTime?
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt

  tasks         Task[]
  userRoles     UserRole[]
  refreshTokens RefreshToken[]
}

model Role {
  id          String       @id @default(uuid())
  name        String       @unique  // e.g., "admin", "user", "manager"
  description String?
  isActive    Boolean      @default(true)
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt

  userRoles   UserRole[]
  permissions RolePermission[]
}

model Permission {
  id          String           @id @default(uuid())
  resource    String           // e.g., "user", "task"
  action      String           // e.g., "create", "read", "update", "delete"
  description String?
  createdAt   DateTime         @default(now())

  roles       RolePermission[]

  @@unique([resource, action])
}

model UserRole {
  id        String   @id @default(uuid())
  userId    String
  roleId    String
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  role Role @relation(fields: [roleId], references: [id], onDelete: Cascade)

  @@unique([userId, roleId])
}

model RolePermission {
  id           String   @id @default(uuid())
  roleId       String
  permissionId String
  createdAt    DateTime @default(now())

  role       Role       @relation(fields: [roleId], references: [id], onDelete: Cascade)
  permission Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)

  @@unique([roleId, permissionId])
}

model Task {
  id          String   @id @default(uuid())
  title       String
  description String?
  isDone      Boolean  @default(false)
  priority    String   @default("medium")  // low, medium, high
  dueDate     DateTime?
  userId      String
  isDeleted   Boolean  @default(false)  // Soft delete
  deletedAt   DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([isDone])
}

model RefreshToken {
  id        String   @id @default(uuid())
  token     String   @unique
  userId    String
  expiresAt DateTime
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

---

## 3. Authentication & Authorization Implementation

### 3.1 Authentication Flow

**JWT-based authentication with refresh tokens:**

1. **Registration**
   - User registers with email/password
   - Password is hashed with bcrypt (salt rounds: 10)
   - Default "user" role is assigned
   - Access token (15min) and refresh token (7 days) returned

2. **Login**
   - User provides email/password
   - Password verified with bcrypt
   - Access token and refresh token generated
   - Refresh token stored in database

3. **Token Refresh**
   - User sends refresh token
   - System validates and issues new access/refresh token pair
   - Old refresh token is invalidated

4. **Logout**
   - Refresh token removed from database

### 3.2 Authorization Strategy

**Role-Based Access Control (RBAC) with Permissions:**

```typescript
// Permission format: "resource:action"
// Examples:
// - "user:create"
// - "user:read"
// - "user:update"
// - "user:delete"
// - "task:create"
// - "task:read:own"    // Read only own tasks
// - "task:read:all"    // Read all tasks
// - "task:update:own"
// - "task:delete:own"
```

**Default Roles:**
- **User**: Can manage own profile and own tasks
- **Manager**: Can read all users and all tasks, manage own items
- **Admin**: Full system access

**Permission Middleware Usage:**
```typescript
router.get('/users',
  authenticate,
  requirePermission('user:read:all'),
  userController.findAll
);

router.put('/users/:id',
  authenticate,
  requirePermission('user:update'),
  userController.update
);
```

---

## 4. Layer Responsibilities

### 4.1 Controllers
- Handle HTTP requests/responses
- Validate request data (delegate to middleware)
- Call service methods
- Transform service results to HTTP responses
- **NO business logic**
- **NO database access**
- **NO dependency on Prisma types**

### 4.2 Services
- Contain business logic
- Orchestrate repository calls
- Handle transactions
- Validate business rules
- Work with Entities (domain models)
- **NO Express types (Request, Response)**
- **NO direct Prisma calls**

### 4.3 Repositories
- Direct database access layer
- CRUD operations
- Pagination, filtering, sorting
- Soft delete implementation
- Query building
- **NO business logic**
- Convert Prisma models to Entities

### 4.4 DTOs (Data Transfer Objects)
- Input validation (Zod schemas)
- API request/response shapes
- Immutable data structures
- Separate DTOs for requests and responses

### 4.5 Entities
- Domain models
- Business logic representation
- Rich domain methods if needed
- Independent of database structure
- Used between service and repository layers

---

## 5. Zod Schema Improvements

### Current Issues to Fix:
1. ~~Using deprecated APIs~~ (verify with Zod 4.x)
2. No reusable schema components
3. Missing advanced validations
4. No transformation logic

### New Approach:

```typescript
// src/core/dtos/user/user-query.dto.ts
import { z } from 'zod';

export const userQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().optional(),
    isActive: z.enum(['true', 'false']).transform(val => val === 'true').optional(),
    sortBy: z.enum(['createdAt', 'email', 'firstName']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  }),
});

export type UserQueryDto = z.infer<typeof userQuerySchema>['query'];

// src/core/dtos/user/create-user.dto.ts
export const createUserSchema = z.object({
  body: z.object({
    email: z.string().email().toLowerCase(),
    password: z.string().min(8).max(100)
      .regex(/[A-Z]/, 'Must contain uppercase letter')
      .regex(/[a-z]/, 'Must contain lowercase letter')
      .regex(/[0-9]/, 'Must contain number'),
    firstName: z.string().min(2).max(50).optional(),
    lastName: z.string().min(2).max(50).optional(),
  }),
});

export type CreateUserDto = z.infer<typeof createUserSchema>['body'];
```

---

## 6. Repository Pattern Implementation

### Example: User Repository

```typescript
// src/modules/user/user.repository.ts

export interface UserFilters {
  search?: string;
  isActive?: boolean;
  isDeleted?: boolean;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export class UserRepository {
  async findAll(
    filters: UserFilters,
    pagination: PaginationOptions
  ): Promise<PaginatedResult<UserEntity>> {
    const where = this.buildWhereClause(filters);

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
        orderBy: { [pagination.sortBy]: pagination.sortOrder },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      data: users.map(this.toDomain),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    };
  }

  async softDelete(id: string): Promise<void> {
    await prisma.user.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        isActive: false,
      },
    });
  }

  async createWithRole(
    data: CreateUserData,
    roleNames: string[]
  ): Promise<UserEntity> {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          password: data.password,
          firstName: data.firstName,
          lastName: data.lastName,
        },
      });

      const roles = await tx.role.findMany({
        where: { name: { in: roleNames } },
      });

      await tx.userRole.createMany({
        data: roles.map(role => ({
          userId: user.id,
          roleId: role.id,
        })),
      });

      return this.toDomain(user);
    });
  }

  private buildWhereClause(filters: UserFilters) {
    const where: any = {};

    if (filters.search) {
      where.OR = [
        { email: { contains: filters.search, mode: 'insensitive' } },
        { firstName: { contains: filters.search, mode: 'insensitive' } },
        { lastName: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    where.isDeleted = filters.isDeleted ?? false;

    return where;
  }

  private toDomain(prismaUser: PrismaUser): UserEntity {
    return new UserEntity({
      id: prismaUser.id,
      email: prismaUser.email,
      firstName: prismaUser.firstName,
      lastName: prismaUser.lastName,
      isActive: prismaUser.isActive,
      createdAt: prismaUser.createdAt,
      updatedAt: prismaUser.updatedAt,
    });
  }
}
```

---

## 7. Service Layer Enhancements

### Example: User Service

```typescript
// src/modules/user/user.service.ts

export class UserService {
  constructor(
    private userRepository: UserRepository,
    private roleRepository: RoleRepository
  ) {}

  async create(dto: CreateUserDto): Promise<UserEntity> {
    // Business rule: Check if email already exists
    const existingUser = await this.userRepository.findByEmail(dto.email);
    if (existingUser) {
      throw new ConflictError('Email already in use');
    }

    // Business logic: Hash password
    const hashedPassword = await hashPassword(dto.password);

    // Business rule: Assign default role
    const user = await this.userRepository.createWithRole(
      {
        ...dto,
        password: hashedPassword,
      },
      ['user'] // Default role
    );

    return user;
  }

  async findAll(queryDto: UserQueryDto): Promise<PaginatedResult<UserEntity>> {
    const filters: UserFilters = {
      search: queryDto.search,
      isActive: queryDto.isActive,
      isDeleted: false, // Never return deleted users
    };

    const pagination: PaginationOptions = {
      page: queryDto.page,
      limit: queryDto.limit,
      sortBy: queryDto.sortBy,
      sortOrder: queryDto.sortOrder,
    };

    return this.userRepository.findAll(filters, pagination);
  }

  async update(
    id: string,
    dto: UpdateUserDto,
    requestingUserId: string
  ): Promise<UserEntity> {
    // Business rule: Users can only update themselves unless admin
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Business rule: Cannot update deleted users
    if (user.isDeleted) {
      throw new ForbiddenError('Cannot update deleted user');
    }

    if (dto.email && dto.email !== user.email) {
      const existingUser = await this.userRepository.findByEmail(dto.email);
      if (existingUser) {
        throw new ConflictError('Email already in use');
      }
    }

    return this.userRepository.update(id, dto);
  }

  async delete(id: string): Promise<void> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Soft delete
    await this.userRepository.softDelete(id);
  }
}
```

---

## 8. Middleware Implementation

### 8.1 Authentication Middleware

```typescript
// src/middleware/auth.middleware.ts

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const token = extractTokenFromHeader(req);

  if (!token) {
    throw new UnauthorizedError('No token provided');
  }

  const payload = await verifyAccessToken(token);

  // Attach user info to request
  req.user = {
    id: payload.userId,
    email: payload.email,
    roles: payload.roles,
    permissions: payload.permissions,
  };

  next();
};
```

### 8.2 Permission Middleware

```typescript
// src/middleware/permission.middleware.ts

export const requirePermission = (requiredPermission: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;

    if (!user) {
      throw new UnauthorizedError('Not authenticated');
    }

    // Check if user has required permission
    const hasPermission = user.permissions.some(
      p => p === requiredPermission || p === '*' // Admin wildcard
    );

    if (!hasPermission) {
      throw new ForbiddenError('Insufficient permissions');
    }

    next();
  };
};

// For resource-specific permissions (e.g., update own tasks)
export const requireOwnershipOrPermission = (
  resourceKey: string,
  permission: string
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;
    const resourceId = req.params[resourceKey];

    // If user has global permission, allow
    if (user.permissions.includes(permission)) {
      return next();
    }

    // Otherwise, check ownership
    const resource = await getResourceById(resourceId);
    if (resource.userId !== user.id) {
      throw new ForbiddenError('Can only modify own resources');
    }

    next();
  };
};
```

---

## 9. Error Handling Improvements

### Error Class Hierarchy

```typescript
// src/utils/errors/app-error.ts
export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number,
    public code?: string,
    public details?: any
  ) {
    super(message);
  }
}

// src/utils/errors/auth-error.ts
export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

// src/utils/errors/validation-error.ts
export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT');
  }
}
```

---

## 10. Configuration Management

### Environment Variables

```typescript
// src/config/env.ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_SECRET: z.string().min(32),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().default(10),
});

export const env = envSchema.parse(process.env);
```

---

## 11. Implementation Steps

### Phase 1: Setup & Infrastructure
1. Create new folder structure
2. Update Prisma schema with new models
3. Create and run migrations
4. Setup environment configuration with Zod validation
5. Create base error classes
6. Implement database configuration

### Phase 2: Core Abstractions
1. Create Entity classes
2. Create DTO schemas with latest Zod patterns
3. Create interfaces (repository, pagination, etc.)
4. Implement utility functions (password, JWT, pagination)

### Phase 3: Authentication
1. Implement auth DTOs and entities
2. Create auth service (register, login, refresh, logout)
3. Implement JWT utilities
4. Create auth middleware
5. Create auth controller and routes

### Phase 4: Authorization
1. Seed default roles and permissions
2. Implement permission middleware
3. Update user service to handle roles
4. Create role management endpoints (admin only)

### Phase 5: Refactor User Module
1. Create user repository with pagination, filtering, soft delete
2. Refactor user service with business logic
3. Update user controller (remove business logic)
4. Update user routes with authentication and permissions
5. Update user DTOs

### Phase 6: Refactor Task Module
1. Create task repository with advanced queries
2. Refactor task service
3. Update task controller
4. Update task routes with ownership checks
5. Update task DTOs

### Phase 7: Testing & Seeding
1. Create database seed script with:
   - Default roles (user, manager, admin)
   - Default permissions
   - Sample users with different roles
2. Test all endpoints
3. Update CLAUDE.md with new patterns

---

## 12. API Endpoint Examples

### Authentication Endpoints
```
POST   /auth/register        - Register new user
POST   /auth/login           - Login
POST   /auth/refresh         - Refresh access token
POST   /auth/logout          - Logout (invalidate refresh token)
GET    /auth/me              - Get current user profile
```

### User Endpoints (Protected)
```
GET    /users                - List users (paginated, filterable)
                               Requires: user:read:all
GET    /users/:id            - Get user by ID
                               Requires: user:read or own profile
PUT    /users/:id            - Update user
                               Requires: user:update or own profile
DELETE /users/:id            - Soft delete user
                               Requires: user:delete
```

### Task Endpoints (Protected)
```
GET    /tasks                - List tasks (paginated, filterable)
                               Returns own tasks or all if has permission
POST   /tasks                - Create task
                               Requires: task:create
GET    /tasks/:id            - Get task by ID
                               Requires: ownership or task:read:all
PUT    /tasks/:id            - Update task
                               Requires: ownership or task:update:all
PATCH  /tasks/:id/complete   - Mark task complete
DELETE /tasks/:id            - Delete task
                               Requires: ownership or task:delete:all
```

### Role Endpoints (Admin Only)
```
GET    /roles                - List roles
POST   /roles                - Create role
PUT    /roles/:id            - Update role
DELETE /roles/:id            - Delete role
POST   /roles/:id/permissions - Assign permissions to role
```

---

## 13. Testing Strategy (Future)

While not implemented in this phase, the architecture supports:
- Unit tests for services (mock repositories)
- Integration tests for repositories (test database)
- E2E tests for API endpoints
- Test database seeding

---

## 14. Success Criteria

- ✅ Clean separation of concerns (Controller → Service → Repository)
- ✅ No Express types in services
- ✅ No Prisma types in controllers
- ✅ JWT authentication working
- ✅ Role-based authorization working
- ✅ Permission-based access control working
- ✅ Pagination, filtering, sorting in repositories
- ✅ Soft delete implemented
- ✅ Transaction examples in repositories
- ✅ All Zod schemas using latest best practices
- ✅ Comprehensive error handling
- ✅ Environment validation
- ✅ Seed script for roles/permissions
- ✅ Production-ready code structure

---

## 15. Future Enhancements (Out of Scope)

- Rate limiting
- Request logging
- API documentation (Swagger/OpenAPI)
- Unit/Integration tests
- Docker containerization
- CI/CD pipeline
- Database query optimization
- Caching layer (Redis)
- File upload handling
- Email notifications
- Audit logging

---

**Ready for your confirmation to proceed with implementation!**
