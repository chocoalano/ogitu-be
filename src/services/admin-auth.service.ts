import { BaseService } from './base.service';
import { prisma } from '../config/database';
import { AuthHelper } from '../utils/auth.helper';
import { ConflictError, UnauthorizedError, NotFoundError } from '../utils/errors';
import { CacheHelper } from '../utils/cache.helper';

export class AdminAuthService extends BaseService<any> {
  private readonly CACHE_PREFIX = 'admin';
  private readonly CACHE_TTL = 3600; // 1 hour

  constructor() {
    super(prisma.users);
  }

  async register(data: {
    email: string;
    password: string;
    name: string;
  }) {
    // Check if user exists
    const existingUser = await this.model.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new ConflictError('Email already registered');
    }

    // Hash password
    const hashedPassword = await AuthHelper.hashPassword(data.password);

    // Create admin user
    const user = await this.model.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
      },
    });

    const userResponse = {
      id: user.id.toString(),
      email: user.email,
      name: user.name,
      email_verified_at: user.email_verified_at,
      created_at: user.created_at,
    };

    // Generate tokens
    const token = AuthHelper.generateToken({
      id: user.id.toString(),
      email: user.email,
      role: 'ADMIN',
    });

    const refreshToken = AuthHelper.generateRefreshToken({
      id: user.id.toString(),
    });

    return { user: userResponse, token, refreshToken };
  }

  async login(email: string, password: string) {
    // Find admin user
    const user = await this.model.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await AuthHelper.comparePassword(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Generate tokens
    const token = AuthHelper.generateToken({
      id: user.id.toString(),
      email: user.email,
      role: 'ADMIN',
    });

    const refreshToken = AuthHelper.generateRefreshToken({
      id: user.id.toString(),
    });

    // Remove password from response and convert BigInt
    const { password: _, id, ...userData } = user;

    return { 
      user: {
        id: id.toString(),
        ...userData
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

    const user = await this.model.findUnique({
      where: { id: BigInt(payload.id) },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    const token = AuthHelper.generateToken({
      id: user.id.toString(),
      email: user.email,
      role: 'ADMIN',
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
    const user = await this.model.findUnique({
      where: { id: BigInt(userId) },
      select: {
        id: true,
        email: true,
        name: true,
        email_verified_at: true,
        created_at: true,
        updated_at: true,
      },
    });

    if (!user) {
      throw new NotFoundError('Admin user not found');
    }

    const result = {
      id: user.id.toString(),
      email: user.email,
      name: user.name,
      email_verified_at: user.email_verified_at,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };

    // Store in cache
    await CacheHelper.set(cacheKey, result, this.CACHE_TTL);

    return result;
  }

  async updateProfile(userId: string, data: { name?: string }) {
    const user = await this.model.update({
      where: { id: BigInt(userId) },
      data,
    });

    const result = {
      id: user.id.toString(),
      email: user.email,
      name: user.name,
      email_verified_at: user.email_verified_at,
      updated_at: user.updated_at,
    };

    // Invalidate cache after update
    const cacheKey = CacheHelper.generateKey(this.CACHE_PREFIX, 'profile', userId);
    await CacheHelper.del(cacheKey);

    return result;
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string) {
    const user = await this.model.findUnique({
      where: { id: BigInt(userId) },
    });

    if (!user) {
      throw new NotFoundError('Admin user not found');
    }

    // Verify old password
    const isPasswordValid = await AuthHelper.comparePassword(oldPassword, user.password);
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

export default new AdminAuthService();
