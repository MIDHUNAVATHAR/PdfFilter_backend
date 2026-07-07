import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PdfController } from './pdf.controller';
import { PdfService } from './pdf.service';
import { UserModule } from '../user/user.module';

@Module({
  imports: [UserModule, JwtModule],
  controllers: [PdfController],
  providers: [
    PdfService,
    {
      provide: 'PdfService',
      useExisting: PdfService,
    },
  ],
  exports: ['PdfService'],
})
export class PdfModule {}
