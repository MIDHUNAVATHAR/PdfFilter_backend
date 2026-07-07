import { OtpRepository } from './otp.repository';
import { Module } from '@nestjs/common';

@Module({
  providers: [
    OtpRepository,
    {
      provide: 'OtpRepository',
      useExisting: OtpRepository,
    },
  ],
  exports: ['OtpRepository'],
})
export class OtpModule {}
