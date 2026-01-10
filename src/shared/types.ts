// Shared types and interfaces for the entire application

// Product measurement types
export type ProductMeasurementType = 'unit' | 'weight'

// Pricing types for retail vs wholesale
export type SaleType = 'retail' | 'wholesale' | 'both'

/**
 * Stock package definition - how the owner thinks about inventory
 * Examples: كرتونة (carton), شيكارة (bag), علبة (box)
 */
export interface PackageDefinition {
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
  barcode?: string
  description?: string
  measurementType: ProductMeasurementType // 'unit' for pieces, 'weight' for kg
  saleType: SaleType // How the product is sold: retail, wholesale, or both

  // Stock management (all stored in base units internally)
  // Optional for weight products (tracked at sale time)
  saleStock?: StockInformation
  inventoryStock?: StockInformation
  // Package definition for owner interaction
  packageDefinition?: PackageDefinition // How stock is managed (cartons, bags, etc.)

  // Dual pricing system
  retailPrice?: number // Price per piece or per kg for retail customers
  wholesalePrice?: number // Price per piece or per kg for wholesale customers

  createdAt?: Date
  updatedAt?: Date
}
export interface StockInformation {
  stock: number
  threshold: number
  alert: boolean // Whether alert is enabled for this stock threshold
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
  saleType: SaleType // 'retail' or 'wholesale'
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
 * Complete Invoice - Simple cash-based system
 */
export interface Invoice {
  id: number
  invoiceNumber: string // Auto-generated invoice number (e.g., "INV-20260109-001")
  items: SaleItem[]
  totalAmount: number
  createdAt: Date
  updatedAt?: Date
}

/**
 * Display-optimized product information for UI
 * Converts base units to user-friendly package/unit format
 */
export interface ProductStockDisplay {
  // Basic info
  id: number
  name: string
  barcode?: string
  description?: string

  // Product type
  measurementType: ProductMeasurementType
  saleType: SaleType

  // Stock display (sale stock)
  saleStock?: {
    quantity: number // Whole packages or units
    remainingPieces?: number // Remaining pieces when using package display
    threshold: number
    unit: string // e.g., "كرتونة", "قطعة", "كيلو"
    isLowStock: boolean
    alertEnabled: boolean
  }

  // Stock display (inventory stock)
  inventoryStock?: {
    quantity: number
    threshold: number
    unit: string
    isLowStock: boolean
    alertEnabled: boolean
  }

  // Pricing
  retailPrice?: number
  wholesalePrice?: number

  // Package info (if applicable)
  packageInfo?: {
    label: string // e.g., "كرتونة"
    size: number // Items per package
  }
}
