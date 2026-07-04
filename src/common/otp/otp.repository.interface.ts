export interface IOtpRepository {
  upsert(email: string, otp: string, expiresAt: Date): Promise<void>;
  delete(email: string): Promise<void>;
  findValidOtp(email: string): Promise<{
    email: string;
    otp: string;
  } | null>;
}
