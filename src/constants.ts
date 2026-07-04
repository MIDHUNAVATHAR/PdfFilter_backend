export const RESPONSE_STATUS = {
  SUCCESS: 'success',
  FAIL: 'fail',
} as const;

export const RESPONSE_MESSAGE = {
  SIGNUP_INITIATE:
    'User Account created successfully. An otp send to users email',
  SIGNUP_VERIFY_SUCCESS: 'User Account verified Successfully',
  OTP_RESEND_SUCCESS: 'OTP resend successfully',
  FORGOT_PASSWORD_OTP_SENT: 'Password reset OTP sent successfully',
  FORGOT_PASSWORD_VERIFY_SUCCESS: 'OTP verified successfully',
  PASSWORD_RESET_SUCCESS: 'Password reset successfully',
  LOGIN_SUCCESS: 'User logged in successfully',
  LOGOUT_SUCCESS: 'User logged out successfully',
} as const;

export const AUTH_COOKIE = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
} as const;

export const TOKEN_EXPIRY = {
  ACCESS_TOKEN: '15m',
  REFRESH_TOKEN: {
    DEFAULT: '7d',
    REMEMBER_ME: '30d',
  },
} as const;

export const COOKIE_MAX_AGE = {
  ACCESS_TOKEN: 15 * 60 * 1000,
  REFRESH_TOKEN: {
    DEFAULT: 7 * 24 * 60 * 60 * 1000,
    REMEMBER_ME: 30 * 24 * 60 * 60 * 1000,
  },
} as const;
