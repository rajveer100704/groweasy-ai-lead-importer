import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

declare global {
  namespace Express {
    interface Request {
      requestId: string;
    }
  }
}

/**
 * Middleware that attaches a unique X-Request-ID to the incoming request and response headers.
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const headerId = req.headers['x-request-id'] || req.headers['X-Request-ID'];
  const requestId = typeof headerId === 'string' ? headerId : crypto.randomUUID();
  
  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);
  next();
}
