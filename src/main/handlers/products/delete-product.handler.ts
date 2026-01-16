import {
  createSuccessResponse,
  createErrorResponse,
  ERROR_CODES,
  ProductDeleteRequest,
  ProductDeleteResponse
} from '../../../shared/ipc'
import { ProductRepository } from '../../database/repositories/ProductRepository'

/**
 * Handler for deleting a product
 */
export async function deleteProductHandler(
  _event: Electron.IpcMainInvokeEvent,
  request: ProductDeleteRequest
): Promise<ProductDeleteResponse> {
  const productRepo = ProductRepository.getInstance()

  try {
    const existing = productRepo.findById(request.id)
    if (!existing) {
      return createErrorResponse(ERROR_CODES.PRODUCT_NOT_FOUND, 'المنتج غير موجود')
    }

    const deleted = productRepo.delete(request.id)
    if (deleted) {
      return createSuccessResponse({ id: request.id }, 'تم حذف المنتج بنجاح')
    } else {
      return createErrorResponse(ERROR_CODES.DATABASE_ERROR, 'فشل في حذف المنتج')
    }
  } catch (error) {
    console.error('Error deleting product:', error)
    return createErrorResponse(
      ERROR_CODES.DATABASE_ERROR,
      'فشل في حذف المنتج',
      error instanceof Error ? error.message : undefined
    )
  }
}
