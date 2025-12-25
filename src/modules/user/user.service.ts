import { UserRepository, UserFilters, UserPaginationOptions } from './user.repository';
import { CreateUserDto } from '../../core/dtos/user/create-user.dto';
import { UpdateUserDto } from '../../core/dtos/user/update-user.dto';
import { UserQueryDto } from '../../core/dtos/user/user-query.dto';
import { UserEntity } from '../../core/entities/user.entity';
import { PaginatedResult } from '../../utils/pagination.util';
import { PasswordUtil } from '../../utils/password.util';
import { ConflictError, NotFoundError, ForbiddenError } from '../../utils/errors';

export class UserService {
  private userRepository: UserRepository;

  constructor() {
    this.userRepository = new UserRepository();
  }

  async create(dto: CreateUserDto): Promise<UserEntity> {
    const existingUser = await this.userRepository.findByEmail(dto.email);

    if (existingUser) {
      throw new ConflictError('Email already in use');
    }

    const hashedPassword = await PasswordUtil.hash(dto.password);

    const user = await this.userRepository.createWithRole(
      {
        email: dto.email,
        password: hashedPassword,
        firstName: dto.firstName,
        lastName: dto.lastName,
      },
      ['user']
    );

    return user;
  }

  async findAll(queryDto: UserQueryDto): Promise<PaginatedResult<UserEntity>> {
    const filters: UserFilters = {
      search: queryDto.search,
      isActive: queryDto.isActive,
      isDeleted: false,
    };

    const pagination: UserPaginationOptions = {
      page: queryDto.page,
      limit: queryDto.limit,
      sortBy: queryDto.sortBy,
      sortOrder: queryDto.sortOrder,
    };

    return this.userRepository.findAll(filters, pagination);
  }

  async findById(id: string): Promise<UserEntity> {
    const user = await this.userRepository.findById(id);

    if (!user || user.isDeleted) {
      throw new NotFoundError('User not found');
    }

    return user;
  }

  async update(id: string, dto: UpdateUserDto, requestingUserId: string): Promise<UserEntity> {
    const user = await this.userRepository.findById(id);

    if (!user) {
      throw new NotFoundError('User not found');
    }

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

    if (user.isDeleted) {
      throw new ForbiddenError('User already deleted');
    }

    await this.userRepository.softDelete(id);
  }
}
