/**
 * Shared validation utilities for forms
 */

export type ValidationError = string | null

/**
 * Validates a price input (can be string during typing or number after conversion)
 * Returns the validated number or null if invalid
 */
export const validatePrice = (
  value: string | number,
  setError: (error: string) => void,
  clearError: () => void
): number | null => {
  const strValue = String(value)

  // Check if empty or invalid
  if (!strValue || strValue.trim() === '' || strValue === '0') {
    setError('السعر مطلوب')
    return null
  }

  // Parse and validate number
  const numValue = parseFloat(strValue)
  if (isNaN(numValue) || numValue <= 0) {
    setError('يجب إدخال رقم صحيح أكبر من صفر')
    return null
  }

  // Clear error if valid
  clearError()
  return numValue
}

/**
 * Validates a required text field
 */
export const validateRequired = (
  value: string,
  fieldLabel: string,
  setError: (error: string) => void,
  clearError: () => void
): boolean => {
  if (!value || value.trim() === '') {
    setError(`${fieldLabel} مطلوب`)
    return false
  }
  clearError()
  return true
}

/**
 * Validates a positive number field
 */
export const validatePositiveNumber = (
  value: number,
  fieldLabel: string,
  setError: (error: string) => void,
  clearError: () => void
): boolean => {
  if (value < 0) {
    setError(`${fieldLabel} لا يمكن أن يكون سالباً`)
    return false
  }
  clearError()
  return true
}

/**
 * Validates a number must be greater than zero
 */
export const validateGreaterThanZero = (
  value: number,
  fieldLabel: string,
  setError: (error: string) => void,
  clearError: () => void
): boolean => {
  if (value <= 0) {
    setError(`${fieldLabel} يجب أن يكون أكبر من صفر`)
    return false
  }
  clearError()
  return true
}
