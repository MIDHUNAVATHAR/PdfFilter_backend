import { OtpRepository } from './otp.repository';
import { Module } from '@nestjs/common';

@Module({
  providers: [
    OtpRepository,
    {
      provide: 'OtpRepository',
      useClass: OtpRepository,
    },
  ],
  exports: ['OtpRepository'],
})
export class OtpModule {}
