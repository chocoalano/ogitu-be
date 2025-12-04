import type { ApiResponse, PaginationMeta } from '../types';

export class ResponseHelper {
  static success<T>(data: T, message?: string): ApiResponse<T> {
    return {
      success: true,
      message: message || 'Success',
      data,
    };
  }

  static error(message: string, errors?: any): ApiResponse {
    return {
      success: false,
      message,
      errors,
    };
  }

  static paginated<T>(
    data: T[],
    meta: PaginationMeta,
    message?: string
  ): ApiResponse<T[]> {
    return {
      success: true,
      message: message || 'Success',
      data,
      meta,
    };
  }

  static created<T>(data: T, message?: string): ApiResponse<T> {
    return {
      success: true,
      message: message || 'Created successfully',
      data,
    };
  }

  static updated<T>(data: T, message?: string): ApiResponse<T> {
    return {
      success: true,
      message: message || 'Updated successfully',
      data,
    };
  }

  static deleted(message?: string): ApiResponse {
    return {
      success: true,
      message: message || 'Deleted successfully',
    };
  }
}

export default ResponseHelper;
