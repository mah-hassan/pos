import {
  createSuccessResponse,
  createErrorResponse,
  ERROR_CODES,
  ProductUpdateRequest,
  ProductUpdateResponse
} from '../../../shared/ipc'
import { ProductRepository } from '../../database/repositories/ProductRepository'

/**
 * Handler for updating a product
 */
export async function updateProductHandler(
  _event: Electron.IpcMainInvokeEvent,
  request: ProductUpdateRequest
): Promise<ProductUpdateResponse> {
  const productRepo = ProductRepository.getInstance()

  try {
    const existing = productRepo.findById(request.id)
    if (!existing) {
      return createErrorResponse(ERROR_CODES.PRODUCT_NOT_FOUND, 'المنتج غير موجود')
    }

    // Check if barcode is being changed and already exists
    if (request.barcode && request.barcode !== existing.barcode) {
      const duplicate = productRepo.findByBarcode(request.barcode)
      if (duplicate && duplicate.id !== request.id) {
        return createErrorResponse(ERROR_CODES.DUPLICATE_ENTRY, 'الباركود موجود مسبقاً')
      }
    }

    const product = productRepo.update(request.id, request)
    return createSuccessResponse(product, 'تم تحديث المنتج بنجاح')
  } catch (error) {
    console.error('Error updating product:', error)
    return createErrorResponse(
      ERROR_CODES.DATABASE_ERROR,
      'فشل في تحديث المنتج',
      error instanceof Error ? error.message : undefined
    )
  }
}
