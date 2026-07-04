import { User } from '@prisma/client';
import { BaseRepository } from '../common/baserepo/base.repository';
import { SignupDto as CreateUserDto } from '../auth/dtos/SignupDto';

export interface IUserRepository extends BaseRepository<
  User,
  CreateUserDto,
  CreateUserDto
> {
  findByEmail(email: string): Promise<User | null>;
  findByVerifiedEmail(email: string): Promise<User | null>;
  markIsVerified(email: string): Promise<void>;
  updatePassword(email: string, password: string): Promise<void>;
}
