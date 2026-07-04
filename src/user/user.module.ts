import { Module } from '@nestjs/common';
import { UserRepository } from './user.repository';

@Module({
  providers: [
    {
      provide: 'UserRepository',
      useClass: UserRepository,
    },
  ],
  exports: ['UserRepository'],
})
export class UserModule {}
