declare module 'cookie-parser' {
  import type { RequestHandler } from 'express';

  type CookieParserOptions = {
    decode?: (value: string) => string;
  };

  function cookieParser(
    secret?: string | string[],
    options?: CookieParserOptions,
  ): RequestHandler;

  export = cookieParser;
}
