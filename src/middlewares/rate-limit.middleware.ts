import { Context } from 'elysia';
import { logger } from '@/utils/logger';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
    blocked: boolean;
    blockUntil?: number;
  };
}

const store: RateLimitStore = {};

export const rateLimiter = (options: {
  max?: number;
  windowMs?: number;
  blockDuration?: number;
  skipSuccessfulRequests?: boolean;
} = {}) => {
  const max = options.max || 100;
  const windowMs = options.windowMs || 15 * 60 * 1000; // 15 minutes
  const blockDuration = options.blockDuration || 5 * 60 * 1000; // 5 minutes block
  const skipSuccessfulRequests = options.skipSuccessfulRequests || false;

  return async (context: Context) => {
    const ip = (context.headers['x-forwarded-for'] as string)?.split(',')[0].trim() || 
               context.headers['x-real-ip'] as string || 
               'unknown';
    
    const key = `rate-limit:${ip}`;
    const now = Date.now();

    // Check if IP is currently blocked
    if (store[key]?.blocked && store[key].blockUntil && store[key].blockUntil! > now) {
      const remainingTime = Math.ceil((store[key].blockUntil! - now) / 1000);
      context.set.status = 429;
      logger.warn('Rate limit: IP blocked', { ip, remainingTime });
      throw new Error(`Too many requests. Please try again in ${remainingTime} seconds.`);
    }

    // Reset block if time has passed
    if (store[key]?.blocked && store[key].blockUntil && store[key].blockUntil! <= now) {
      store[key].blocked = false;
      delete store[key].blockUntil;
      store[key].count = 0;
      store[key].resetTime = now + windowMs;
    }

    // Initialize or reset counter
    if (!store[key] || store[key].resetTime < now) {
      store[key] = {
        count: 1,
        resetTime: now + windowMs,
        blocked: false,
      };
      return;
    }

    store[key].count++;

    // Check if limit exceeded
    if (store[key].count > max) {
      store[key].blocked = true;
      store[key].blockUntil = now + blockDuration;
      context.set.status = 429;
      
      logger.warn('Rate limit exceeded', { 
        ip, 
        count: store[key].count, 
        max,
        blockDuration: blockDuration / 1000 
      });
      
      throw new Error(`Too many requests. You have been temporarily blocked for ${blockDuration / 1000} seconds.`);
    }

    // Add rate limit headers
    context.set.headers['X-RateLimit-Limit'] = max.toString();
    context.set.headers['X-RateLimit-Remaining'] = (max - store[key].count).toString();
    context.set.headers['X-RateLimit-Reset'] = new Date(store[key].resetTime).toISOString();
  };
};

// Enhanced route-specific rate limiter
export const routeRateLimiter = (options: {
  max?: number;
  windowMs?: number;
  keyGenerator?: (context: Context) => string;
} = {}) => {
  const max = options.max || 10;
  const windowMs = options.windowMs || 60 * 1000; // 1 minute
  const keyGenerator = options.keyGenerator || ((context: Context) => {
    const ip = (context.headers['x-forwarded-for'] as string)?.split(',')[0].trim() || 
               context.headers['x-real-ip'] as string || 
               'unknown';
    return `route:${context.path}:${ip}`;
  });

  return async (context: Context) => {
    const key = keyGenerator(context);
    const now = Date.now();

    if (!store[key] || store[key].resetTime < now) {
      store[key] = {
        count: 1,
        resetTime: now + windowMs,
        blocked: false,
      };
      return;
    }

    store[key].count++;

    if (store[key].count > max) {
      context.set.status = 429;
      logger.warn('Route rate limit exceeded', { key, count: store[key].count, max });
      throw new Error('Too many requests to this endpoint. Please slow down.');
    }

    context.set.headers['X-RateLimit-Limit'] = max.toString();
    context.set.headers['X-RateLimit-Remaining'] = (max - store[key].count).toString();
    context.set.headers['X-RateLimit-Reset'] = new Date(store[key].resetTime).toISOString();
  };
};

// Cleanup expired entries every 10 minutes
setInterval(() => {
  const now = Date.now();
  let cleanedCount = 0;
  
  for (const key in store) {
    if (store[key].resetTime < now && !store[key].blocked) {
      delete store[key];
      cleanedCount++;
    }
  }
  
  if (cleanedCount > 0) {
    logger.info('Rate limit store cleanup', { cleanedEntries: cleanedCount });
  }
}, 10 * 60 * 1000);
