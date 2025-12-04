import { describe, expect, it, beforeAll, afterAll } from 'bun:test';
import app from '../src/index';
import { prisma } from '../src/config/database';
import bcrypt from 'bcryptjs';

describe('Admin Authentication', () => {
  const testAdmin = {
    email: `admin${Date.now()}@ogitu.com`,
    password: 'Admin123456!',
    name: 'Test Admin'
  };

  let accessToken: string;

  beforeAll(async () => {
    // Create test admin user (role is handled in JWT token, not in DB)
    const hashedPassword = await bcrypt.hash(testAdmin.password, 10);
    await prisma.users.create({
      data: {
        email: testAdmin.email,
        password: hashedPassword,
        name: testAdmin.name,
      },
    });
  });

  afterAll(async () => {
    // Cleanup: delete test admin
    await prisma.users.deleteMany({
      where: { email: testAdmin.email }
    });
  });

  describe('POST /api/v1/auth/admin/login', () => {
    it('should login admin successfully', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/admin/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: testAdmin.email,
            password: testAdmin.password,
          }),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data.data).toHaveProperty('user');
      expect(data.data).toHaveProperty('token');
      expect(data.data).toHaveProperty('refreshToken');
      expect(data.data.user.email).toBe(testAdmin.email);
      expect(data.data.user.name).toBe(testAdmin.name);
      
      accessToken = data.data.token;
    });

    it('should fail login with incorrect password', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/admin/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: testAdmin.email,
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
        new Request('http://localhost:3001/api/v1/auth/admin/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: 'nonexistent@ogitu.com',
            password: 'Admin123456!',
          }),
        })
      );

      expect(response.status).toBe(401);
      const data = await response.json();
      expect(data).toHaveProperty('success', false);
    });

    it('should fail validation when email is missing', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/admin/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            password: 'Admin123456!',
          }),
        })
      );

      expect(response.status).toBe(422);
      const data = await response.json();
      expect(data).toHaveProperty('errors');
    });
  });

  describe('GET /api/v1/auth/admin/profile', () => {
    it('should get admin profile with valid token', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/admin/profile', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data.data).toHaveProperty('email', testAdmin.email);
      expect(data.data).toHaveProperty('name', testAdmin.name);
      // Role is stored in JWT token, not in database
    });

    it('should fail without authorization header', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/admin/profile', {
          method: 'GET',
        })
      );

      expect(response.status).toBe(401);
    });

    it('should fail with invalid token', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/admin/profile', {
          method: 'GET',
          headers: {
            'Authorization': 'Bearer invalid-token',
          },
        })
      );

      expect(response.status).toBe(401);
    });
  });

  describe('PUT /api/v1/auth/admin/profile', () => {
    it('should update admin profile successfully', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/admin/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            name: 'Updated Admin Name',
          }),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data.data.name).toBe('Updated Admin Name');
    });

    it('should fail without authorization', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/admin/profile', {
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

  describe('POST /api/v1/auth/admin/change-password', () => {
    it('should change password successfully', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/admin/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            oldPassword: testAdmin.password,
            newPassword: 'NewAdmin123456!',
          }),
        })
      );

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
    });

    it('should fail with incorrect old password', async () => {
      const response = await app.handle(
        new Request('http://localhost:3001/api/v1/auth/admin/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            oldPassword: 'WrongPassword123!',
            newPassword: 'NewAdmin123456!',
          }),
        })
      );

      expect(response.status).toBe(401);
      const data = await response.json();
      expect(data).toHaveProperty('success', false);
    });
  });
});
