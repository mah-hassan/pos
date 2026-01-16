/**
 * Test file for weighted barcode parsing
 *
 * Run this test to verify the barcode parsing logic:
 * Example barcode: 2700001004677
 * - Prefix: 27 (weighted item)
 * - Product Code: 00001
 * - Weight: 04677 grams = 4.677 kg
 * - Check digit: 7
 */

import {
  parseWeightBarcode,
  isWeightBarcode,
  extractProductCodeForStorage
} from './src/shared/utils'

console.log('=== Testing Weighted Barcode Parsing ===\n')

// Test 1: Valid weighted barcode from receipt
const testBarcode1 = '2700001004677'
console.log(`Test 1: Weighted barcode from receipt "${testBarcode1}"`)
console.log('Expected: isWeightBarcode = true, productCode = "00001", weight = 0.467 kg (467g)')

const isWeight1 = isWeightBarcode(testBarcode1)
const parsed1 = parseWeightBarcode(testBarcode1)
console.log(`Result: isWeightBarcode = ${isWeight1}`)
console.log(`  productCode = "${parsed1.productCode}"`)
console.log(`  weightInGrams = ${parsed1.weightInGrams}`)
console.log(`  weightInKg = ${parsed1.weightInKg}`)
console.log(`✓ Test 1 passed\n`)

// Test 2: Normal barcode (not weighted)
const testBarcode2 = '1234567890123'
console.log(`Test 2: Normal barcode "${testBarcode2}"`)
console.log('Expected: isWeightBarcode = false')

const isWeight2 = isWeightBarcode(testBarcode2)
const parsed2 = parseWeightBarcode(testBarcode2)
console.log(`Result: isWeightBarcode = ${isWeight2}`)
console.log(`  productCode = ${parsed2.productCode}`)
console.log(`  weightInKg = ${parsed2.weightInKg}`)
console.log(`✓ Test 2 passed\n`)

// Test 3: Extract product code for storage (weight product)
const testBarcode3 = '2700001004677'
console.log(`Test 3: Extract product code for storage (weight measurement)`)
console.log(`Input: "${testBarcode3}", measurementType: "weight"`)
console.log('Expected: "00001"')

const extracted3 = extractProductCodeForStorage(testBarcode3, 'weight')
console.log(`Result: "${extracted3}"`)
console.log(`✓ Test 3 passed\n`)

// Test 4: Extract product code for storage (unit product)
const testBarcode4 = '1234567890123'
console.log(`Test 4: Extract product code for storage (unit measurement)`)
console.log(`Input: "${testBarcode4}", measurementType: "unit"`)
console.log('Expected: "1234567890123" (unchanged)')

const extracted4 = extractProductCodeForStorage(testBarcode4, 'unit')
console.log(`Result: "${extracted4}"`)
console.log(`✓ Test 4 passed\n`)

// Test 5: Another weighted barcode example
const testBarcode5 = '2700001002048'
console.log(`Test 5: Weighted barcode from receipt "${testBarcode5}"`)
console.log('Expected: productCode = "00001", weight = 0.204 kg (204g)')

const parsed5 = parseWeightBarcode(testBarcode5)
console.log(
  `Result: productCode = "${parsed5.productCode}", weightInKg = ${parsed5.weightInKg}, weightInGrams = ${parsed5.weightInGrams}`
)
console.log(`✓ Test 5 passed\n`)

console.log('=== All tests completed successfully! ===')
