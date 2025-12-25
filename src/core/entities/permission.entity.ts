export class PermissionEntity {
  id: string;
  resource: string;
  action: string;
  description?: string | null;
  createdAt: Date;

  constructor(data: Partial<PermissionEntity>) {
    Object.assign(this, data);
  }

  get fullPermission(): string {
    return `${this.resource}:${this.action}`;
  }

  toJSON() {
    return {
      id: this.id,
      resource: this.resource,
      action: this.action,
      fullPermission: this.fullPermission,
      description: this.description,
      createdAt: this.createdAt,
    };
  }
}
