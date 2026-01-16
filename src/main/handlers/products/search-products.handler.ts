import {
  createSuccessResponse,
  createErrorResponse,
  ERROR_CODES,
  ProductSearchRequest,
  IPCResponse
} from '../../../shared/ipc'
import { Product } from '../../../shared/types'
import { ProductRepository } from '../../database/repositories/ProductRepository'

/**
 * Handler for searching products
 */
export async function searchProductsHandler(
  _event: Electron.IpcMainInvokeEvent,
  request: ProductSearchRequest
): Promise<IPCResponse<Product[]>> {
  const productRepo = ProductRepository.getInstance()

  try {
    const products = productRepo.search(request.query, request.barcode)
    return createSuccessResponse(products, 'تم البحث بنجاح')
  } catch (error) {
    return createErrorResponse(
      ERROR_CODES.DATABASE_ERROR,
      'فشل في البحث',
      error instanceof Error ? error.message : undefined
    )
  }
}
