import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { IAuthService } from './auth.service.interface';
import {
  ForgotPasswordDto,
  LoginDto,
  ResendOtpDto,
  ResetPasswordDto,
  SignupDto,
  VerifyForgotPasswordDto,
  VerifySignupDto,
} from './dtos/AuthDto';
import type { IUserRepository } from '../user/user.repository.interface';
import type { IHashService } from '../common/hash/hash.service.interface';
import type { IEmailService } from '../common/email/email.service.interface';
import type { IOtpRepository } from '../common/otp/otp.repository.interface';
import { TOKEN_EXPIRY } from '../constants';
import type { LoginTokens, AuthTokenPayload } from './types/auth.service.types';
import { generateOtp } from './utilities/generateOtp';
import { ERROR_MESSAGE } from '../constants';

@Injectable()
export class AuthService implements IAuthService {
  constructor(
    @Inject('UserRepository')
    private readonly _userRepository: IUserRepository,

    @Inject('HashService')
    private readonly _hashService: IHashService,

    @Inject('EmailService')
    private readonly _emailService: IEmailService,

    @Inject('OtpRepository')
    private readonly _otpRepository: IOtpRepository,

    private readonly _jwtService: JwtService,
  ) {}

  async signup(signupDto: SignupDto): Promise<void> {
    /*
      check user have already a verified email 
     */
    const verifiedUser = await this._userRepository.findByVerifiedEmail(
      signupDto.email,
    );
    if (verifiedUser) {
      throw new ConflictException(ERROR_MESSAGE.EMAIL_ALREADY_VERIFIED);
    }

    /*
       hash the password
    */
    const hashedPassword = await this._hashService.hash(signupDto.password);
    const user = await this._userRepository.findByEmail(signupDto.email);
    if (user) {
      await this._userRepository.update({
        fullName: signupDto.fullName,
        email: signupDto.email,
        password: hashedPassword,
      });
    } else {
      /*
        store the user data 
      */
      await this._userRepository.create({
        fullName: signupDto.fullName,
        email: signupDto.email,
        password: hashedPassword,
      });
    }

    /*
    Generate Otp and send to user's email
   */
    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); //5 minutes

