import { Context } from 'elysia';
import { AuthHelper } from '../utils/auth.helper';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';

export const authMiddleware = async (context: Context) => {
  try {
    const authorization = context.headers.authorization;

    if (!authorization) {
      throw new UnauthorizedError('Authorization header required');
    }

    const token = authorization.replace('Bearer ', '');
    
    if (!token) {
      throw new UnauthorizedError('Token required');
    }

    const payload = AuthHelper.verifyToken(token);
    
    if (!payload) {
      throw new UnauthorizedError('Invalid or expired token');
    }

    // Set user in context
    (context as any).user = payload;
    
  } catch (error) {
    context.set.status = error instanceof UnauthorizedError ? error.statusCode : 401;
    throw error;
  }
};

export const roleMiddleware = (...allowedRoles: string[]) => {
  return async (context: Context) => {
    try {
      const user = (context as any).user;
      
      if (!user) {
        throw new UnauthorizedError('Authentication required');
      }

      if (!allowedRoles.includes(user.role)) {
        throw new ForbiddenError('Insufficient permissions');
      }
    } catch (error) {
      const statusCode = error instanceof UnauthorizedError ? error.statusCode : 
                         error instanceof ForbiddenError ? error.statusCode : 403;
      context.set.status = statusCode;
      throw error;
    }
  };
};

// Middleware khusus untuk customer
export const customerMiddleware = async (context: Context) => {
  await authMiddleware(context);
  await roleMiddleware('CUSTOMER')(context);
};

// Middleware khusus untuk vendor (customer dengan toko)
export const vendorMiddleware = async (context: Context) => {
  await authMiddleware(context);
  await roleMiddleware('VENDOR')(context);
};

// Middleware khusus untuk admin
export const adminMiddleware = async (context: Context) => {
  await authMiddleware(context);
  await roleMiddleware('ADMIN')(context);
};

// Middleware untuk customer atau vendor (keduanya bisa akses)
export const customerOrVendorMiddleware = async (context: Context) => {
  await authMiddleware(context);
  await roleMiddleware('CUSTOMER', 'VENDOR')(context);
};
