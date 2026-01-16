import { IpcMainInvokeEvent } from 'electron'
import { IPCResponse, ERROR_CODES } from '../../../shared/ipc'
import { Invoice } from '../../../shared/types'
import { InvoiceRepository } from '../../database/repositories/InvoiceRepository'

/**
 * Create a new invoice
 */
export async function createInvoiceHandler(
  _event: IpcMainInvokeEvent,
  invoice: Omit<Invoice, 'id' | 'invoiceNumber' | 'createdAt' | 'updatedAt'>
): Promise<IPCResponse<Invoice>> {
  try {
    if (!invoice || !invoice.items || invoice.items.length === 0) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.INVALID_REQUEST,
          message: 'Invoice must have at least one item'
        },
        timestamp: Date.now()
      }
    }

    const repository = InvoiceRepository.getInstance()
    const createdInvoice = repository.create(invoice)

    return {
      success: true,
      data: createdInvoice,
      message: 'Invoice created successfully',
      timestamp: Date.now()
    }
  } catch (error) {
    console.error('Error creating invoice:', error)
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
