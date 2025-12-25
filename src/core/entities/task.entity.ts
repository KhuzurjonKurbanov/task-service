export class TaskEntity {
  id: string;
  title: string;
  description?: string | null;
  isDone: boolean;
  priority: string;
  dueDate?: Date | null;
  userId: string;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<TaskEntity>) {
    Object.assign(this, data);
  }

  get isOverdue(): boolean {
    if (!this.dueDate || this.isDone) {
      return false;
    }
    return new Date() > this.dueDate;
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      isDone: this.isDone,
      priority: this.priority,
      dueDate: this.dueDate,
      userId: this.userId,
      isOverdue: this.isOverdue,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
