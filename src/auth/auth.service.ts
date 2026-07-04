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
} from './dtos/SignupDto';
import type { IUserRepository } from '../user/user.repository.interface';
import type { IHashService } from '../common/hash/hash.service.interface';
import type { IEmailService } from '../common/email/email.service.interface';
import type { IOtpRepository } from '../common/otp/otp.repository.interface';
import { TOKEN_EXPIRY } from '../constants';

type LoginTokens = {
  accessToken: string;
  refreshToken: string;
};

type AuthTokenPayload = {
  sub: string;
  email: string;
};

const generateOtp = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

@Injectable()
export class AuthService implements IAuthService {
  constructor(
    @Inject('UserRepository')
    private readonly userRepository: IUserRepository,

    @Inject('HashService')
    private readonly hashService: IHashService,

    @Inject('EmailService')
    private readonly emailService: IEmailService,

    @Inject('OtpRepository')
    private readonly _otpRepository: IOtpRepository,

    private readonly jwtService: JwtService,
  ) {}

  async signup(signupDto: SignupDto): Promise<void> {
    /*
      check user have already a verified email 
     */
    const verifiedUser = await this.userRepository.findByVerifiedEmail(
      signupDto.email,
    );
    if (verifiedUser) {
      throw new ConflictException('Email already Verified');
    }

    /*
       hash the password
    */
    const hashedPassword = await this.hashService.hash(signupDto.password);
    const user = await this.userRepository.findByEmail(signupDto.email);
    if (user) {
      await this.userRepository.update({
        fullName: signupDto.fullName,
        email: signupDto.email,
        password: hashedPassword,
      });
    } else {
      /*
        store the user data 
      */
      await this.userRepository.create({
        fullName: signupDto.fullName,
        email: signupDto.email,
        password: hashedPassword,
      });
    }

    /*
    Generate Otp and send to user's email
   */
    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this._otpRepository.upsert(signupDto.email, otp, expiresAt);
    await this.emailService.sendOtp(signupDto.email, otp);
  }

  async verifySignup(verifySignupDto: VerifySignupDto) {
    const otpRecord = await this._otpRepository.findValidOtp(
      verifySignupDto.email,
    );
    if (!otpRecord) {
      throw new BadRequestException('OTP expired or not found');
    }
    if (otpRecord.otp !== verifySignupDto.otp) {
      throw new BadRequestException('Invalid OTP');
    }
    await this.userRepository.markIsVerified(verifySignupDto.email);
  }

  async resendOtp(resendOtpDto: ResendOtpDto): Promise<void> {
    const verifiedUser = await this.userRepository.findByVerifiedEmail(
      resendOtpDto.email,
    );
    if (verifiedUser) {
      throw new ConflictException('Email already Verified');
    }

    const user = await this.userRepository.findByEmail(resendOtpDto.email);
    if (!user) {
      throw new BadRequestException('User not found');
    }

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this._otpRepository.upsert(resendOtpDto.email, otp, expiresAt);
    await this.emailService.sendOtp(resendOtpDto.email, otp);
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto): Promise<void> {
    const user = await this.userRepository.findByEmail(forgotPasswordDto.email);
    if (!user) {
      return;
    }

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this._otpRepository.upsert(forgotPasswordDto.email, otp, expiresAt);
    await this.emailService.sendOtp(forgotPasswordDto.email, otp);
  }

  async verifyForgotPassword(
    verifyForgotPasswordDto: VerifyForgotPasswordDto,
  ): Promise<void> {
    const otpRecord = await this._otpRepository.findValidOtp(
      verifyForgotPasswordDto.email,
    );
    if (!otpRecord) {
      throw new BadRequestException('OTP expired or not found');
    }
    if (otpRecord.otp !== verifyForgotPasswordDto.otp) {
      throw new BadRequestException('Invalid OTP');
    }

    await this._otpRepository.delete(verifyForgotPasswordDto.email);
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto): Promise<void> {
    const user = await this.userRepository.findByEmail(resetPasswordDto.email);
    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (resetPasswordDto.password !== resetPasswordDto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const hashedPassword = await this.hashService.hash(
      resetPasswordDto.password,
    );
    await this.userRepository.updatePassword(
      resetPasswordDto.email,
      hashedPassword,
    );
    await this._otpRepository.delete(resetPasswordDto.email);
  }

  async login(loginDto: LoginDto): Promise<LoginTokens> {
    const user = await this.userRepository.findByVerifiedEmail(loginDto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await this.hashService.compare(
      loginDto.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      sub: user.id,
      email: user.email,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_ACCESS_SECRET ?? 'pdf-extractor-access-secret',
      expiresIn: TOKEN_EXPIRY.ACCESS_TOKEN,
    });
    const refreshToken = await this.jwtService.signAsync(payload, {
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

  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const payload = await this.jwtService.verifyAsync<AuthTokenPayload>(
        refreshToken,
        {
          secret:
            process.env.JWT_REFRESH_SECRET ?? 'pdf-extractor-refresh-secret',
        },
      );

      const user = await this.userRepository.findByEmail(payload.email);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      const newPayload = {
        sub: user.id,
        email: user.email,
      };

      const accessToken = await this.jwtService.signAsync(newPayload, {
        secret: process.env.JWT_ACCESS_SECRET ?? 'pdf-extractor-access-secret',
        expiresIn: TOKEN_EXPIRY.ACCESS_TOKEN,
      });

      return { accessToken };
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }
}
