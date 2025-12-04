import { prisma } from '../config/database';
import type { PaginationParams } from '../types';
import { PaginationHelper } from '../utils/pagination.helper';

export abstract class BaseService<T> {
  protected model: any;

  constructor(model: any) {
    this.model = model;
  }

  async findAll(params?: PaginationParams) {
    const { page, limit, sortBy, sortOrder } = PaginationHelper.getParams(params || {});
    const skip = PaginationHelper.getSkip(page, limit);

    const [items, total] = await Promise.all([
      this.model.findMany({
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.model.count(),
    ]);

    const meta = PaginationHelper.getMeta(page, limit, total);

    return { items, meta };
  }

  async findById(id: string): Promise<T | null> {
    return this.model.findUnique({
      where: { id },
    });
  }

  async create(data: any): Promise<T> {
    return this.model.create({
      data,
    });
  }

  async update(id: string, data: any): Promise<T> {
    return this.model.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<T> {
    return this.model.delete({
      where: { id },
    });
  }

  async exists(where: any): Promise<boolean> {
    const count = await this.model.count({ where });
    return count > 0;
  }
}

export default BaseService;
