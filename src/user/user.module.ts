import { Module } from '@nestjs/common';
import { UserRepository } from './user.repository';

@Module({
  providers: [
    UserRepository,
    {
      provide: 'UserRepository',
      useExisting: UserRepository,
    },
  ],
  exports: ['UserRepository'],
})
export class UserModule {}
