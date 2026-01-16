import { IpcMainInvokeEvent } from 'electron'
import { IPCResponse, ERROR_CODES } from '../../../shared/ipc'
import { Invoice } from '../../../shared/types'
import { InvoiceRepository } from '../../database/repositories/InvoiceRepository'

/**
 * Get all invoices
 */
export async function getAllInvoicesHandler(
  _event: IpcMainInvokeEvent,
  options?: {
    status?: string
    saleType?: string
    limit?: number
    offset?: number
  }
): Promise<IPCResponse<Invoice[]>> {
  try {
    const repository = InvoiceRepository.getInstance()
    const invoices = repository.findAll(options)

    return {
      success: true,
      data: invoices,
      timestamp: Date.now()
    }
  } catch (error) {
    console.error('Error getting invoices:', error)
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
