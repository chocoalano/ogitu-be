import { Context } from 'elysia';
import { BaseController } from './base.controller';
import vendorAuthService from '../services/vendor-auth.service';
import { ResponseHelper } from '../utils/response.helper';
import { AppError } from '../utils/errors';

export class VendorAuthController extends BaseController {
  async register(context: Context) {
    try {
      const body = context.body as any;
      const result = await vendorAuthService.register(body);
      
      this.setStatusCode(context, 201);
      return ResponseHelper.created(result, 'Vendor registration successful. Your account is pending approval.');
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }

  async login(context: Context) {
    try {
      const { email, password } = context.body as any;
      const result = await vendorAuthService.login(email, password);
      
      return ResponseHelper.success(result, 'Login successful');
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }

  async refreshToken(context: Context) {
    try {
      const { refreshToken } = context.body as any;
      const result = await vendorAuthService.refreshToken(refreshToken);
      
      return ResponseHelper.success(result, 'Token refreshed successfully');
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }

  async getProfile(context: Context) {
    try {
      const userId = this.getUserId(context);
      const result = await vendorAuthService.getProfile(userId);
      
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
      const result = await vendorAuthService.updateProfile(userId, body);
      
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
      const result = await vendorAuthService.changePassword(userId, oldPassword, newPassword);
      
      return ResponseHelper.success(result);
    } catch (error) {
      this.setStatusCode(context, error instanceof AppError ? error.statusCode : 500);
      return this.handleError(error);
    }
  }
}

export default new VendorAuthController();
