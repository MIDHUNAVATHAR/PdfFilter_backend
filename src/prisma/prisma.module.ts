import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/*
using @Global , we don't have to import prisma module into every feature module 
*/
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
