import { Elysia } from 'elysia';
import { customerAuthRoutes } from './customer-auth.routes';
import { vendorAuthRoutes } from './vendor-auth.routes';
import { adminAuthRoutes } from './admin-auth.routes';

export const apiRoutes = new Elysia({ prefix: '/api/v1' })
  .use(customerAuthRoutes)
  .use(vendorAuthRoutes)
  .use(adminAuthRoutes);
