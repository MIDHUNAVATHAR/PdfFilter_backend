import { Module } from '@nestjs/common';
import { BrevoEmailService } from './brevo.email.service';

@Module({
  providers: [
    {
      provide: 'EmailService',
      useClass: BrevoEmailService,
    },
  ],
  exports: ['EmailService'],
})
export class EmailModule {}
