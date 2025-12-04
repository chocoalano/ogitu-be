import { Elysia, t } from 'elysia';
import adminAuthController from '@/controllers/admin-auth.controller';
import { adminMiddleware } from '@/middlewares/auth.middleware';
import { routeRateLimiter } from '@/middlewares/rate-limit.middleware';
import { formatValidationError } from '@/middlewares/validation.middleware';
import { errorHandler } from '@/middlewares/error.middleware';

export const adminAuthRoutes = new Elysia({ prefix: '/auth/admin' })
.onError(({ error, set }) => {
    // Handle validation errors with Laravel format
    if ((error as any).type === 'validation' || (error as any).code === 'VALIDATION') {
      set.status = 422;
      const formatted = formatValidationError(error).toJSON();
      return formatted;
    }
    return errorHandler(error, { set } as any);
  })
  .post('/login', (context) => adminAuthController.login(context), {
    beforeHandle: routeRateLimiter({ max: 5, windowMs: 60 * 1000 }), // 5 login attempts per minute
    body: t.Object({
      email: t.String({ 
        format: 'email',
        description: 'Admin email address',
        example: 'admin@ogitu.com'
      }),
      password: t.String({ 
        minLength: 6,
        description: 'Admin password (minimum 6 characters)',
        example: 'AdminSecurePass123!'
      }),
      name: t.String({ 
        description: 'Admin full name',
        example: 'Admin User'
      })
    }),
    detail: {
      summary: 'Register new admin',
      description: 'Create a new admin user for system administration.',
      tags: ['Admin Auth']
    }
  })
  .post('/login', (context) => adminAuthController.login(context), {
    body: t.Object({
      email: t.String({ 
        format: 'email',
        description: 'Admin email address',
        example: 'admin@ogitu.com'
      }),
      password: t.String({ 
        description: 'Admin password',
        example: 'AdminSecurePass123!'
      })
    }),
    detail: {
      summary: 'Admin login',
      description: 'Authenticate admin and receive access token',
      tags: ['Admin Auth']
    }
  })
  .post('/refresh', (context) => adminAuthController.refreshToken(context), {
    body: t.Object({
      refreshToken: t.String({ 
        description: 'Valid refresh token',
        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
      })
    }),
    detail: {
      summary: 'Refresh access token',
      description: 'Get a new access token using refresh token',
      tags: ['Admin Auth']
    }
  })
  .get('/profile', (context) => adminAuthController.getProfile(context), {
    beforeHandle: [adminMiddleware, routeRateLimiter({ max: 30, windowMs: 60 * 1000 })],
    detail: {
      summary: 'Get admin profile',
      description: 'Retrieve authenticated admin profile information. Requires authentication.',
      tags: ['Admin Auth'],
      security: [{ bearerAuth: [] }]
    }
  })
  .put('/profile', (context) => adminAuthController.updateProfile(context), {
    beforeHandle: [adminMiddleware, routeRateLimiter({ max: 10, windowMs: 60 * 1000 })],
    body: t.Object({
      name: t.Optional(t.String({ 
        description: 'Admin full name',
        example: 'Admin User Updated'
      }))
    }),
    detail: {
      summary: 'Update admin profile',
      description: 'Update authenticated admin profile information. Requires authentication.',
      tags: ['Admin Auth'],
      security: [{ bearerAuth: [] }]
    }
  })
  .post('/change-password', (context) => adminAuthController.changePassword(context), {
    beforeHandle: [adminMiddleware, routeRateLimiter({ max: 3, windowMs: 60 * 1000 })],
    body: t.Object({
      oldPassword: t.String({ 
        description: 'Current password',
        example: 'OldAdminPass123!'
      }),
      newPassword: t.String({ 
        minLength: 6,
        description: 'New password (minimum 6 characters)',
        example: 'NewAdminPass456!'
      })
    }),
    detail: {
      summary: 'Change password',
      description: 'Change authenticated admin password. Requires authentication.',
      tags: ['Admin Auth'],
      security: [{ bearerAuth: [] }]
    }
  });
