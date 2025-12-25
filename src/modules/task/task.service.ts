import { TaskRepository, TaskFilters, TaskPaginationOptions } from './task.repository';
import { CreateTaskDto } from '../../core/dtos/task/create-task.dto';
import { UpdateTaskDto } from '../../core/dtos/task/update-task.dto';
import { TaskQueryDto } from '../../core/dtos/task/task-query.dto';
import { TaskEntity } from '../../core/entities/task.entity';
import { PaginatedResult } from '../../utils/pagination.util';
import { NotFoundError, ForbiddenError, BadRequestError } from '../../utils/errors';

const MAX_ACTIVE_TASKS = 5;

export class TaskService {
  private taskRepository: TaskRepository;

  constructor() {
    this.taskRepository = new TaskRepository();
  }

  async create(dto: CreateTaskDto, userId: string): Promise<TaskEntity> {
    const activeTasksCount = await this.taskRepository.countByUserId(userId);

    if (activeTasksCount >= MAX_ACTIVE_TASKS) {
      throw new BadRequestError(
        `Task limit reached (max ${MAX_ACTIVE_TASKS} active tasks)`
      );
    }

    const task = await this.taskRepository.create({
      title: dto.title,
      description: dto.description,
      priority: dto.priority,
      dueDate: dto.dueDate,
      userId,
    });

    return task;
  }

  async findAll(queryDto: TaskQueryDto, requestingUserId: string, hasAllAccess: boolean): Promise<PaginatedResult<TaskEntity>> {
    const filters: TaskFilters = {
      search: queryDto.search,
      isDone: queryDto.isDone,
      priority: queryDto.priority,
      userId: hasAllAccess ? queryDto.userId : requestingUserId,
      isDeleted: false,
    };

    const pagination: TaskPaginationOptions = {
      page: queryDto.page,
      limit: queryDto.limit,
      sortBy: queryDto.sortBy,
      sortOrder: queryDto.sortOrder,
    };

    return this.taskRepository.findAll(filters, pagination);
  }

  async findById(id: string, requestingUserId: string, hasAllAccess: boolean): Promise<TaskEntity> {
    const task = await this.taskRepository.findById(id);

    if (!task || task.isDeleted) {
      throw new NotFoundError('Task not found');
    }

    if (!hasAllAccess && task.userId !== requestingUserId) {
      throw new ForbiddenError('Access denied');
    }

    return task;
  }

  async update(
    id: string,
    dto: UpdateTaskDto,
    requestingUserId: string,
    hasAllAccess: boolean
  ): Promise<TaskEntity> {
    const task = await this.taskRepository.findById(id);

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    if (task.isDeleted) {
      throw new ForbiddenError('Cannot update deleted task');
    }

    if (!hasAllAccess && task.userId !== requestingUserId) {
      throw new ForbiddenError('Access denied');
    }

    return this.taskRepository.update(id, dto);
  }

  async complete(id: string, requestingUserId: string, hasAllAccess: boolean): Promise<TaskEntity> {
    const task = await this.taskRepository.findById(id);

    if (!task || task.isDeleted) {
      throw new NotFoundError('Task not found');
    }

    if (!hasAllAccess && task.userId !== requestingUserId) {
      throw new ForbiddenError('Access denied');
    }

    if (task.isDone) {
      throw new BadRequestError('Task already completed');
    }

    return this.taskRepository.markAsComplete(id);
  }

  async delete(id: string, requestingUserId: string, hasAllAccess: boolean): Promise<void> {
    const task = await this.taskRepository.findById(id);

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    if (task.isDeleted) {
      throw new ForbiddenError('Task already deleted');
    }

    if (!hasAllAccess && task.userId !== requestingUserId) {
      throw new ForbiddenError('Access denied');
    }

    if (task.isDone) {
      throw new BadRequestError('Completed tasks cannot be deleted');
    }

    await this.taskRepository.softDelete(id);
  }

  async getUserTaskStats(userId: string): Promise<{
    total: number;
    completed: number;
    pending: number;
  }> {
    const [total, completed] = await Promise.all([
      this.taskRepository.countByUserId(userId),
      this.taskRepository.countCompletedByUserId(userId),
    ]);

    return {
      total,
      completed,
      pending: total - completed,
    };
  }
}
