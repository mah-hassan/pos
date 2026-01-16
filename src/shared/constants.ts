// Shared constants
export const APP_NAME = 'Abu Ali Market'
export const APP_VERSION = '1.0.0'

// EAN-13 Barcode Configuration for Scale-Generated Weighted Items
export const WEIGHT_BARCODE_CONFIG = {
  PREFIX: '27', // First 2 digits indicating a weighted item
  TOTAL_LENGTH: 13, // Total barcode length
  PREFIX_START: 0,
  PREFIX_END: 2,
  PRODUCT_CODE_START: 2,
  PRODUCT_CODE_END: 7,
  WEIGHT_START: 7,
  WEIGHT_END: 12,
  CHECK_DIGIT_POS: 12
} as const
