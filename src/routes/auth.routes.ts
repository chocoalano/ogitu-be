import { Elysia, t } from 'elysia';
import authController from '@/controllers/auth.controller';
import { formatValidationError } from '@/middlewares/validation.middleware';
import { errorHandler } from '@/middlewares/error.middleware';
import { routeRateLimiter } from '@/middlewares/rate-limit.middleware';
import { authMiddleware } from '@/middlewares/auth.middleware';

export const authRoutes = new Elysia({ prefix: '/auth' })
  .onError(({ error, set }) => {
    // Handle validation errors with Laravel format
    if ((error as any).type === 'validation' || (error as any).code === 'VALIDATION') {
      set.status = 422;
      const formatted = formatValidationError(error).toJSON();
      return formatted;
    }
    return errorHandler(error, { set } as any);
  })
  .post('/register', (context) => authController.register(context), {
    beforeHandle: routeRateLimiter({ max: 3, windowMs: 60 * 1000 }),
    body: t.Object({
      email: t.String({
        format: 'email',
        description: 'Customer email address',
        example: 'john.doe@example.com'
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
        format: 'date',
        description: 'Customer date of birth (YYYY-MM-DD)',
        example: '1990-01-15'
      }))
    }),
    detail: {
      summary: 'Register new customer',
      description: 'Create a new customer account.',
      tags: ['Auth']
    }
  })
  .post('/login', (context) => authController.login(context), {
    beforeHandle: routeRateLimiter({ max: 10, windowMs: 60 * 1000 }), // 10 login attempts per minute
    body: t.Object({
      email: t.String({
        format: 'email',
        description: 'Customer email address',
        example: 'john.doe@example.com'
      }),
      password: t.String({
        description: 'Customer password',
        example: 'SecurePass123!'
      })
    }),
    detail: {
      summary: 'Customer login',
      description: 'Authenticate customer and receive access token',
      tags: ['Auth']
    }
  })
  .post('/refresh', (context) => authController.refreshToken(context), {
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
      tags: ['Auth']
    }
  })
  .get('/profile', (context) => authController.getProfile(context), {
    beforeHandle: [authMiddleware, routeRateLimiter({ max: 30, windowMs: 60 * 1000 })],
    detail: {
      summary: 'Get customer profile',
      description: 'Retrieve authenticated customer profile information including vendor details if any. Requires authentication.',
      tags: ['Auth'],
      security: [{ bearerAuth: [] }]
    }
  })
  .put('/profile', (context) => authController.updateProfile(context), {
    beforeHandle: [authMiddleware, routeRateLimiter({ max: 10, windowMs: 60 * 1000 })],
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
        format: 'date',
        description: 'Customer date of birth (YYYY-MM-DD)',
        example: '1990-01-15'
      }))
    }),
    detail: {
      summary: 'Update customer profile',
      description: 'Update authenticated customer profile information. Requires authentication.',
      tags: ['Auth'],
      security: [{ bearerAuth: [] }]
    }
  })
  .post('/change-password', (context) => authController.changePassword(context), {
    beforeHandle: [authMiddleware, routeRateLimiter({ max: 3, windowMs: 60 * 1000 })],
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
      tags: ['Auth'],
      security: [{ bearerAuth: [] }]
    }
  });
