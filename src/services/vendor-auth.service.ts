import { BaseService } from './base.service';
import { prisma } from '../config/database';
import { AuthHelper } from '../utils/auth.helper';
import { ConflictError, UnauthorizedError, NotFoundError } from '../utils/errors';
import { CacheHelper } from '../utils/cache.helper';

export class VendorAuthService extends BaseService<any> {
  private readonly CACHE_PREFIX = 'vendor';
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
    company_name: string;
    npwp?: string;
    company_phone?: string;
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

    // Generate unique vendor code with retry mechanism
    let customerCode: string = '';
    let isUnique = false;
    let attempts = 0;
    const maxAttempts = 5;

    while (!isUnique && attempts < maxAttempts) {
      // Get the last vendor customer
      const lastCustomer = await prisma.customers.findFirst({
        where: {
          customer_code: {
            startsWith: 'VND-',
          },
        },
        orderBy: { created_at: 'desc' },
        select: { customer_code: true },
      });

      let nextNumber = 1;
      if (lastCustomer?.customer_code) {
        const match = lastCustomer.customer_code.match(/VND-(\d+)/);
        if (match) {
          nextNumber = parseInt(match[1]) + 1;
        }
      }

      customerCode = `VND-${nextNumber.toString().padStart(5, '0')}`;

      // Check if this code already exists
      const existing = await prisma.customers.findUnique({
        where: { customer_code: customerCode },
      });

      if (!existing) {
        isUnique = true;
      } else {
        // If exists, add random suffix
        const random = Math.floor(Math.random() * 1000);
        customerCode = `VND-${nextNumber.toString().padStart(5, '0')}-${random}`;
        isUnique = true;
      }

      attempts++;
    }

    if (!isUnique) {
      throw new Error('Failed to generate unique vendor code');
    }

    // Create customer with vendor profile

