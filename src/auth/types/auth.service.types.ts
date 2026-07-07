export type LoginTokens = {
  accessToken: string;
  refreshToken: string;
};

export type AuthTokenPayload = {
  sub: string;
  email: string;
};
