import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { IHashService } from './hash.service.interface';

@Injectable()
export class BcryptHashService implements IHashService {
  async hash(data: string): Promise<string> {
    return bcrypt.hash(data, 10);
  }
  async compare(data: string, hash: string): Promise<boolean> {
    return bcrypt.compare(data, hash);
  }
}
