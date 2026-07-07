import type { Request } from 'express';
import type { User } from '@prisma/client';

export type CookieRequest = Omit<Request, 'cookies'> & {
  cookies?: Partial<Record<string, string>>;
};

export type AuthenticatedRequest = Request & {
  user: User;
};
