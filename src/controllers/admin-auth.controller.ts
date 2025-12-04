import { Context } from 'elysia';
import { BaseController } from './base.controller';
import adminAuthService from '../services/admin-auth.service';
import { ResponseHelper } from '../utils/response.helper';
import { AppError } from '../utils/errors';

export class AdminAuthController extends BaseController {
  async register(context: Context) {
    try {
      const body = context.body as any;
      const result = await adminAuthService.register(body);
      
      this.setStatusCode(context, 201);
      return ResponseHelper.created(result, 'Admin registration successful');
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }

  async login(context: Context) {
    try {
      const { email, password } = context.body as any;
      const result = await adminAuthService.login(email, password);
      
      return ResponseHelper.success(result, 'Login successful');
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }

  async refreshToken(context: Context) {
    try {
      const { refreshToken } = context.body as any;
      const result = await adminAuthService.refreshToken(refreshToken);
      
      return ResponseHelper.success(result, 'Token refreshed successfully');
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }

  async getProfile(context: Context) {
    try {
      const userId = this.getUserId(context);
      const result = await adminAuthService.getProfile(userId);
      
      return ResponseHelper.success(result);
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }

  async updateProfile(context: Context) {
    try {
      const userId = this.getUserId(context);
      const body = context.body as any;
      const result = await adminAuthService.updateProfile(userId, body);
      
      return ResponseHelper.updated(result, 'Profile updated successfully');
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }

  async changePassword(context: Context) {
    try {
      const userId = this.getUserId(context);
      const { oldPassword, newPassword } = context.body as any;
      const result = await adminAuthService.changePassword(userId, oldPassword, newPassword);
      
      return ResponseHelper.success(result);
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }
}

export default new AdminAuthController();
