/**
 * Unified IPC Communication System
 * Provides type-safe request/response patterns for Electron IPC
 */

// ============================================
// Base Types
// ============================================

/**
 * Generic success response wrapper
 */
export interface SuccessResponse<T = unknown> {
  success: true
  data: T
  message?: string
  timestamp: number
}

/**
 * Generic error response wrapper
 */
export interface ErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details?: unknown
  }
  timestamp: number
}

/**
 * Union type for all responses
 */
export type IPCResponse<T = unknown> = SuccessResponse<T> | ErrorResponse

// ============================================
// IPC Channel Names
// ============================================

export const IPC_CHANNELS = {
  // Product operations
  PRODUCT_CREATE: 'product:create',
  PRODUCT_UPDATE: 'product:update',
  PRODUCT_DELETE: 'product:delete',
  PRODUCT_GET: 'product:get',
  PRODUCT_GET_ALL: 'product:get-all',
  PRODUCT_SEARCH: 'product:search',
  PRODUCT_GET_BY_BARCODE: 'product:get-by-barcode',
  PRODUCT_UPDATE_STOCK: 'product:update-stock',

  // Invoice operations
  INVOICE_CREATE: 'invoice:create',
  INVOICE_UPDATE: 'invoice:update',
  INVOICE_GET: 'invoice:get',
  INVOICE_GET_ALL: 'invoice:get-all',

  // Stock operations
  STOCK_UPDATE: 'stock:update',
  STOCK_ADJUST: 'stock:adjust',
  STOCK_GET_LOW: 'stock:get-low',

  // Sale operations
  SALE_CREATE: 'sale:create',
  SALE_GET: 'sale:get',
  SALE_GET_ALL: 'sale:get-all',
  SALE_GET_BY_DATE: 'sale:get-by-date',

  // System operations
  PING: 'system:ping',
  GET_APP_INFO: 'system:app-info',
  BACKUP_DATABASE: 'system:backup-database',
  AUTO_BACKUP: 'system:auto-backup',
  RESTORE_DATABASE: 'system:restore-database',
  CLEANUP_OLD_INVOICES: 'system:cleanup-old-invoices',
  GET_REPORTS: 'system:get-reports'
} as const

export type IPCChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS]

// ============================================
// Error Codes
// ============================================

export const ERROR_CODES = {
  // General
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  INVALID_REQUEST: 'INVALID_REQUEST',
  NOT_FOUND: 'NOT_FOUND',

  // Product errors
  PRODUCT_NOT_FOUND: 'PRODUCT_NOT_FOUND',
  PRODUCT_ALREADY_EXISTS: 'PRODUCT_ALREADY_EXISTS',
  PRODUCT_VALIDATION_ERROR: 'PRODUCT_VALIDATION_ERROR',

  // Stock errors
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
  STOCK_UPDATE_FAILED: 'STOCK_UPDATE_FAILED',

  // Sale errors
  SALE_CREATION_FAILED: 'SALE_CREATION_FAILED',
  SALE_NOT_FOUND: 'SALE_NOT_FOUND',

  // Database errors
  DATABASE_ERROR: 'DATABASE_ERROR',
  DB_CONNECTION_ERROR: 'DB_CONNECTION_ERROR',
  DUPLICATE_ENTRY: 'DUPLICATE_ENTRY'
} as const

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES]

// ============================================
// Request/Response Types for each channel
// ============================================

import { Product, ProductStockDisplay, Sale } from './types'

// Product operations
export type ProductCreateRequest = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>

export type ProductUpdateRequest = Partial<Product> & { id: number }

export interface ProductDeleteRequest {
  id: number
}

export interface ProductGetRequest {
  id: number
}

export interface ProductSearchRequest {
  query?: string
  barcode?: string
  measurementType?: Product['measurementType']
  saleType?: Product['saleType']
  lowStockOnly?: boolean
}

// Stock operations
export interface StockUpdateRequest {
  productId: number
  stockType: 'sale' | 'inventory'
  quantity: number // New absolute quantity
  reason?: string
}

export interface StockAdjustRequest {
  productId: number
  stockType: 'sale' | 'inventory'
  adjustment: number // Positive to add, negative to subtract
  reason?: string
}

// Sale operations
export interface SaleCreateRequest {
  sale: Omit<Sale, 'id' | 'timestamp'>
}

export interface SaleGetRequest {
  id: number
}

export interface SaleGetByDateRequest {
  startDate: Date
  endDate: Date
}

// ============================================
// Response Data Types
// ============================================

export type ProductCreateResponse = IPCResponse<Product>
export type ProductUpdateResponse = IPCResponse<Product>
export type ProductDeleteResponse = IPCResponse<{ id: number }>
export type ProductGetResponse = IPCResponse<Product>
export type ProductGetAllResponse = IPCResponse<ProductStockDisplay[]>
export type ProductSearchResponse = IPCResponse<ProductStockDisplay[]>

export type StockUpdateResponse = IPCResponse<Product>
export type StockAdjustResponse = IPCResponse<Product>
export type StockGetLowResponse = IPCResponse<ProductStockDisplay[]>

export type SaleCreateResponse = IPCResponse<Sale>
export type SaleGetResponse = IPCResponse<Sale>
export type SaleGetAllResponse = IPCResponse<Sale[]>
export type SaleGetByDateResponse = IPCResponse<Sale[]>

export type PingResponse = IPCResponse<{ message: string }>
export type AppInfoResponse = IPCResponse<{ name: string; version: string }>

// ============================================
// Helper Functions
// ============================================

/**
 * Create a success response
 */
export function createSuccessResponse<T>(data: T, message?: string): SuccessResponse<T> {
  return {
    success: true,
    data,
    message,
    timestamp: Date.now()
  }
}

/**
 * Create an error response
 */
export function createErrorResponse(
  code: ErrorCode,
  message: string,
  details?: unknown
): ErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      details
    },
    timestamp: Date.now()
  }
}

/**
 * Type guard to check if response is successful
 */
export function isSuccessResponse<T>(response: IPCResponse<T>): response is SuccessResponse<T> {
  return response.success === true
}

/**
 * Type guard to check if response is an error
 */
export function isErrorResponse(response: IPCResponse): response is ErrorResponse {
  return response.success === false
}

/**
 * Handle IPC response with callbacks
 */
export function handleIPCResponse<T>(
  response: IPCResponse<T>,
  handlers: {
    onSuccess: (data: T) => void
    onError: (code: string, message: string, details?: unknown) => void
  }
): void {
  if (isSuccessResponse(response)) {
    handlers.onSuccess(response.data)
  } else {
    handlers.onError(response.error.code, response.error.message, response.error.details)
  }
}
