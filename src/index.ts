import 'dotenv/config';
import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { apiRoutes } from './routes';
import { errorHandler } from './middlewares/error.middleware';
import { rateLimiter } from './middlewares/rate-limit.middleware';
import { appConfig } from './config/app';
import { prisma } from './config/database';
import { formatValidationError } from './middlewares/validation.middleware';
import { logger } from './utils/logger';

const app = new Elysia()
  // Swagger Documentation
  .use(
    swagger({
      documentation: {
        info: {
          title: `${appConfig.name} API`,
          version: appConfig.version,
          description: appConfig.description,
        },
        tags: [
          { name: 'Customer Auth', description: 'Customer authentication endpoints' },
          { name: 'Vendor Auth', description: 'Vendor authentication endpoints' },
          { name: 'Admin Auth', description: 'Admin authentication endpoints' },
          { name: 'Users', description: 'User management endpoints' },
          { name: 'Vendors', description: 'Vendor management endpoints' },
          { name: 'Products', description: 'Product management endpoints' },
          { name: 'Orders', description: 'Order management endpoints' },
          { name: 'Cart', description: 'Shopping cart endpoints' },
        ],
        components: {
          securitySchemes: {
            bearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
              description: 'Enter your JWT token in the format: Bearer <token>'
            }
          }
        }
      },
    })
  )
  // CORS
  .use(
    cors({
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    })
  )
  // Intercept validation errors globally
  .mapResponse(({ response, set }) => {
    if (response && typeof response === 'object' && (response as any).type === 'validation') {
      set.status = 422;
      const formatted = formatValidationError(response).toJSON();
      logger.info('Validation error intercepted', { response: formatted });
      return new Response(
        JSON.stringify(formatted),
        {
          status: 422,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );
    }
  })
  // Rate Limiting - Global
  .onBeforeHandle(rateLimiter({ 
    max: 200, // 200 requests
    windowMs: 15 * 60 * 1000, // per 15 minutes
    blockDuration: 10 * 60 * 1000 // block for 10 minutes if exceeded
  }))
  // Health Check
  .get('/', () => ({
    success: true,
    message: `${appConfig.name} API is running`,
    version: appConfig.version,
    timestamp: new Date().toISOString(),
  }))
  .get('/health', async () => {
    try {
      // Check database connection
      await prisma.$queryRaw`SELECT 1`;

      return {
        success: true,
        message: 'Healthy',
        database: 'connected',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        message: 'Unhealthy',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      };
    }
  })
  // API Routes
  .use(apiRoutes)
  // Start Server
  .listen(appConfig.port);

console.log(`
╔════════════════════════════════════════════════════════╗
║                                                        ║
║   🦊 ${appConfig.name.padEnd(44)}║
║                                                        ║
║   🚀 Server: ${appConfig.url.padEnd(39)}║
║   📚 Swagger: ${(appConfig.url + '/swagger').padEnd(37)}║
║   🏥 Health: ${(appConfig.url + '/health').padEnd(38)}║
║   🌍 Environment: ${appConfig.env.padEnd(33)}║
║                                                        ║
╚════════════════════════════════════════════════════════╝
`);

export default app;

