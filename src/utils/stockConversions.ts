import { Product, ProductStockDisplay } from '../shared/types'

/**
 * Utility functions for converting between package units and base units
 *
 * Base units:
 * - pieces for unit-based products
 * - kilograms for weight-based products
 */

/**
 * Convert packages to base units for internal storage
 * @param packages - Number of packages (e.g., 5 كرتونة)
 * @param packageSize - Items per package (e.g., 24 pieces or 10 kg)
 * @returns Base units (pieces or kg)
 */
export const packagesToBaseUnits = (packages: number, packageSize: number): number => {
  return packages * packageSize
}

/**
 * Convert base units to packages for display
 * @param baseUnits - Base units (pieces or kg)
 * @param packageSize - Items per package
 * @returns Number of packages (rounded to 2 decimal places)
 */
export const baseUnitsToPackages = (baseUnits: number, packageSize: number): number => {
  return Math.round((baseUnits / packageSize) * 100) / 100
}

/**
 * Convert product to display format with user-friendly units
 * @param product - Product with base units
 * @returns Product display data optimized for UI
 */
export const productToDisplayFormat = (product: Product): ProductStockDisplay => {
  const pkg = product.packageDefinition

  // Determine the unit label based on product type
  const getUnitLabel = (): string => {
    if (product.measurementType === 'weight') {
      return 'كيلو'
    }
    if (pkg) {
      return pkg.label // e.g., "كرتونة", "علبة"
    }
    return 'قطعة' // Default for unit-based without package
  }

  const unitLabel = getUnitLabel()

  // Convert sale stock to display format
  const saleStock = product.saleStock
    ? (() => {
        if (pkg) {
          // Calculate whole packages and remaining pieces
          const wholePackages = Math.floor(product.saleStock.stock / pkg.packageSize)
          const remainingPieces = product.saleStock.stock % pkg.packageSize
          return {
            quantity: wholePackages,
            remainingPieces: remainingPieces,
            threshold: baseUnitsToPackages(product.saleStock.threshold, pkg.packageSize),
            unit: unitLabel,
            isLowStock: product.saleStock.stock <= product.saleStock.threshold,
            alertEnabled: product.saleStock.alert
          }
        } else {
          return {
            quantity: product.saleStock.stock,
            threshold: product.saleStock.threshold,
            unit: unitLabel,
            isLowStock: product.saleStock.stock <= product.saleStock.threshold,
            alertEnabled: product.saleStock.alert
          }
        }
      })()
    : undefined

  // Convert inventory stock to display format
  const inventoryStock = product.inventoryStock
    ? {
        quantity: pkg
          ? baseUnitsToPackages(product.inventoryStock.stock, pkg.packageSize)
          : product.inventoryStock.stock,
        threshold: pkg
          ? baseUnitsToPackages(product.inventoryStock.threshold, pkg.packageSize)
          : product.inventoryStock.threshold,
        unit: unitLabel,
        isLowStock: product.inventoryStock.stock <= product.inventoryStock.threshold,
        alertEnabled: product.inventoryStock.alert
      }
    : undefined

  return {
    id: product.id,
    name: product.name,
    barcode: product.barcode,
    description: product.description,
    measurementType: product.measurementType,
    saleType: product.saleType,
    saleStock,
    inventoryStock,
    retailPrice: product.retailPrice,
    wholesalePrice: product.wholesalePrice,
    packageInfo: pkg
      ? {
          label: pkg.label,
          size: pkg.packageSize
        }
      : undefined
  }
}
