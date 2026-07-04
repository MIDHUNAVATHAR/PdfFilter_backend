import { PrismaService } from '../prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { IUserRepository } from './user.repository.interface';
import { CreateUserDto } from './dtos/createUserDto';
import { SignupDto } from '../auth/dtos/SignupDto';

@Injectable()
export class UserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findByVerifiedEmail(email: string): Promise<User | null> {
    return this.prisma.user.findFirst({ where: { email, isVerified: true } });
  }

  create(data: CreateUserDto): Promise<User> {
    return this.prisma.user.create({ data });
  }
  update(data: SignupDto): Promise<User> {
    return this.prisma.user.update({
      where: {
        email: data.email,
      },
      data: {
        fullName: data.fullName,
        password: data.password,
      },
    });
  }
  async markIsVerified(email: string): Promise<void> {
    await this.prisma.user.update({
      where: {
        email,
      },
      data: {
        isVerified: true,
      },
    });
  }

  async updatePassword(email: string, password: string): Promise<void> {
    await this.prisma.user.update({
      where: {
        email,
      },
      data: {
        password,
      },
    });
  }
}
