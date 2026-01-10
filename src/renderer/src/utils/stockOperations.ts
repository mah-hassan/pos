import { Product, StockInformation } from '../../../shared/types'

/**
 * Type for stock update operation result
 */
export interface StockUpdateResult {
  newSaleStock: StockInformation
  newInventoryStock: StockInformation | undefined
}

/**
 * Calculate stock transfer from inventory to sale stock
 * @param product - The product to transfer stock for
 * @param transferAmount - Amount to transfer in base units
 * @returns Updated stock values
 */
export function calculateStockTransfer(
  product: Product,
  transferAmount: number
): StockUpdateResult {
  const inventoryStockValue = product.inventoryStock?.stock || 0
  const newSaleStock = (product.saleStock?.stock || 0) + transferAmount
  const newInventoryStock = inventoryStockValue - transferAmount

  return {
    newSaleStock: product.saleStock
      ? {
          stock: newSaleStock,
          threshold: product.saleStock.threshold,
          alert: product.saleStock.alert
        }
      : {
          stock: newSaleStock,
          threshold: 0,
          alert: false
        },
    newInventoryStock: product.inventoryStock
      ? {
          stock: newInventoryStock,
          threshold: product.inventoryStock.threshold,
          alert: product.inventoryStock.alert
        }
      : undefined
  }
}

/**
 * Validate stock transfer operation
 * @param transferAmount - Amount to transfer
 * @param availableStock - Available stock to transfer from
 * @returns Error message or null if valid
 */
export function validateStockTransfer(
  transferAmount: number,
  availableStock: number
): string | null {
  if (transferAmount <= 0) {
    return 'يجب إدخال كمية صحيحة'
  }

  if (transferAmount > availableStock) {
    return 'الكمية المطلوبة أكبر من المخزون المتاح'
  }

  return null
}

/**
 * Get inventory stock value safely
 * @param product - Product to get inventory from
 * @returns Stock value in base units
 */
export function getInventoryStockValue(product: Product): number {
  return product.inventoryStock?.stock || 0
}

/**
 * Format inventory display value based on package definition
 * @param product - Product to format display for
 * @returns Formatted display value
 */
export function formatInventoryDisplay(product: Product): {
  value: number
  unit: string
} {
  const inventoryStockValue = getInventoryStockValue(product)
  const pkg = product.packageDefinition

  return {
    value: pkg ? Math.floor(inventoryStockValue / pkg.packageSize) : inventoryStockValue,
    unit: pkg ? pkg.label : 'قطعة'
  }
}
