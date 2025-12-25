import { prisma } from '../../config/database';
import { RegisterDto } from '../../core/dtos/auth/register.dto';
import { LoginDto } from '../../core/dtos/auth/login.dto';
import { AuthResponseDto } from '../../core/dtos/auth/auth-response.dto';
import { UserEntity } from '../../core/entities/user.entity';
import { PasswordUtil } from '../../utils/password.util';
import { JwtUtil } from '../../utils/jwt.util';
import { UnauthorizedError, ConflictError, NotFoundError } from '../../utils/errors';
import { jwtConfig } from '../../config/jwt';

export class AuthService {
  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existingUser = await prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictError('Email already registered');
    }

    const hashedPassword = await PasswordUtil.hash(dto.password);

    const defaultRole = await prisma.role.findUnique({
      where: { name: 'user' },
    });

    if (!defaultRole) {
      throw new Error('Default role not found. Please run database seed.');
    }

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: dto.email,
          password: hashedPassword,
          firstName: dto.firstName,
          lastName: dto.lastName,
        },
      });

      await tx.userRole.create({
        data: {
          userId: newUser.id,
          roleId: defaultRole.id,
        },
      });

      return newUser;
    });

    const userEntity = new UserEntity(user);

    return this.generateAuthResponse(userEntity, ['user'], ['task:create', 'task:read:own', 'task:update:own', 'task:delete:own']);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('Account is inactive');
    }

    if (user.isDeleted) {
      throw new UnauthorizedError('Account has been deleted');
    }

    const isPasswordValid = await PasswordUtil.compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const roles = user.userRoles.map((ur) => ur.role.name);
    const permissions = user.userRoles.flatMap((ur) =>
      ur.role.permissions.map((rp) => `${rp.permission.resource}:${rp.permission.action}`)
    );

    const uniquePermissions = Array.from(new Set(permissions));

    const userEntity = new UserEntity(user);

    return this.generateAuthResponse(userEntity, roles, uniquePermissions);
  }

  async refreshToken(refreshToken: string): Promise<AuthResponseDto> {
    const payload = JwtUtil.verifyRefreshToken(refreshToken);

    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: {
        user: {
          include: {
            userRoles: {
              include: {
                role: {
                  include: {
                    permissions: {
                      include: {
                        permission: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!storedToken) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    if (storedToken.expiresAt < new Date()) {
      await prisma.refreshToken.delete({ where: { id: storedToken.id } });
      throw new UnauthorizedError('Refresh token expired');
    }

    if (!storedToken.user.isActive || storedToken.user.isDeleted) {
      throw new UnauthorizedError('Account is not accessible');
    }

    await prisma.refreshToken.delete({ where: { id: storedToken.id } });

    const roles = storedToken.user.userRoles.map((ur) => ur.role.name);
    const permissions = storedToken.user.userRoles.flatMap((ur) =>
      ur.role.permissions.map((rp) => `${rp.permission.resource}:${rp.permission.action}`)
    );

    const uniquePermissions = Array.from(new Set(permissions));

    const userEntity = new UserEntity(storedToken.user);

    return this.generateAuthResponse(userEntity, roles, uniquePermissions);
  }

  async logout(refreshToken: string): Promise<void> {
    await prisma.refreshToken.deleteMany({
      where: { token: refreshToken },
    });
  }

  async getProfile(userId: string): Promise<UserEntity> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.isDeleted) {
      throw new NotFoundError('User not found');
    }

    return new UserEntity(user);
  }

  private async generateAuthResponse(
    user: UserEntity,
    roles: string[],
    permissions: string[]
  ): Promise<AuthResponseDto> {
    const accessToken = JwtUtil.generateAccessToken({
      userId: user.id,
      email: user.email,
      roles,
      permissions,
    });

    const refreshToken = JwtUtil.generateRefreshToken({
      userId: user.id,
    });

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: JwtUtil.getTokenExpiryDate(jwtConfig.refreshExpiresIn),
      },
    });

    return {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    };
  }
}