    await this._otpRepository.upsert(signupDto.email, otp, expiresAt);
    await this._emailService.sendOtp(signupDto.email, otp);
  }

  /*
  verify the signup user with email otp
  */
  async verifySignup(verifySignupDto: VerifySignupDto) {
    const otpRecord = await this._otpRepository.findValidOtp(
      verifySignupDto.email,
    );
    if (!otpRecord) {
      throw new BadRequestException(ERROR_MESSAGE.OTP_EXPIRED_NOT_FOUND);
    }
    if (otpRecord.otp !== verifySignupDto.otp) {
      throw new BadRequestException(ERROR_MESSAGE.INVALID_OTP);
    }
    await this._userRepository.markIsVerified(verifySignupDto.email);
  }

  /*
    resend otp the user's email
  */
  async resendOtp(resendOtpDto: ResendOtpDto): Promise<void> {
    const verifiedUser = await this._userRepository.findByVerifiedEmail(
      resendOtpDto.email,
    );
    if (verifiedUser) {
      throw new ConflictException(ERROR_MESSAGE.EMAIL_ALREADY_VERIFIED);
    }

    const user = await this._userRepository.findByEmail(resendOtpDto.email);
    if (!user) {
      throw new BadRequestException(ERROR_MESSAGE.USER_NOT_FOUND);
    }

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this._otpRepository.upsert(resendOtpDto.email, otp, expiresAt);
    await this._emailService.sendOtp(resendOtpDto.email, otp);
  }

  /*
    forgot password function. generate a otp and send to user entered email
  */
  async forgotPassword(forgotPasswordDto: ForgotPasswordDto): Promise<void> {
    const user = await this._userRepository.findByEmail(
      forgotPasswordDto.email,
    );

    if (!user) {
      return;
    }

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this._otpRepository.upsert(forgotPasswordDto.email, otp, expiresAt);
    await this._emailService.sendOtp(forgotPasswordDto.email, otp);
  }

  /*
    verify the user who initiate forgot password through email otp
  */
  async verifyForgotPassword(
    verifyForgotPasswordDto: VerifyForgotPasswordDto,
  ): Promise<void> {
    const otpRecord = await this._otpRepository.findValidOtp(
      verifyForgotPasswordDto.email,
    );
    if (!otpRecord) {
      throw new BadRequestException(ERROR_MESSAGE.OTP_EXPIRED_NOT_FOUND);
    }
    if (otpRecord.otp !== verifyForgotPasswordDto.otp) {
      throw new BadRequestException(ERROR_MESSAGE.INVALID_OTP);
    }

    await this._otpRepository.delete(verifyForgotPasswordDto.email);
  }

  /*
    reset the password of user after verified the email 
  */
  async resetPassword(resetPasswordDto: ResetPasswordDto): Promise<void> {
    const user = await this._userRepository.findByEmail(resetPasswordDto.email);
    if (!user) {
      throw new BadRequestException(ERROR_MESSAGE.USER_NOT_FOUND);
    }

    if (resetPasswordDto.password !== resetPasswordDto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const hashedPassword = await this._hashService.hash(
      resetPasswordDto.password,
    );
    await this._userRepository.updatePassword(
      resetPasswordDto.email,
      hashedPassword,
    );
    await this._otpRepository.delete(resetPasswordDto.email);
  }

  /*
    login function . validate email and password , and create accesstoken and refreshtoken (based on rememberme-clickbutton) and
     store both on browser http only cookie
  */
  async login(loginDto: LoginDto): Promise<LoginTokens> {
    const user = await this._userRepository.findByVerifiedEmail(loginDto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await this._hashService.compare(
      loginDto.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException(ERROR_MESSAGE.INVALID_CREDENTIALS);
    }

    const payload = {
      sub: user.id,
      email: user.email,
    };

    const accessToken = await this._jwtService.signAsync(payload, {
      secret: process.env.JWT_ACCESS_SECRET ?? 'pdf-extractor-access-secret',
      expiresIn: TOKEN_EXPIRY.ACCESS_TOKEN,
    });
    const refreshToken = await this._jwtService.signAsync(payload, {
      secret: process.env.JWT_REFRESH_SECRET ?? 'pdf-extractor-refresh-secret',
      expiresIn: loginDto.remember_me
        ? TOKEN_EXPIRY.REFRESH_TOKEN.REMEMBER_ME
        : TOKEN_EXPIRY.REFRESH_TOKEN.DEFAULT,
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  /*
    refresh access token function . if user's accesstoken expired, it will generate new accesstoken after checking refreshtoken.
    jwt throw error if verify refreshtoken fails, that time return error with -invalid refreshtoken
  */
  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const payload = await this._jwtService.verifyAsync<AuthTokenPayload>(
        refreshToken,
        {
          secret:
            process.env.JWT_REFRESH_SECRET ?? 'pdf-extractor-refresh-secret',
        },
      );

      const user = await this._userRepository.findByEmail(payload.email);
      if (!user) {
        throw new UnauthorizedException(ERROR_MESSAGE.USER_NOT_FOUND);
      }

      const newPayload = {
        sub: user.id,
        email: user.email,
      };

      const accessToken = await this._jwtService.signAsync(newPayload, {
        secret: process.env.JWT_ACCESS_SECRET ?? 'pdf-extractor-access-secret',
        expiresIn: TOKEN_EXPIRY.ACCESS_TOKEN,
      });

      return { accessToken };
    } catch {
      throw new UnauthorizedException(ERROR_MESSAGE.INVALID_REFRESH_TOKEN);
    }
  }
}
