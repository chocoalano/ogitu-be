import { Elysia, t } from 'elysia';
import vendorAuthController from '@/controllers/vendor-auth.controller';
import { vendorMiddleware } from '@/middlewares/auth.middleware';
import { routeRateLimiter } from '@/middlewares/rate-limit.middleware';
import { formatValidationError } from '@/middlewares/validation.middleware';
import { errorHandler } from '@/middlewares/error.middleware';

export const vendorAuthRoutes = new Elysia({ prefix: '/auth/vendor' })
.onError(({ error, set }) => {
    // Handle validation errors with Laravel format
    if ((error as any).type === 'validation' || (error as any).code === 'VALIDATION') {
      set.status = 422;
      const formatted = formatValidationError(error).toJSON();
      return formatted;
    }
    return errorHandler(error, { set } as any);
  })
  .post('/register', (context) => vendorAuthController.register(context), {
    beforeHandle: routeRateLimiter({ max: 3, windowMs: 60 * 1000 }), // 3 registrations per minute
    body: t.Object({
      email: t.String({ 
        format: 'email',
        description: 'Vendor email address',
        example: 'vendor@example.com'
      }),
      password: t.String({ 
        minLength: 6,
        description: 'Vendor password (minimum 6 characters)',
        example: 'SecurePass123!'
      }),
      name: t.String({ 
        description: 'Vendor owner full name',
        example: 'Jane Smith'
      }),
      phone: t.Optional(t.String({ 
        description: 'Vendor personal phone number',
        example: '+6281234567890'
      })),
      dob: t.Optional(t.String({ 
        format: 'date',
        description: 'Vendor date of birth (YYYY-MM-DD)',
        example: '1985-05-20'
      })),
      company_name: t.String({ 
        description: 'Company/Shop name',
        example: 'Tech Store Indonesia'
      }),
      npwp: t.Optional(t.String({ 
        description: 'Company NPWP (Tax ID)',
        example: '12.345.678.9-012.345'
      })),
      company_phone: t.Optional(t.String({ 
        description: 'Company phone number',
        example: '+62217654321'
      }))
    }),
    detail: {
      summary: 'Register new vendor',
      description: 'Create a new vendor account with shop. Account will be pending approval.',
      tags: ['Vendor Auth']
    }
  })
  .post('/login', (context) => vendorAuthController.login(context), {
    beforeHandle: routeRateLimiter({ max: 10, windowMs: 60 * 1000 }), // 10 login attempts per minute
    body: t.Object({
      email: t.String({ 
        format: 'email',
        description: 'Vendor email address',
        example: 'vendor@example.com'
      }),
      password: t.String({ 
        description: 'Vendor password',
        example: 'SecurePass123!'
      })
    }),
    detail: {
      summary: 'Vendor login',
      description: 'Authenticate vendor and receive access token',
      tags: ['Vendor Auth']
    }
  })
  .post('/refresh', (context) => vendorAuthController.refreshToken(context), {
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
      tags: ['Vendor Auth']
    }
  })
  .get('/profile', (context) => vendorAuthController.getProfile(context), {
    beforeHandle: [vendorMiddleware, routeRateLimiter({ max: 30, windowMs: 60 * 1000 })],
    detail: {
      summary: 'Get vendor profile',
      description: 'Retrieve authenticated vendor profile including shop information. Requires authentication.',
      tags: ['Vendor Auth'],
      security: [{ bearerAuth: [] }]
    }
  })
  .put('/profile', (context) => vendorAuthController.updateProfile(context), {
    beforeHandle: [vendorMiddleware, routeRateLimiter({ max: 10, windowMs: 60 * 1000 })],
    body: t.Object({
      name: t.Optional(t.String({ 
        description: 'Vendor full name',
        example: 'Jane Smith Updated'
      })),
      phone: t.Optional(t.String({ 
        description: 'Vendor phone number',
        example: '+6281234567899'
      })),
      dob: t.Optional(t.String({ 
        format: 'date',
        description: 'Vendor date of birth (YYYY-MM-DD)',
        example: '1985-05-20'
      })),
      company_name: t.Optional(t.String({ 
        description: 'Company/Shop name',
        example: 'Tech Store Indonesia Updated'
      })),
      npwp: t.Optional(t.String({ 
        description: 'Company NPWP (Tax ID)',
        example: '12.345.678.9-012.345'
      })),
      company_phone: t.Optional(t.String({ 
        description: 'Company phone number',
        example: '+62217654321'
      }))
    }),
    detail: {
      summary: 'Update vendor profile',
      description: 'Update authenticated vendor profile and company information. Requires authentication.',
      tags: ['Vendor Auth'],
      security: [{ bearerAuth: [] }]
    }
  })
  .post('/change-password', (context) => vendorAuthController.changePassword(context), {
    beforeHandle: [vendorMiddleware, routeRateLimiter({ max: 3, windowMs: 60 * 1000 })],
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
      description: 'Change authenticated vendor password. Requires authentication.',
      tags: ['Vendor Auth'],
      security: [{ bearerAuth: [] }]
    }
  });
