export const appConfig = {
  name: process.env.APP_NAME || 'Ogitu E-Commerce',
  version: process.env.APP_VERSION || '1.0.0',
  description: process.env.APP_DESCRIPTION || 'Multi-vendor E-Commerce Platform API',
  env: process.env.APP_ENV || 'development',
  port: parseInt(process.env.APP_PORT || '3000'),
  url: process.env.APP_URL || 'http://localhost:3000',
  
  jwt: {
    secret: process.env.JWT_SECRET || 'change-this-secret',
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as string | number,
    refreshExpiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '30d') as string | number,
  },

  bcrypt: {
    rounds: parseInt(process.env.BCRYPT_ROUNDS || '10'),
  },

  pagination: {
    defaultPageSize: parseInt(process.env.DEFAULT_PAGE_SIZE || '20'),
    maxPageSize: parseInt(process.env.MAX_PAGE_SIZE || '100'),
  },
};
