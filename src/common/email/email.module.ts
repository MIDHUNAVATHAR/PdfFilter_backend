import { Module } from '@nestjs/common';
import { BrevoEmailService } from './brevo.email.service';

@Module({
  providers: [
    BrevoEmailService,
    {
      provide: 'EmailService',
      useExisting: BrevoEmailService,
    },
  ],
  exports: ['EmailService'],
})
export class EmailModule {}
