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
  TOKEN_REFRESH_SUCCESS: 'Token successfully refreshed',

  PDF_UPLOAD_SUCCESS: 'Pdf uploaded and processes successfully',
  PDF_EXTRACT_SUCCESS: 'PDF pages extracted successfully',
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

export const ERROR_MESSAGE = {
  INVALID_REFRESH_TOKEN: 'invalid refresh token',
  INVALID_ACCESS_TOKEN: 'invalid access token',
  ACCESS_TOKEN_NOT_FOUND: 'Access token not found',
  USER_NOT_FOUND: 'user not found',
  INVALID_CREDENTIALS: 'invalid credentials',
  INVALID_OTP: 'Invalid otp',
  OTP_EXPIRED_NOT_FOUND: 'OTP expired or not found',
  EMAIL_ALREADY_VERIFIED: 'Email Already Verified',
  SEND_OTP_FAIL: 'Failed to send OTP to email',

  NO_FILE_UPLOAD: 'No file uploaded',
  FAIL_PROCESS_PDF: 'Failed to process PDF',
  INVALID_PDF: 'Pdf invalid, unable to exract',
  PDF_SESSION_EXPIRED: 'Pdf Session expired',
  PDF_PAGE_NOT_FOUND: 'Pdf page not found',
  PDF_ORIGINAL_NOT_FOUND: 'Original PDF file not found',
  PDF_PAGE_NUM_INVALID: 'Invalid Pdf page number',
  PDF_EXTRACT_FAIL: 'Failed to extract PDF pages',
  EXTRACT_PDF_NOT_FOUND: 'Extracted PDF not found. Please extract first.',
};

export const TIME_MILLISECONDS = {
  ONE_HOUR: 60 * 60 * 1000,
};
