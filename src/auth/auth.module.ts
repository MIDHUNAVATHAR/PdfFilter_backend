import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { UserModule } from '../user/user.module';
import { HashModule } from '../common/hash/hash.module';
import { EmailModule } from '../common/email/email.module';
import { OtpModule } from '../common/otp/otp.module';
import { AuthController } from './auth.controller';

@Module({
  imports: [UserModule, HashModule, EmailModule, OtpModule, JwtModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      provide: 'AuthService',
      useExisting: AuthService,
    },
  ],
  exports: [],
})
export class AuthModule {}
