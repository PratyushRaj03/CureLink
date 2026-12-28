import type { NextFunction, Request, Response } from 'express';

export const securityHeaders = (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'"
  );
  next();
};

export const getAllowedOrigins = () => {
  const configured = process.env.CORS_ALLOWED_ORIGINS;
  const origins = configured
    ? configured.split(',').map((origin) => origin.trim()).filter(Boolean)
    : [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'https://curelink-med-main.vercel.app',
      ];
  return new Set(origins);
};

export const isOriginAllowed = (origin: string | undefined) =>
  !origin || getAllowedOrigins().has(origin);
