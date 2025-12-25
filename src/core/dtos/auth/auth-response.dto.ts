import { UserEntity } from '../../entities/user.entity';

export interface AuthResponseDto {
  user: ReturnType<UserEntity['toJSON']>;
  accessToken: string;
  refreshToken: string;
}
