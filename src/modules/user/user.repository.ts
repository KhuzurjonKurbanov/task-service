import { prisma } from '../../config/database';
import { UserEntity } from '../../core/entities/user.entity';
import { PaginationUtil, PaginatedResult } from '../../utils/pagination.util';
import { User as PrismaUser } from '@prisma/client';

export interface UserFilters {
  search?: string;
  isActive?: boolean;
  isDeleted?: boolean;
}

export interface UserPaginationOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export class UserRepository {
  async findAll(
    filters: UserFilters,
    pagination: UserPaginationOptions
  ): Promise<PaginatedResult<UserEntity>> {
    const where = this.buildWhereClause(filters);
    const { page, limit, sortBy, sortOrder } = PaginationUtil.normalize(pagination);
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: PaginationUtil.calculateSkip(page, limit),
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      // prisma.user.findMany({
      //   where,
      //   skip: PaginationUtil.calculateSkip(pagination.page, pagination.limit),
      //   take: pagination.limit,
      //   orderBy: { [pagination.sortBy]: pagination.sortOrder },
      // }),
      prisma.user.count({ where }),
    ]);

    return PaginationUtil.createResult(
      users.map(this.toDomain),
      page,
      limit,
      total
    );
  }

  async findById(id: string): Promise<UserEntity | null> {
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return null;
    }

    return this.toDomain(user);
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return null;
    }

    return this.toDomain(user);
  }

  async create(data: {
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
  }): Promise<UserEntity> {
    const user = await prisma.user.create({
      data,
    });

    return this.toDomain(user);
  }

  async createWithRole(
    data: {
      email: string;
      password: string;
      firstName?: string;
      lastName?: string;
    },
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

      if (roles.length > 0) {
        await tx.userRole.createMany({
          data: roles.map((role) => ({
            userId: user.id,
            roleId: role.id,
          })),
        });
      }

      return this.toDomain(user);
    });
  }

  async update(
    id: string,
    data: {
      email?: string;
      firstName?: string;
      lastName?: string;
      isActive?: boolean;
    }
  ): Promise<UserEntity> {
    const user = await prisma.user.update({
      where: { id },
      data,
    });

    return this.toDomain(user);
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

  async hardDelete(id: string): Promise<void> {
    await prisma.user.delete({
      where: { id },
    });
  }

  private buildWhereClause(filters: UserFilters): any {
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
      isDeleted: prismaUser.isDeleted,
      deletedAt: prismaUser.deletedAt,
      createdAt: prismaUser.createdAt,
      updatedAt: prismaUser.updatedAt,
    });
  }
}
