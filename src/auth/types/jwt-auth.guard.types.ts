import type { User } from '@prisma/client';

export type CookieRequest = Omit<Request, 'cookies'> & {
  cookies?: Partial<Record<string, string>>;
  user?: User;
};

export type AuthTokenPayload = {
  sub: string;
  email: string;
};
