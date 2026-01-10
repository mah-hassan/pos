import { IpcMainInvokeEvent } from 'electron'
import { IPCResponse, ERROR_CODES } from '../../../shared/ipc'
import { Invoice, SaleItem } from '../../../shared/types'
import { InvoiceRepository } from '../../database/repositories/InvoiceRepository'

interface UpdateInvoiceRequest {
  invoiceId: string
  items: SaleItem[]
  totalAmount: number
}

/**
 * Update an existing invoice
 * Handles stock adjustments based on quantity changes
 */
export async function updateInvoiceHandler(
  _event: IpcMainInvokeEvent,
  request: UpdateInvoiceRequest
): Promise<IPCResponse<Invoice>> {
  try {
    if (!request || !request.invoiceId || !request.items || request.items.length === 0) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.INVALID_REQUEST,
          message: 'Invoice ID and items are required'
        },
        timestamp: Date.now()
      }
    }

    const repository = new InvoiceRepository()
    const updatedInvoice = repository.update(
      request.invoiceId,
      request.items,
      request.totalAmount
    )

    if (!updatedInvoice) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.NOT_FOUND,
          message: 'Invoice not found'
        },
        timestamp: Date.now()
      }
    }

    return {
      success: true,
      data: updatedInvoice,
      message: 'Invoice updated successfully',
      timestamp: Date.now()
    }
  } catch (error) {
    console.error('Error updating invoice:', error)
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
