import { BaseService } from './base.service';
import { prisma } from '../config/database';
import { AuthHelper } from '../utils/auth.helper';
import { ConflictError, UnauthorizedError, NotFoundError } from '../utils/errors';
import { CacheHelper } from '../utils/cache.helper';

export class CustomerAuthService extends BaseService<any> {
  private readonly CACHE_PREFIX = 'customer';
  private readonly CACHE_TTL = 3600; // 1 hour

  constructor() {
    super(prisma.customers);
  }

  async register(data: {
    email: string;
    password: string;
    name: string;
    phone?: string;
    dob?: Date;
  }) {
    // Check if customer exists
    const existingCustomer = await this.model.findUnique({
      where: { email: data.email },
    });

    if (existingCustomer) {
      throw new ConflictError('Email already registered');
    }

    // Hash password
    const hashedPassword = await AuthHelper.hashPassword(data.password);

    // Generate unique customer code with retry mechanism
    let customerCode: string = '';
    let isUnique = false;
    let attempts = 0;
    const maxAttempts = 5;

    while (!isUnique && attempts < maxAttempts) {
      // Get the last customer
      const lastCustomer = await this.model.findFirst({
        where: {
          customer_code: {
            startsWith: 'CST-',
          },
        },
        orderBy: { created_at: 'desc' },
        select: { customer_code: true },
      });

      let nextNumber = 1;
      if (lastCustomer?.customer_code) {
        const match = lastCustomer.customer_code.match(/CST-(\d+)/);
        if (match) {
          nextNumber = parseInt(match[1]) + 1;
        }
      }

      customerCode = `CST-${nextNumber.toString().padStart(5, '0')}`;

      // Check if this code already exists
      const existing = await this.model.findUnique({
        where: { customer_code: customerCode },
      });

      if (!existing) {
        isUnique = true;
      } else {
        // If exists, add random suffix
        const random = Math.floor(Math.random() * 1000);
        customerCode = `CST-${nextNumber.toString().padStart(5, '0')}-${random}`;
        isUnique = true;
      }

      attempts++;
    }

    if (!isUnique) {
      throw new Error('Failed to generate unique customer code');
    }

    // Create customer
    const customer = await this.model.create({
      data: {
        customer_code: customerCode,
        name: data.name,
        email: data.email,
        phone: data.phone,
        dob: data.dob ? new Date(data.dob) : null,
        password: hashedPassword,
        status: 'active',
      },
    });

    // Convert BigInt to string for JSON serialization
    const customerResponse = {
      id: customer.id.toString(),
      customer_code: customer.customer_code,
      email: customer.email,
      name: customer.name,
      phone: customer.phone,
      dob: customer.dob,
      status: customer.status,
      created_at: customer.created_at,
    };

    // Generate tokens
    const token = AuthHelper.generateToken({
      id: customer.id.toString(),
      email: customer.email,
      role: 'CUSTOMER',
    });

    const refreshToken = AuthHelper.generateRefreshToken({
      id: customer.id.toString(),
    });

    return { user: customerResponse, token, refreshToken };
  }

  async login(email: string, password: string) {
    // Find customer
    const customer = await this.model.findUnique({
      where: { email },
    });

    if (!customer) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Check if customer is active
    if (customer.status !== 'active') {
      throw new UnauthorizedError('Account is deactivated or suspended');
    }

    // Verify password
    const isPasswordValid = await AuthHelper.comparePassword(password, customer.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Generate tokens
    const token = AuthHelper.generateToken({
      id: customer.id.toString(),
      email: customer.email,
      role: 'CUSTOMER',
    });

    const refreshToken = AuthHelper.generateRefreshToken({
      id: customer.id.toString(),
    });

    // Remove password from response and convert BigInt
    const { password: _, id, ...customerWithoutPassword } = customer;

    return { 
      user: { 
        id: id.toString(), 
        ...customerWithoutPassword 
      }, 
      token, 
      refreshToken 
    };
  }

  async refreshToken(refreshToken: string) {
    const payload = AuthHelper.verifyToken(refreshToken);
    
    if (!payload) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    const customer = await this.model.findUnique({
      where: { id: BigInt(payload.id) },
    });

    if (!customer || customer.status !== 'active') {
      throw new UnauthorizedError('Invalid refresh token');
    }

    const token = AuthHelper.generateToken({
      id: customer.id.toString(),
      email: customer.email,
      role: 'CUSTOMER',
    });

    return { token };
  }

  async getProfile(userId: string) {
    // Try to get from cache first
    const cacheKey = CacheHelper.generateKey(this.CACHE_PREFIX, 'profile', userId);
    const cached = await CacheHelper.get(cacheKey);
    
    if (cached) {
      return cached;
    }

    // If not in cache, get from database
    const customer = await this.model.findUnique({
      where: { id: BigInt(userId) },
      select: {
        id: true,
        customer_code: true,
        email: true,
        name: true,
        phone: true,
        dob: true,
        status: true,
        created_at: true,
        updated_at: true,
      },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    const result = {
      id: customer.id.toString(),
      customer_code: customer.customer_code,
      email: customer.email,
      name: customer.name,
      phone: customer.phone,
      dob: customer.dob,
      status: customer.status,
      created_at: customer.created_at,
      updated_at: customer.updated_at,
    };

    // Store in cache
    await CacheHelper.set(cacheKey, result, this.CACHE_TTL);

    return result;
  }

  async updateProfile(userId: string, data: { name?: string; phone?: string; dob?: Date | string }) {
    const customer = await this.model.update({
      where: { id: BigInt(userId) },
      data: {
        name: data.name,
        phone: data.phone,
        dob: data.dob ? new Date(data.dob) : undefined,
      },
    });

    const result = {
      id: customer.id.toString(),
      customer_code: customer.customer_code,
      email: customer.email,
      name: customer.name,
      phone: customer.phone,
      dob: customer.dob,
      status: customer.status,
      updated_at: customer.updated_at,
    };

    // Invalidate cache after update
    const cacheKey = CacheHelper.generateKey(this.CACHE_PREFIX, 'profile', userId);
    await CacheHelper.del(cacheKey);

    return result;
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string) {
    const customer = await this.model.findUnique({
      where: { id: BigInt(userId) },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    // Verify old password
    const isPasswordValid = await AuthHelper.comparePassword(oldPassword, customer.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid old password');
    }

    // Hash new password
    const hashedPassword = await AuthHelper.hashPassword(newPassword);

    // Update password
    await this.model.update({
      where: { id: BigInt(userId) },
      data: { password: hashedPassword },
    });

    // Invalidate cache after password change
    const cacheKey = CacheHelper.generateKey(this.CACHE_PREFIX, 'profile', userId);
    await CacheHelper.del(cacheKey);

    return { message: 'Password changed successfully' };
  }
}

export default new CustomerAuthService();
