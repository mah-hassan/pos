import { IpcMainInvokeEvent } from 'electron'
import { IPCResponse, ERROR_CODES } from '../../../shared/ipc'
import { Product } from '../../../shared/types'
import { ProductRepository } from '../../database/repositories/ProductRepository'

/**
 * Get product by barcode
 */
export async function getProductByBarcodeHandler(
  _event: IpcMainInvokeEvent,
  barcode: string
): Promise<IPCResponse<Product | null>> {
  try {
    if (!barcode || typeof barcode !== 'string') {
      return {
        success: false,
        error: {
          code: ERROR_CODES.INVALID_REQUEST,
          message: 'Barcode is required and must be a string'
        },
        timestamp: Date.now()
      }
    }

    const repository = ProductRepository.getInstance()
    const product = repository.findByBarcode(barcode)

    if (!product) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.PRODUCT_NOT_FOUND,
          message: `Product with barcode "${barcode}" not found`
        },
        timestamp: Date.now()
      }
    }

    return {
      success: true,
      data: product,
      timestamp: Date.now()
    }
  } catch (error) {
    console.error('Error getting product by barcode:', error)
    return {
      success: false,
      error: {
        code: ERROR_CODES.DATABASE_ERROR,
        message: error instanceof Error ? error.message : 'Unknown error occurred',
        details: error
      },
      timestamp: Date.now()
    }
  }
}
