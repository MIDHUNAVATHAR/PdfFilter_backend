import { Injectable, InternalServerErrorException } from '@nestjs/common';
import axios from 'axios';
import { IEmailService } from './email.service.interface';

@Injectable()
export class BrevoEmailService implements IEmailService {
  async sendOtp(email: string, otp: string): Promise<void> {
    try {
      await axios.post(
        'https://api.brevo.com/v3/smtp/email',
        {
          sender: {
            name: process.env.MAIL_FROM_NAME,
            email: process.env.MAIL_FROM,
          },
          to: [
            {
              email,
            },
          ],
          subject: 'Your OTP Code',
          htmlContent: `
            <h2>Your OTP</h2>
            <p>Your OTP is:</p>
            <h1>${otp}</h1>
            <p>This OTP expires in 5 minutes.</p>
          `,
        },
        {
          headers: {
            'api-key': process.env.BREVO_API_KEY,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
        },
      );
    } catch (error) {
      console.error('Brevo API Error:', error);

      throw new InternalServerErrorException('Failed to send OTP email');
    }
  }
}
