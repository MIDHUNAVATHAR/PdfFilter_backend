import {
  LoginDto,
  ResendOtpDto,
  SignupDto,
  VerifySignupDto,
  ResetPasswordDto,
  VerifyForgotPasswordDto,
  ForgotPasswordDto,
} from './dtos/AuthDto';

export interface IAuthService {
  signup(signupDto: SignupDto): Promise<void>;
  verifySignup(verifySignupDto: VerifySignupDto): Promise<void>;
  resendOtp(resendOtpDto: ResendOtpDto): Promise<void>;
  login(loginDto: LoginDto): Promise<{
    accessToken: string;
    refreshToken: string;
  }>;
  refresh(refreshToken: string): Promise<{
    accessToken: string;
  }>;
  forgotPassword(forgotPasswordDto: ForgotPasswordDto): Promise<void>;

  verifyForgotPassword(
    verifyForgotPasswordDto: VerifyForgotPasswordDto,
  ): Promise<void>;

  resetPassword(resetPasswordDto: ResetPasswordDto): Promise<void>;
}
