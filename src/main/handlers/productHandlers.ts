import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import { createProductHandler } from './products/create-product.handler'
import { getAllProductsHandler } from './products/get-all-products.handler'
import { getProductHandler } from './products/get-product.handler'
import { updateProductHandler } from './products/update-product.handler'
import { deleteProductHandler } from './products/delete-product.handler'
import { searchProductsHandler } from './products/search-products.handler'
import { getProductByBarcodeHandler } from './products/get-product-by-barcode.handler'

/**
 * Register all product-related IPC handlers
 */
export function registerProductHandlers(): void {
  // Get all products
  ipcMain.handle(IPC_CHANNELS.PRODUCT_GET_ALL, getAllProductsHandler)

  // Get product by ID
  ipcMain.handle(IPC_CHANNELS.PRODUCT_GET, getProductHandler)

  // Create product
  ipcMain.handle(IPC_CHANNELS.PRODUCT_CREATE, createProductHandler)

  // Update product
  ipcMain.handle(IPC_CHANNELS.PRODUCT_UPDATE, updateProductHandler)

  // Delete product
  ipcMain.handle(IPC_CHANNELS.PRODUCT_DELETE, deleteProductHandler)

  // Search products
  ipcMain.handle(IPC_CHANNELS.PRODUCT_SEARCH, searchProductsHandler)

  // Get product by barcode
  ipcMain.handle(IPC_CHANNELS.PRODUCT_GET_BY_BARCODE, getProductByBarcodeHandler)

  console.log('Product handlers registered')
}
