import { prisma } from '../../config/database';
import { TaskEntity } from '../../core/entities/task.entity';
import { PaginationUtil, PaginatedResult } from '../../utils/pagination.util';
import { Task as PrismaTask } from '@prisma/client';

export interface TaskFilters {
  search?: string;
  isDone?: boolean;
  priority?: string;
  userId?: string;
  isDeleted?: boolean;
}

export interface TaskPaginationOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export class TaskRepository {
  async findAll(
    filters: TaskFilters,
    pagination: TaskPaginationOptions
  ): Promise<PaginatedResult<TaskEntity>> {
    // TODO New added normalized
    const { page, limit, sortBy, sortOrder } = PaginationUtil.normalize(pagination);
    const where = this.buildWhereClause(filters);

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        skip: PaginationUtil.calculateSkip(page, limit),
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      // prisma.task.findMany({
      //   where,
      //   skip: PaginationUtil.calculateSkip(pagination.page, pagination.limit),
      //   take: pagination.limit,
      //   orderBy: { [pagination.sortBy]: pagination.sortOrder },
      // }),
      prisma.task.count({ where }),
    ]);

    return PaginationUtil.createResult(
      tasks.map(this.toDomain),
      pagination.page,
      pagination.limit,
      total
    );
  }

  async findById(id: string): Promise<TaskEntity | null> {
    const task = await prisma.task.findUnique({
      where: { id },
    });

    if (!task) {
      return null;
    }

    return this.toDomain(task);
  }

  async findByUserId(userId: string): Promise<TaskEntity[]> {
    const tasks = await prisma.task.findMany({
      where: {
        userId,
        isDeleted: false,
      },
      orderBy: { createdAt: 'desc' },
    });

    return tasks.map(this.toDomain);
  }

  async create(data: {
    title: string;
    description?: string;
    priority: string;
    dueDate?: Date;
    userId: string;
  }): Promise<TaskEntity> {
    const task = await prisma.task.create({
      data,
    });

    return this.toDomain(task);
  }

  async update(
    id: string,
    data: {
      title?: string;
      description?: string;
      priority?: string;
      dueDate?: Date;
      isDone?: boolean;
    }
  ): Promise<TaskEntity> {
    const task = await prisma.task.update({
      where: { id },
      data,
    });

    return this.toDomain(task);
  }

  async markAsComplete(id: string): Promise<TaskEntity> {
    const task = await prisma.task.update({
      where: { id },
      data: { isDone: true },
    });

    return this.toDomain(task);
  }

  async softDelete(id: string): Promise<void> {
    await prisma.task.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });
  }

  async hardDelete(id: string): Promise<void> {
    await prisma.task.delete({
      where: { id },
    });
  }

  async countByUserId(userId: string): Promise<number> {
    return prisma.task.count({
      where: {
        userId,
        isDeleted: false,
      },
    });
  }

  async countCompletedByUserId(userId: string): Promise<number> {
    return prisma.task.count({
      where: {
        userId,
        isDone: true,
        isDeleted: false,
      },
    });
  }

  private buildWhereClause(filters: TaskFilters): any {
    const where: any = {};

    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.isDone !== undefined) {
      where.isDone = filters.isDone;
    }

    if (filters.priority) {
      where.priority = filters.priority;
    }

    if (filters.userId) {
      where.userId = filters.userId;
    }

    where.isDeleted = filters.isDeleted ?? false;

    return where;
  }

  private toDomain(prismaTask: PrismaTask): TaskEntity {
    return new TaskEntity({
      id: prismaTask.id,
      title: prismaTask.title,
      description: prismaTask.description,
      isDone: prismaTask.isDone,
      priority: prismaTask.priority,
      dueDate: prismaTask.dueDate,
      userId: prismaTask.userId,
      isDeleted: prismaTask.isDeleted,
      deletedAt: prismaTask.deletedAt,
      createdAt: prismaTask.createdAt,
      updatedAt: prismaTask.updatedAt,
    });
  }
}
