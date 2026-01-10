import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import { createInvoiceHandler } from './invoices/create-invoice.handler'
import { updateInvoiceHandler } from './invoices/update-invoice.handler'
import { getAllInvoicesHandler } from './invoices/get-all-invoices.handler'
import { getInvoiceHandler } from './invoices/get-invoice.handler'

/**
 * Register all invoice-related IPC handlers
 */
export function registerInvoiceHandlers(): void {
  // Create invoice
  ipcMain.handle(IPC_CHANNELS.INVOICE_CREATE, createInvoiceHandler)

  // Update invoice
  ipcMain.handle(IPC_CHANNELS.INVOICE_UPDATE, updateInvoiceHandler)

  // Get all invoices
  ipcMain.handle(IPC_CHANNELS.INVOICE_GET_ALL, getAllInvoicesHandler)

  // Get invoice by ID
  ipcMain.handle(IPC_CHANNELS.INVOICE_GET, getInvoiceHandler)

  console.log('Invoice handlers registered')
}
