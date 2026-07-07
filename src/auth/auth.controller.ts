import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { CookieOptions, Response } from 'express';
import type {
  CookieRequest,
  AuthenticatedRequest,
} from './types/controller.types';
import { JwtAuthGuard } from './jwt-auth.guard';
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
} from './dtos/AuthDto';
import type { IAuthService } from './auth.service.interface';

const isProduction = process.env.NODE_ENV === 'production';

const authCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: isProduction ? 'none' : 'lax',
  secure: isProduction,
  path: '/',
};

/**
 * initiate signup , create user record in database with verified: false and send otp to user's email for verification
 */
@Controller('auth')
export class AuthController {
  constructor(
    @Inject('AuthService')
    private readonly _authService: IAuthService,
  ) {}

  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  async signup(@Body() signupDto: SignupDto) {
    const result = await this._authService.signup(signupDto);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.SIGNUP_INITIATE,
      data: result,
    };
  }

  /**
   * verify user's email with otp and mark verified:true
   */
  @Post('verify-signup')
  @HttpCode(HttpStatus.OK)
  async verifySignup(@Body() verifySignupDto: VerifySignupDto) {
    const result = await this._authService.verifySignup(verifySignupDto);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.SIGNUP_VERIFY_SUCCESS,
      data: result,
    };
  }

  /**
   * resend otp
   */
  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  async resendOtp(@Body() resendOtpDto: ResendOtpDto) {
    const result = await this._authService.resendOtp(resendOtpDto);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.OTP_RESEND_SUCCESS,
      data: result,
    };
  }

  /**
   * forgot password . send otp to user's email for confirm email before reseting otp
   */
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    const result = await this._authService.forgotPassword(forgotPasswordDto);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.FORGOT_PASSWORD_OTP_SENT,
      data: result,
    };
  }

  /***
   * verify the user with email otp
   */
  @Post('verify-forgot-password')
  @HttpCode(HttpStatus.OK)
  async verifyForgotPassword(
    @Body() verifyForgotPasswordDto: VerifyForgotPasswordDto,
  ) {
    const result = await this._authService.verifyForgotPassword(
      verifyForgotPasswordDto,
    );
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.FORGOT_PASSWORD_VERIFY_SUCCESS,
      data: result,
    };
  }

  /***
   * after verification user can able to create new password
   */
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    const result = await this._authService.resetPassword(resetPasswordDto);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.PASSWORD_RESET_SUCCESS,
      data: result,
    };
  }

  /***
   * login functionality
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this._authService.login(loginDto);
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

  /***
   * logout functionality
   */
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

  /***
   * initial time , app loads, app make a api call to this endpoint.  here we use jwtauthguard for check token exists  and valid . so we return a successresponse.
   */
  @Get('verify')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  verify(@Req() request: AuthenticatedRequest) {
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: 'Token is valid',
      data: {
        user: { emai: request.user.email, name: request.user.fullName },
      },
    };
  }

  /***
   * refresh endpoint for refresh accesstoken with refresh token
   */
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

    const result = await this._authService.refresh(refreshToken);

    response.cookie(AUTH_COOKIE.ACCESS_TOKEN, result.accessToken, {
      ...authCookieOptions,
      maxAge: COOKIE_MAX_AGE.ACCESS_TOKEN,
    });

    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.TOKEN_REFRESH_SUCCESS,
    };
  }
}
