import { BaseService } from './base.service';
import { prisma } from '../config/database';
import { AuthHelper } from '../utils/auth.helper';
import { ConflictError, UnauthorizedError, NotFoundError } from '../utils/errors';

export class AuthService extends BaseService<any> {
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

    // Generate unique customer code
    const customerCode = `CUST${Date.now()}${Math.floor(Math.random() * 1000)}`;

    // Create customer
    const customer = await this.model.create({
      data: {
        customer_code: customerCode,
        name: data.name,
        email: data.email,
        phone: data.phone,
        dob: data.dob,
        password: hashedPassword,
        status: 'active',
      },
      select: {
        id: true,
        customer_code: true,
        email: true,
        name: true,
        phone: true,
        dob: true,
        status: true,
        created_at: true,
      },
    });

    // Generate tokens
    const token = AuthHelper.generateToken({
      id: customer.id.toString(),
      email: customer.email,
      role: 'CUSTOMER',
    });

    const refreshToken = AuthHelper.generateRefreshToken({
      id: customer.id.toString(),
    });

    return { user: customer, token, refreshToken };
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

    // Remove password from response
    const { password: _, ...customerWithoutPassword } = customer;

    return { user: customerWithoutPassword, token, refreshToken };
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
        vendors: {
          select: {
            id: true,
            company_name: true,
            status: true,
          },
        },
      },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    return customer;
  }

  async updateProfile(userId: string, data: { name?: string; phone?: string; dob?: Date }) {
    const customer = await this.model.update({
      where: { id: BigInt(userId) },
      data,
      select: {
        id: true,
        customer_code: true,
        email: true,
        name: true,
        phone: true,
        dob: true,
        status: true,
        updated_at: true,
      },
    });

    return customer;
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

    return { message: 'Password changed successfully' };
  }
}

export default new AuthService();
