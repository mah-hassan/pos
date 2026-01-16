import {
  createSuccessResponse,
  createErrorResponse,
  ERROR_CODES,
  ProductCreateRequest,
  ProductCreateResponse
} from '../../../shared/ipc'
import { ProductRepository } from '../../database/repositories/ProductRepository'

/**
 * Handler for creating a new product
 */
export async function createProductHandler(
  _event: Electron.IpcMainInvokeEvent,
  request: ProductCreateRequest
): Promise<ProductCreateResponse> {
  try {
    console.log('[Product Create] Starting product creation:', {
      name: request.name,
      barcode: request.barcode,
      measurementType: request.measurementType,
      saleType: request.saleType
    })

    const productRepo = ProductRepository.getInstance()

    // Check if barcode already exists
    if (request.barcode) {
      const existing = productRepo.findByBarcode(request.barcode)
      if (existing) {
        console.log('[Product Create] Duplicate barcode:', request.barcode)
        return createErrorResponse(ERROR_CODES.DUPLICATE_ENTRY, 'الباركود موجود مسبقاً')
      }
    }

    const product = productRepo.create(request)
    console.log('[Product Create] Product created successfully:', product.id)
    return createSuccessResponse(product, 'تم إضافة المنتج بنجاح')
  } catch (error) {
    console.error('[Product Create] ERROR:', error)
    console.error('[Product Create] Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      request: request
    })
    return createErrorResponse(
      ERROR_CODES.DATABASE_ERROR,
      'فشل في إضافة المنتج: ' + (error instanceof Error ? error.message : 'خطأ غير معروف'),
      error instanceof Error ? error.message : undefined
    )
  }
}
