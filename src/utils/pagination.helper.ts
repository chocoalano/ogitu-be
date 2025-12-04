import type { PaginationParams, PaginationMeta } from '../types';
import { appConfig } from '../config/app';

export class PaginationHelper {
  static getParams(query: any): Required<PaginationParams> {
    const page = Math.max(1, parseInt(query.page) || 1);
    const limit = Math.min(
      appConfig.pagination.maxPageSize,
      Math.max(1, parseInt(query.limit) || appConfig.pagination.defaultPageSize)
    );
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = (query.sortOrder?.toLowerCase() === 'asc' ? 'asc' : 'desc') as 'asc' | 'desc';

    return { page, limit, sortBy, sortOrder };
  }

  static getMeta(
    page: number,
    limit: number,
    totalItems: number
  ): PaginationMeta {
    const totalPages = Math.ceil(totalItems / limit);
    
    return {
      currentPage: page,
      pageSize: limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };
  }

  static getSkip(page: number, limit: number): number {
    return (page - 1) * limit;
  }
}

export default PaginationHelper;
