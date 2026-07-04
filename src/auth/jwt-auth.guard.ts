import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import type { User } from '@prisma/client';
import { AUTH_COOKIE } from '../constants';
import type { IUserRepository } from '../user/user.repository.interface';

type CookieRequest = Omit<Request, 'cookies'> & {
  cookies?: Partial<Record<string, string>>;
  user?: User;
};

type AuthTokenPayload = {
  sub: string;
  email: string;
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    @Inject('UserRepository')
    private readonly userRepository: IUserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<CookieRequest>();
    const token = request.cookies?.[AUTH_COOKIE.ACCESS_TOKEN];

    if (!token) {
      throw new UnauthorizedException('Access token not found');
    }

    try {
      const payload = await this.jwtService.verifyAsync<AuthTokenPayload>(
        token,
        {
          secret:
            process.env.JWT_ACCESS_SECRET ?? 'pdf-extractor-access-secret',
        },
      );

      const user = await this.userRepository.findByEmail(payload.email);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      request.user = user;
    } catch {
      throw new UnauthorizedException('Invalid access token');
    }

    return true;
  }
}