    // Create customer with vendor profile
    const customer = await prisma.$transaction(async (tx) => {
      // Create customer
      const newCustomer = await tx.customers.create({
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

      // Create vendor profile
      const vendor = await tx.vendors.create({
        data: {
          customer_id: newCustomer.id,
          company_name: data.company_name,
          npwp: data.npwp,
          phone: data.company_phone || data.phone,
          status: 'pending',
        },
      });

      return { ...newCustomer, vendor };
    });

    // Generate tokens
    const token = AuthHelper.generateToken({
      id: customer.id.toString(),
      email: customer.email,
      role: 'VENDOR',
      vendorId: customer.vendor.id.toString(),
    });

    const refreshToken = AuthHelper.generateRefreshToken({
      id: customer.id.toString(),
    });

    // Remove password from response and convert BigInt
    const { password: _, id, ...customerData } = customer;
    const vendorData = {id: customer.vendor.id.toString(),
      customer_id: customer.vendor.customer_id.toString(),
      company_name: customer.vendor.company_name,
      npwp: customer.vendor.npwp,
      phone: customer.vendor.phone,
      status: customer.vendor.status,
      created_at: customer.vendor.created_at,
      updated_at: customer.vendor.updated_at,
    };

    return { 
      user: { 
        id: id.toString(), 
        ...customerData,
        vendor: vendorData
      }, 
      token, 
      refreshToken 
    };
  }

  async login(email: string, password: string) {
    // Find customer with vendor profile
    const customer = await this.model.findUnique({
      where: { email },
      include: {
        vendors: {
          include: {
            shops: {
              select: {
                id: true,
                name: true,
                status: true,
              },
            },
          },
        },
      },
    });

    if (!customer) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Check if customer has vendor profile
    if (!customer.vendors || customer.vendors.length === 0) {
      throw new UnauthorizedError('Not authorized as vendor');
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

    const vendor = customer.vendors[0];

    // Generate tokens
    const token = AuthHelper.generateToken({
      id: customer.id.toString(),
      email: customer.email,
      role: 'VENDOR',
      vendorId: vendor.id.toString(),
    });

    const refreshToken = AuthHelper.generateRefreshToken({
      id: customer.id.toString(),
    });

    // Remove password from response and convert BigInt
    const { password: _, id, vendors, ...customerData } = customer;
    
    const vendorsData = vendors.map((v: { id: { toString: () => any; }; customer_id: { toString: () => any; }; company_name: any; npwp: any; phone: any; status: any; created_at: any; updated_at: any; shops: any[]; }) => ({id: v.id.toString(),
      customer_id: v.customer_id.toString(),
      company_name: v.company_name,
      npwp: v.npwp,
      phone: v.phone,
      status: v.status,
      created_at: v.created_at,
      updated_at: v.updated_at,
      shops: v.shops.map(s => ({id: s.id.toString(),
        name: s.name,
        status: s.status,
      })),
    }));

    return { 
      user: { 
        id: id.toString(), 
        ...customerData,
        vendors: vendorsData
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
      include: {
        vendors: true,
      },
    });

    if (!customer || customer.status !== 'active' || !customer.vendors?.length) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    const vendor = customer.vendors[0];

    const token = AuthHelper.generateToken({
      id: customer.id.toString(),
      email: customer.email,
      role: 'VENDOR',
      vendorId: vendor.id.toString(),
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
        vendors: {
          include: {
            shops: {
              select: {
                id: true,
                name: true,
                slug: true,
                status: true,
                created_at: true,
              },
            },
          },
        },
      },
    });

    if (!customer) {
      throw new NotFoundError('Vendor not found');
    }

    const vendorsData = customer.vendors.map((v: { id: { toString: () => any; }; customer_id: { toString: () => any; }; company_name: any; npwp: any; phone: any; status: any; created_at: any; updated_at: any; shops: { id: { toString: () => any; }; name: any; slug: any; status: any; created_at: any; }[]; }) => ({
      id: v.id.toString(),
      customer_id: v.customer_id.toString(),
      company_name: v.company_name,
      npwp: v.npwp,
      phone: v.phone,
      status: v.status,
      created_at: v.created_at,
      updated_at: v.updated_at,
      shops: v.shops.map((s: { id: { toString: () => any; }; name: any; slug: any; status: any; created_at: any; }) => ({
        id: s.id.toString(),
        name: s.name,
        slug: s.slug,
        status: s.status,
        created_at: s.created_at,
      })),
    }));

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
      vendors: vendorsData,
    };

    // Store in cache
    await CacheHelper.set(cacheKey, result, this.CACHE_TTL);

    return result;
  }

  async updateProfile(userId: string, data: { 
    name?: string; 
    phone?: string; 
    dob?: Date | string;
    company_name?: string;
    npwp?: string;
    company_phone?: string;
  }) {
    const customer = await prisma.$transaction(async (tx) => {
      // Update customer
      const updatedCustomer = await tx.customers.update({
        where: { id: BigInt(userId) },
        data: {
          name: data.name,
          phone: data.phone,
          dob: data.dob ? new Date(data.dob) : undefined,
        },
      });

      // Update vendor if company details provided
      if (data.company_name || data.npwp || data.company_phone) {
        await tx.vendors.updateMany({
          where: { customer_id: BigInt(userId) },
          data: {
            company_name: data.company_name,
            npwp: data.npwp,
            phone: data.company_phone,
          },
        });
      }

      return tx.customers.findUnique({
        where: { id: BigInt(userId) },
        include: {
          vendors: true,
        },
      });
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    const vendorsData = customer.vendors.map(v => ({
      id: v.id.toString(),
      customer_id: v.customer_id.toString(),
      company_name: v.company_name,
      npwp: v.npwp,
      phone: v.phone,
      status: v.status,
      created_at: v.created_at,
      updated_at: v.updated_at,
    }));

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
      vendors: vendorsData,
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
      throw new NotFoundError('Vendor not found');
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

export default new VendorAuthService();
