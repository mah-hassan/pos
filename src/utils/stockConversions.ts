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
 * Convert product to display format with package units
 * @param product - Product with base units
 * @returns Product display data with package units
 */
export const productToDisplayFormat = (product: Product): ProductStockDisplay => {
  const packagesInStock = baseUnitsToPackages(
    product.currentStock,
    product.stockPackage.packageSize
  )
  const lowStockPackageThreshold = baseUnitsToPackages(
    product.lowStockThreshold,
    product.stockPackage.packageSize
  )

  return {
    productId: product.id,
    name: product.name,
    category: product.category,
    packageLabel: product.stockPackage.label,
    packagesInStock,
    lowStockPackageThreshold,
    isLowStock: product.currentStock <= product.lowStockThreshold,
    isActive: product.isActive,
    retailPrice: product.retailPrice,
    wholesalePrice: product.wholesalePrice
  }
}
