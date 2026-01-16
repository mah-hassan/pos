import {
  createSuccessResponse,
  createErrorResponse,
  ERROR_CODES,
  ProductGetResponse
} from '../../../shared/ipc'
import { ProductRepository } from '../../database/repositories/ProductRepository'

/**
 * Handler for getting a product by ID
 */
export async function getProductHandler(
  _event: Electron.IpcMainInvokeEvent,
  request: { id: number }
): Promise<ProductGetResponse> {
  const productRepo = ProductRepository.getInstance()

  try {
    const product = productRepo.findById(request.id)

    if (!product) {
      return createErrorResponse(ERROR_CODES.PRODUCT_NOT_FOUND, 'المنتج غير موجود')
    }

    return createSuccessResponse(product, 'تم جلب المنتج بنجاح')
  } catch (error) {
    console.error('Error getting product:', error)
    return createErrorResponse(
      ERROR_CODES.DATABASE_ERROR,
      'فشل في جلب المنتج',
      error instanceof Error ? error.message : undefined
    )
  }
}
