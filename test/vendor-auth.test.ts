import { describe, expect, it, beforeAll, afterAll } from 'bun:test';
import app from '../src/index';
import { prisma } from '../src/config/database';

describe('Vendor Authentication', () => {
  const testVendor = {
    email: `vendor${Date.now()}@example.com`,
    password: 'Vendor123456!',
    name: 'Test Vendor Owner',
    phone: '+6281234567890',
    company_name: 'Test Vendor Shop',
    npwp: '12.345.678.9-012.345',
    company_phone: '+62217654321'
  };

  let accessToken: string;
  let refreshToken: string;

  afterAll(async () => {
    // Cleanup: delete test vendor and customer
    const customer = await prisma.customers.findUnique({
      where: { email: testVendor.email },
      include: { vendors: true }
    });

    if (customer?.vendors && customer.vendors.length > 0) {
      await prisma.vendors.delete({
        where: { id: customer.vendors[0].id }
      });
    }

    await prisma.customers.deleteMany({
      where: { email: testVendor.email }
    });
  });

  describe('POST /api/v1/auth/vendor/register', () => {
    it('should register a new vendor successfully', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/vendor/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(testVendor),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data).toHaveProperty('success', true);
      expect(data.data).toHaveProperty('user');
      expect(data.data).toHaveProperty('token');
      expect(data.data).toHaveProperty('refreshToken');
      expect(data.data.user.email).toBe(testVendor.email);
      
      accessToken = data.data.token;
      refreshToken = data.data.refreshToken;
    });

    it('should fail when registering with existing email', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/vendor/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(testVendor),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(409);
      expect(data).toHaveProperty('success', false);
    });

    it('should fail validation when company_name is missing', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/vendor/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: 'newvendor@example.com',
            password: 'Vendor123456!',
            name: 'Test Vendor'
          }),
        })
      );

      expect(response.status).toBe(422);
      const data = await response.json();
      expect(data).toHaveProperty('errors');
    });
  });

  describe('POST /api/v1/auth/vendor/login', () => {
    it('should login vendor successfully', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/vendor/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: testVendor.email,
            password: testVendor.password,
          }),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data.data).toHaveProperty('user');
      expect(data.data).toHaveProperty('token');
    });

    it('should fail login with incorrect password', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/vendor/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: testVendor.email,
            password: 'WrongPassword123!',
          }),
        })
      );

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/auth/vendor/profile', () => {
    it('should get vendor profile with shop information', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/vendor/profile', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data.data).toHaveProperty('email', testVendor.email);
      expect(data.data).toHaveProperty('vendors');
      expect(Array.isArray(data.data.vendors)).toBe(true);
      if (data.data.vendors.length > 0) {
        expect(data.data.vendors[0]).toHaveProperty('company_name');
      }
    });

    it('should fail without authorization', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/vendor/profile', {
          method: 'GET',
        })
      );

      expect(response.status).toBe(401);
    });
  });

  describe('PUT /api/v1/auth/vendor/profile', () => {
    it('should update vendor profile and company info', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/vendor/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            name: 'Updated Vendor Owner',
            company_name: 'Updated Vendor Shop',
          }),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data.data.name).toBe('Updated Vendor Owner');
    });
  });
});
