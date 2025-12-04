import { Elysia, t } from 'elysia';
import customerAuthController from '@/controllers/customer-auth.controller';
import { customerMiddleware } from '@/middlewares/auth.middleware';
import { formatValidationError } from '@/middlewares/validation.middleware';
import { errorHandler } from '@/middlewares/error.middleware';
import { routeRateLimiter } from '@/middlewares/rate-limit.middleware';

export const customerAuthRoutes = new Elysia({ prefix: '/auth/customer' })
  .onError(({ error, set }) => {
    // Handle validation errors with Laravel format
    if ((error as any).type === 'validation' || (error as any).code === 'VALIDATION') {
      set.status = 422;
      const formatted = formatValidationError(error).toJSON();
      return formatted;
    }
    return errorHandler(error, { set } as any);
  })
  .post('/register', (context) => customerAuthController.register(context), {
    beforeHandle: routeRateLimiter({ max: 5, windowMs: 60 * 1000 }),
    body: t.Object({
      email: t.String({
        description: 'Customer email address',
        example: 'customer@example.com'
      }),
      password: t.String({
        minLength: 6,
        description: 'Customer password (minimum 6 characters)',
        example: 'SecurePass123!'
      }),
      name: t.String({
        description: 'Customer full name',
        example: 'John Doe'
      }),
      phone: t.Optional(t.String({
        description: 'Customer phone number',
        example: '+6281234567890'
      })),
      dob: t.Optional(t.String({
        description: 'Customer date of birth (YYYY-MM-DD)',
        example: '1990-01-15'
      }))
    }),
    detail: {
      summary: 'Register new customer',
      description: 'Create a new customer account without shop.',
      tags: ['Customer Auth']
    }
  })
  .post('/login', (context) => customerAuthController.login(context), {
    beforeHandle: routeRateLimiter({ max: 10, windowMs: 60 * 1000 }), // 10 login attempts per minute
    body: t.Object({
      email: t.String({
        description: 'Customer email address',
        example: 'customer@example.com'
      }),
      password: t.String({
        description: 'Customer password',
        example: 'SecurePass123!'
      })
    }),
    detail: {
      summary: 'Customer login',
      description: 'Authenticate customer and receive access token',
      tags: ['Customer Auth']
    }
  })
  .post('/refresh', (context) => customerAuthController.refreshToken(context), {
    beforeHandle: routeRateLimiter({ max: 5, windowMs: 60 * 1000 }),
    body: t.Object({
      refreshToken: t.String({
        description: 'Valid refresh token',
        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
      })
    }),
    detail: {
      summary: 'Refresh access token',
      description: 'Get a new access token using refresh token',
      tags: ['Customer Auth']
    }
  })
  .get('/profile', (context) => customerAuthController.getProfile(context), {
    beforeHandle: [customerMiddleware, routeRateLimiter({ max: 30, windowMs: 60 * 1000 })],
    detail: {
      summary: 'Get customer profile',
      description: 'Retrieve authenticated customer profile information. Requires authentication.',
      tags: ['Customer Auth'],
      security: [{ bearerAuth: [] }]
    }
  })
  .put('/profile', (context) => customerAuthController.updateProfile(context), {
    beforeHandle: [customerMiddleware, routeRateLimiter({ max: 10, windowMs: 60 * 1000 })],
    body: t.Object({
      name: t.Optional(t.String({
        description: 'Customer full name',
        example: 'John Doe Updated'
      })),
      phone: t.Optional(t.String({
        description: 'Customer phone number',
        example: '+6281234567899'
      })),
      dob: t.Optional(t.String({
        description: 'Customer date of birth (YYYY-MM-DD)',
        example: '1990-01-15'
      }))
    }),
    detail: {
      summary: 'Update customer profile',
      description: 'Update authenticated customer profile information. Requires authentication.',
      tags: ['Customer Auth'],
      security: [{ bearerAuth: [] }]
    }
  })
  .post('/change-password', (context) => customerAuthController.changePassword(context), {
    beforeHandle: [customerMiddleware, routeRateLimiter({ max: 3, windowMs: 60 * 1000 })],
    body: t.Object({
      oldPassword: t.String({
        description: 'Current password',
        example: 'OldSecurePass123!'
      }),
      newPassword: t.String({
        minLength: 6,
        description: 'New password (minimum 6 characters)',
        example: 'NewSecurePass456!'
      })
    }),
    detail: {
      summary: 'Change password',
      description: 'Change authenticated customer password. Requires authentication.',
      tags: ['Customer Auth'],
      security: [{ bearerAuth: [] }]
    }
  });
