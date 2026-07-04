import { IOtpRepository } from './otp.repository.interface';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OtpRepository implements IOtpRepository {
  constructor(private readonly _prisma: PrismaService) {}

  async upsert(email: string, otp: string, expiresAt: Date): Promise<void> {
    await this._prisma.otp.upsert({
      where: {
        email,
      },
      update: {
        otp,
        expiresAt,
      },
      create: {
        email,
        otp,
        expiresAt,
      },
    });
  }

  async delete(email: string): Promise<void> {
    await this._prisma.otp.deleteMany({
      where: {
        email,
      },
    });
  }

  async findValidOtp(email: string) {
    return await this._prisma.otp.findFirst({
      where: {
        email,
        expiresAt: { gt: new Date() },
      },
      select: {
        email: true,
        otp: true,
      },
    });
  }
}
