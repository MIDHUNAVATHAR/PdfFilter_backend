import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import type { User } from '@prisma/client';
import { JwtAuthGuard } from './jwt-auth.guard';
import { AuthService } from './auth.service';
import {
  AUTH_COOKIE,
  COOKIE_MAX_AGE,
  RESPONSE_MESSAGE,
  RESPONSE_STATUS,
} from '../constants';
import {
  ForgotPasswordDto,
  LoginDto,
  ResendOtpDto,
  ResetPasswordDto,
  SignupDto,
  VerifyForgotPasswordDto,
  VerifySignupDto,
} from './dtos/SignupDto';

const isProduction = process.env.NODE_ENV === 'production';

const authCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: isProduction ? 'none' : 'lax',
  secure: isProduction,
  path: '/',
};

type CookieRequest = Omit<Request, 'cookies'> & {
  cookies?: Partial<Record<string, string>>;
};

type AuthenticatedRequest = Request & {
  user: User;
};

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  async signup(@Body() signupDto: SignupDto) {
    const result = await this.authService.signup(signupDto);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.SIGNUP_INITIATE,
      data: result,
    };
  }

  @Post('verify-signup')
  @HttpCode(HttpStatus.OK)
  async verifySignup(@Body() verifySignupDto: VerifySignupDto) {
    const result = await this.authService.verifySignup(verifySignupDto);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.SIGNUP_VERIFY_SUCCESS,
      data: result,
    };
  }

  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  async resendOtp(@Body() resendOtpDto: ResendOtpDto) {
    const result = await this.authService.resendOtp(resendOtpDto);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.OTP_RESEND_SUCCESS,
      data: result,
    };
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    const result = await this.authService.forgotPassword(forgotPasswordDto);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.FORGOT_PASSWORD_OTP_SENT,
      data: result,
    };
  }

  @Post('verify-forgot-password')
  @HttpCode(HttpStatus.OK)
  async verifyForgotPassword(
    @Body() verifyForgotPasswordDto: VerifyForgotPasswordDto,
  ) {
    const result = await this.authService.verifyForgotPassword(
      verifyForgotPasswordDto,
    );
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.FORGOT_PASSWORD_VERIFY_SUCCESS,
      data: result,
    };
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    const result = await this.authService.resetPassword(resetPasswordDto);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.PASSWORD_RESET_SUCCESS,
      data: result,
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(loginDto);
    const refreshTokenMaxAge = loginDto.remember_me
      ? COOKIE_MAX_AGE.REFRESH_TOKEN.REMEMBER_ME
      : COOKIE_MAX_AGE.REFRESH_TOKEN.DEFAULT;

    response.cookie(AUTH_COOKIE.ACCESS_TOKEN, result.accessToken, {
      ...authCookieOptions,
      maxAge: COOKIE_MAX_AGE.ACCESS_TOKEN,
    });
    response.cookie(AUTH_COOKIE.REFRESH_TOKEN, result.refreshToken, {
      ...authCookieOptions,
      maxAge: refreshTokenMaxAge,
    });

    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.LOGIN_SUCCESS,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie(AUTH_COOKIE.ACCESS_TOKEN, authCookieOptions);
    response.clearCookie(AUTH_COOKIE.REFRESH_TOKEN, authCookieOptions);

    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.LOGOUT_SUCCESS,
    };
  }

  @Get('verify')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  verify(@Req() request: AuthenticatedRequest) {
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: 'Token is valid',
      data: {
        user: request.user,
      },
    };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: CookieRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshToken = request.cookies?.[AUTH_COOKIE.REFRESH_TOKEN];
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token not found');
    }

    const result = await this.authService.refresh(refreshToken);

    response.cookie(AUTH_COOKIE.ACCESS_TOKEN, result.accessToken, {
      ...authCookieOptions,
      maxAge: COOKIE_MAX_AGE.ACCESS_TOKEN,
    });

    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: 'Token refreshed successfully',
    };
  }
}
