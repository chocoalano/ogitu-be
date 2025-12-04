import { describe, expect, it, beforeAll, afterAll } from 'bun:test';
import app from '../src/index';
import { prisma } from '../src/config/database';

describe('Customer Authentication', () => {
  const testCustomer = {
    email: `test${Date.now()}@example.com`,
    password: 'Test123456!',
    name: 'Test Customer'
  };

  let accessToken: string;
  let refreshToken: string;

  afterAll(async () => {
    // Cleanup: delete test customer
    await prisma.customers.deleteMany({
      where: { email: testCustomer.email }
    });
  });

  describe('POST /api/v1/auth/customer/register', () => {
    it('should register a new customer successfully', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(testCustomer),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data).toHaveProperty('success', true);
      expect(data).toHaveProperty('message');
      expect(data.data).toHaveProperty('user');
      expect(data.data).toHaveProperty('token');
      expect(data.data).toHaveProperty('refreshToken');
      expect(data.data.user.email).toBe(testCustomer.email);
      
      accessToken = data.data.token;
      refreshToken = data.data.refreshToken;
    });

    it('should fail when registering with existing email', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(testCustomer),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(409);
      expect(data).toHaveProperty('success', false);
    });

    it('should fail validation when email is missing', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            password: 'Test123456!',
            name: 'Test Customer'
          }),
        })
      );

      expect(response.status).toBe(422);
      const data = await response.json();
      expect(data).toHaveProperty('message');
      expect(data).toHaveProperty('errors');
      expect(data.errors).toHaveProperty('email');
    });

    it('should fail validation when password is too short', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: 'test@example.com',
            password: '12345',
            name: 'Test Customer'
          }),
        })
      );

      expect(response.status).toBe(422);
      const data = await response.json();
      expect(data.errors).toHaveProperty('password');
    });
  });

  describe('POST /api/v1/auth/customer/login', () => {
    it('should login successfully with correct credentials', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: testCustomer.email,
            password: testCustomer.password,
          }),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data.data).toHaveProperty('user');
      expect(data.data).toHaveProperty('token');
      expect(data.data).toHaveProperty('refreshToken');
    });

    it('should fail login with incorrect password', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: testCustomer.email,
            password: 'WrongPassword123!',
          }),
        })
      );

      expect(response.status).toBe(401);
      const data = await response.json();
      expect(data).toHaveProperty('success', false);
    });

    it('should fail login with non-existent email', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: 'nonexistent@example.com',
            password: 'Test123456!',
          }),
        })
      );

      expect(response.status).toBe(401);
      const data = await response.json();
      expect(data).toHaveProperty('success', false);
    });
  });

  describe('POST /api/v1/auth/customer/refresh', () => {
    it('should refresh access token successfully', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/refresh', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            refreshToken: refreshToken,
          }),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data.data).toHaveProperty('token');
    });

    it('should fail with invalid refresh token', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/refresh', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            refreshToken: 'invalid-token',
          }),
        })
      );

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/auth/customer/profile', () => {
    it('should get customer profile with valid token', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/profile', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data.data).toHaveProperty('email', testCustomer.email);
      expect(data.data).toHaveProperty('name', testCustomer.name);
    });

    it('should fail without authorization header', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/profile', {
          method: 'GET',
        })
      );

      expect(response.status).toBe(401);
    });

    it('should fail with invalid token', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/profile', {
          method: 'GET',
          headers: {
            'Authorization': 'Bearer invalid-token',
          },
        })
      );

      expect(response.status).toBe(401);
    });
  });

  describe('PUT /api/v1/auth/customer/profile', () => {
    it('should update customer profile successfully', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            name: 'Updated Test Customer',
            phone: '+6281234567890',
          }),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data.data.name).toBe('Updated Test Customer');
      expect(data.data.phone).toBe('+6281234567890');
    });

    it('should fail without authorization', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: 'Updated Name',
          }),
        })
      );

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/v1/auth/customer/change-password', () => {
    it('should change password successfully', async () => {
      const newPassword = 'NewTest123456!';
      
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            oldPassword: testCustomer.password,
            newPassword: newPassword,
          }),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);

      // Update password for cleanup
      testCustomer.password = newPassword;
    });

    it('should fail with incorrect old password', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            oldPassword: 'WrongPassword123!',
            newPassword: 'NewTest123456!',
          }),
        })
      );

      expect(response.status).toBe(401);
      const data = await response.json();
      expect(data).toHaveProperty('success', false);
    });

    it('should fail without authorization', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/customer/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            oldPassword: 'Test123456!',
            newPassword: 'NewTest123456!',
          }),
        })
      );

      expect(response.status).toBe(401);
    });
  });
});
