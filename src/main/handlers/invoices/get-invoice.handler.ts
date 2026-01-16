import { IpcMainInvokeEvent } from 'electron'
import { IPCResponse, ERROR_CODES } from '../../../shared/ipc'
import { Invoice } from '../../../shared/types'
import { InvoiceRepository } from '../../database/repositories/InvoiceRepository'

/**
 * Get invoice by ID
 */
export async function getInvoiceHandler(
  _event: IpcMainInvokeEvent,
  id: number
): Promise<IPCResponse<Invoice>> {
  try {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: {
          code: ERROR_CODES.INVALID_REQUEST,
          message: 'Invalid invoice ID'
        },
        timestamp: Date.now()
      }
    }

    const repository = InvoiceRepository.getInstance()
    const invoice = repository.findById(id)

    if (!invoice) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.NOT_FOUND,
          message: `Invoice with ID ${id} not found`
        },
        timestamp: Date.now()
      }
    }

    return {
      success: true,
      data: invoice,
      timestamp: Date.now()
    }
  } catch (error) {
    console.error('Error getting invoice:', error)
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
