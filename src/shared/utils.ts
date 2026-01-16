import { WEIGHT_BARCODE_CONFIG } from './constants'

// Shared utility functions
export function formatCurrency(amount: number): string {
  return `${amount.toFixed(2)} ج`
}

/**
 * Parsed barcode information for weighted items
 */
export interface ParsedWeightBarcode {
  isWeightBarcode: boolean
  productCode: string | null
  weightInGrams: number | null
  weightInKg: number | null
}

/**
 * Check if a barcode is a weight-embedded EAN-13 barcode
 * @param barcode The scanned barcode
 * @returns True if it's a weight barcode (starts with weight prefix and has 13 digits)
 */
export function isWeightBarcode(barcode: string): boolean {
  return (
    barcode.length === WEIGHT_BARCODE_CONFIG.TOTAL_LENGTH &&
    barcode.startsWith(WEIGHT_BARCODE_CONFIG.PREFIX)
  )
}

/**
 * Parse a scale-generated EAN-13 barcode to extract product code and weight
 * Format: [27][00001][00467][7]
 * - First 2 digits (27): weight prefix
 * - Next 5 digits (00001): product code
 * - Next 5 digits (00467): weight in grams
 * - Last digit (7): check digit
 *
 * @param barcode The scanned barcode
 * @returns Parsed barcode information
 */
export function parseWeightBarcode(barcode: string): ParsedWeightBarcode {
  if (!isWeightBarcode(barcode)) {
    return {
      isWeightBarcode: false,
      productCode: null,
      weightInGrams: null,
      weightInKg: null
    }
  }

  const productCode = barcode.substring(
    WEIGHT_BARCODE_CONFIG.PRODUCT_CODE_START,
    WEIGHT_BARCODE_CONFIG.PRODUCT_CODE_END
  )

  const weightString = barcode.substring(
    WEIGHT_BARCODE_CONFIG.WEIGHT_START,
    WEIGHT_BARCODE_CONFIG.WEIGHT_END
  )

  const weightInGrams = parseInt(weightString, 10)
  const weightInKg = weightInGrams / 1000

  return {
    isWeightBarcode: true,
    productCode,
    weightInGrams,
    weightInKg
  }
}

/**
 * Extract product code from a weighted barcode for storage
 * Used when inserting/updating weight-based products
 *
 * @param barcode The barcode input (may be a weight barcode)
 * @param measurementType The product measurement type
 * @returns Product code to store in database
 */
export function extractProductCodeForStorage(
  barcode: string,
  measurementType: 'unit' | 'weight'
): string {
  if (measurementType === 'weight' && isWeightBarcode(barcode)) {
    const parsed = parseWeightBarcode(barcode)
    return parsed.productCode || barcode
  }
  return barcode
}
