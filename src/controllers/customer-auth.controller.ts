import { Context } from 'elysia';
import { BaseController } from './base.controller';
import customerAuthService from '../services/customer-auth.service';
import { ResponseHelper } from '../utils/response.helper';
import { AppError } from '../utils/errors';

export class CustomerAuthController extends BaseController {
  async register(context: Context) {
    try {
      const body = context.body as any;
      const result = await customerAuthService.register(body);
      
      this.setStatusCode(context, 201);
      return ResponseHelper.created(result, 'Customer registration successful');
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }

  async login(context: Context) {
    try {
      const { email, password } = context.body as any;
      const result = await customerAuthService.login(email, password);
      
      return ResponseHelper.success(result, 'Login successful');
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }

  async refreshToken(context: Context) {
    try {
      const { refreshToken } = context.body as any;
      const result = await customerAuthService.refreshToken(refreshToken);
      
      return ResponseHelper.success(result, 'Token refreshed successfully');
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }

  async getProfile(context: Context) {
    try {
      const userId = this.getUserId(context);
      const result = await customerAuthService.getProfile(userId);
      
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
      const result = await customerAuthService.updateProfile(userId, body);
      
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
      const result = await customerAuthService.changePassword(userId, oldPassword, newPassword);
      
      return ResponseHelper.success(result);
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }
}

export default new CustomerAuthController();
