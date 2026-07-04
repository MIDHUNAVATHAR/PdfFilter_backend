import { Module } from '@nestjs/common';
import { BcryptHashService } from './bcrypthash.service';

@Module({
  providers: [
    {
      provide: 'HashService',
      useClass: BcryptHashService,
    },
  ],
  exports: ['HashService'],
})
export class HashModule {}
