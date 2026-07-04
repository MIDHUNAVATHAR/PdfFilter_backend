import {
  LoginDto,
  ResendOtpDto,
  SignupDto,
  VerifySignupDto,
} from './dtos/SignupDto';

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
}
