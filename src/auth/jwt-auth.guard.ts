import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AUTH_COOKIE } from '../constants';
import type { IUserRepository } from '../user/user.repository.interface';
import { CookieRequest, AuthTokenPayload } from './types/jwt-auth.guard.types';
import { ERROR_MESSAGE } from '../constants';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly _jwtService: JwtService,
    @Inject('UserRepository')
    private readonly _userRepository: IUserRepository,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<CookieRequest>();
    const token = request.cookies?.[AUTH_COOKIE.ACCESS_TOKEN];

    if (!token) {
      throw new UnauthorizedException(ERROR_MESSAGE.ACCESS_TOKEN_NOT_FOUND);
    }

    try {
      const payload = await this._jwtService.verifyAsync<AuthTokenPayload>(
        token,
        {
          secret:
            process.env.JWT_ACCESS_SECRET ?? 'pdf-extractor-access-secret',
        },
      );

      const user = await this._userRepository.findByEmail(payload.email);
      if (!user) {
        throw new UnauthorizedException(ERROR_MESSAGE.USER_NOT_FOUND);
      }

      request.user = user;
    } catch {
      throw new UnauthorizedException(ERROR_MESSAGE.INVALID_ACCESS_TOKEN);
    }

    return true;
  }
}
