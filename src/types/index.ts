export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: any;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface RequestContext {
  user?: {
    id: string;
    email: string;
    role: string;
    vendorId?: string;
  };
}

export interface CustomerProfile {
  id: bigint;
  customer_code: string;
  name: string;
  email: string;
  phone: string | null;
  dob: Date | null;
  status: 'active' | 'inactive' | 'suspended';
  created_at: Date | null;
  updated_at: Date | null;
}

export interface VendorProfile {
  id: bigint;
  customer_id: bigint;
  company_name: string;
  npwp: string | null;
  phone: string | null;
  status: 'pending' | 'active' | 'inactive' | 'suspended';
  created_at: Date | null;
  updated_at: Date | null;
}
