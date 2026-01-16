import {
  createSuccessResponse,
  createErrorResponse,
  ERROR_CODES,
  IPCResponse
} from '../../../shared/ipc'
import { Product } from '../../../shared/types'
import { ProductRepository } from '../../database/repositories/ProductRepository'

/**
 * Handler for getting all products
 */
export async function getAllProductsHandler(): Promise<IPCResponse<Product[]>> {
  const productRepo = ProductRepository.getInstance()

  try {
    const products = productRepo.findAll()
    return createSuccessResponse(products, 'تم جلب المنتجات بنجاح')
  } catch (error) {
    return createErrorResponse(
      ERROR_CODES.DATABASE_ERROR,
      'فشل في جلب المنتجات',
      error instanceof Error ? error.message : undefined
    )
  }
}
