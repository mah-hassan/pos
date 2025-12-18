// Shared types and interfaces for the entire application

// Product measurement types
export type ProductMeasurementType = 'unit' | 'weight'

// Pricing types for retail vs wholesale
export type PricingType = 'retail' | 'wholesale'

/**
 * Stock package definition - how the owner thinks about inventory
 * Examples: كرتونة (carton), شيكارة (bag), علبة (box)
 */
export interface StockPackage {
  label: string // e.g., "كرتونة", "شيكارة", "علبة"
  packageSize: number // How many pieces or kg per package
}

/**
 * Product interface with dual pricing and package-based stock management
 *
 * UX Notes:
 * - Owner enters stock quantities in package units (e.g., 10 كرتونة)
 * - System converts to base units internally (e.g., 10 × 24 = 240 pieces)
 * - Low stock threshold entered in packages, stored in base units
 * - Display always shows package quantities for owner convenience
 */
export interface Product {
  id: number
  name: string
  category: string
  measurementType: ProductMeasurementType // 'unit' for pieces, 'weight' for kg

  // Stock management (all stored in base units internally)
  currentStock: number // pieces or kg
  lowStockThreshold: number // pieces or kg (but entered/displayed as packages)

  // Package definition for owner interaction
  stockPackage: StockPackage // How stock is managed (cartons, bags, etc.)

  // Dual pricing system
  retailPrice: number // Price per piece or per kg for retail customers
  wholesalePrice: number // Price per piece or per kg for wholesale customers

  // Product status and metadata
  isActive: boolean // Allows disabling without losing history
  barcode?: string
  description?: string
  createdAt?: Date
  updatedAt?: Date
}

/**
 * Sale item that can handle both unit and weight products with pricing type
 */
export interface SaleItem {
  productId: number
  productName: string
  measurementType: ProductMeasurementType

  // Quantity in base units (pieces or kg)
  quantity: number // Always in base units for consistency

  // Pricing information
  pricingType: PricingType // 'retail' or 'wholesale'
  unitPrice: number // Price per piece or per kg
  totalPrice: number // quantity × unitPrice
}

/**
 * Sale with support for mixed product types and pricing
 */
export interface Sale {
  id: number
  items: SaleItem[]
  totalAmount: number
  timestamp: Date
}

/**
 * Helper type for displaying stock in package units (for UI)
 * This is computed from base units ÷ package size
 */
export interface ProductStockDisplay {
  productId: number
  name: string
  category: string
  packageLabel: string // e.g., "كرتونة"
  packagesInStock: number // currentStock ÷ packageSize
  lowStockPackageThreshold: number // lowStockThreshold ÷ packageSize
  isLowStock: boolean // currentStock <= lowStockThreshold
  isActive: boolean
  retailPrice: number
  wholesalePrice: number
}
