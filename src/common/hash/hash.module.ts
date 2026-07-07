import { Module } from '@nestjs/common';
import { BcryptHashService } from './bcrypthash.service';

@Module({
  providers: [
    BcryptHashService,
    {
      provide: 'HashService',
      useExisting: BcryptHashService,
    },
  ],
  exports: ['HashService'],
})
export class HashModule {}
