import React, { useState, useEffect, useRef } from 'react'
import {
  Package,
  Barcode,
  Save,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
  XCircle,
  ScanBarcode
} from 'lucide-react'
import { Product, ProductMeasurementType, PackageDefinition, SaleType } from '../../../shared/types'
import { packagesToBaseUnits } from '../../../utils/stockConversions'
import { handleIPCResponse } from '../../../shared/ipc'
import { useBarcodeScanner } from '../hooks/useBarcodeScanner'
import { validatePrice as sharedValidatePrice } from '../utils/formValidation'
import { extractProductCodeForStorage } from '../../../shared/utils'

interface ProductFormData {
  // Step 1: Main Info
  name: string
  barcode: string
  description: string
  measurementType: ProductMeasurementType

  // Step 2: Sale type and pricing
  saleType: SaleType

  // Package-based fields (when saleType === 'both' && measurementType === 'unit')
  packageLabel: string
  packageSize: number
  salePackages: number // Whole packages for sale stock
  salePieces: number // Remaining pieces for sale stock
  saleLowStockPackageThreshold: number
  inventoryPackageStock: number
  inventoryLowStockPackageThreshold: number

  // Unit-based fields (when measurementType === 'unit' && saleType is retail or wholesale only)
  saleUnitStock: number
  saleLowStockThreshold: number
  saleStockAlert: boolean
  inventoryUnitStock: number
  inventoryLowStockThreshold: number
  inventoryStockAlert: boolean

  // Pricing (can be string while typing, number after validation)
  retailPrice: number | string
  wholesalePrice: number | string
}

const initialFormData: ProductFormData = {
  name: '',
  barcode: '',
  description: '',
  measurementType: 'unit',
  saleType: 'both',
  packageLabel: '',
  packageSize: 0,
  salePackages: 0,
  salePieces: 0,
  saleLowStockPackageThreshold: 0,
  inventoryPackageStock: 0,
  inventoryLowStockPackageThreshold: 0,
  saleUnitStock: 0,
  saleLowStockThreshold: 0,
  saleStockAlert: true,
  inventoryUnitStock: 0,
  inventoryLowStockThreshold: 0,
  inventoryStockAlert: true,
  retailPrice: '',
  wholesalePrice: ''
}

interface ProductInsertionFormProps {
  onSuccess?: () => void
  onCancel?: () => void
}

export const ProductInsertionForm: React.FC<ProductInsertionFormProps> = ({
  onSuccess,
  onCancel: _onCancel
}) => {
  const [step, setStep] = useState<1 | 2>(1)
  const [formData, setFormData] = useState<ProductFormData>(initialFormData)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitMessage, setSubmitMessage] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  // Barcode scanner integration - auto-fill barcode field when scanning
  const { barcode: _scannedBarcode, isScanning } = useBarcodeScanner({
    onScan: (code) => {
      // Only auto-fill if barcode field is empty or if on step 1
      if (step === 1) {
        handleInputChange('barcode', code)
      }
    },
    minLength: 4,
    enabled: step === 1 // Only enable scanner on step 1 (main info)
  })

  // Focus name input when component mounts or when returning to step 1
  useEffect(() => {
    if (step === 1) {
      nameInputRef.current?.focus()
    }
  }, [step])

  // Auto-set saleType to retail for weight products
  useEffect(() => {
    if (formData.measurementType === 'weight' && formData.saleType !== 'retail') {
      setFormData((prev) => ({ ...prev, saleType: 'retail' }))
    }
  }, [formData.measurementType, formData.saleType])

  const handleInputChange = (field: keyof ProductFormData, value: unknown): void => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const validatePrice = (value: string | number, fieldName: string): number | null => {
    return sharedValidatePrice(
      value,
      (error) => setErrors((prev) => ({ ...prev, [fieldName]: error })),
      () => setErrors((prev) => ({ ...prev, [fieldName]: '' }))
    )
  }

  const validateStep1 = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!formData.name.trim()) newErrors.name = 'اسم المنتج مطلوب'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateStep2 = (): boolean => {
    const newErrors: Record<string, string> = {}

    // Validate and convert price fields if they are strings
    const retailPriceNum =
      typeof formData.retailPrice === 'string'
        ? parseFloat(formData.retailPrice)
        : formData.retailPrice
    const wholesalePriceNum =
      typeof formData.wholesalePrice === 'string'
        ? parseFloat(formData.wholesalePrice)
        : formData.wholesalePrice

    if (formData.measurementType === 'weight') {
      // Weight: only retail price required
      if (isNaN(retailPriceNum) || retailPriceNum <= 0) {
        newErrors.retailPrice = 'يجب إدخال سعر صحيح أكبر من صفر'
      }
    } else if (formData.measurementType === 'unit') {
      if (formData.saleType === 'both') {
        // Both: package definition and dual prices
        if (!formData.packageLabel.trim()) newErrors.packageLabel = 'اسم العبوة مطلوب'
        if (formData.packageSize <= 0) newErrors.packageSize = 'حجم العبوة يجب أن يكون أكبر من صفر'
        if (formData.salePackages < 0) newErrors.salePackages = 'عدد العبوات لا يمكن أن يكون سالباً'
        if (formData.salePieces < 0) newErrors.salePieces = 'عدد القطع لا يمكن أن يكون سالباً'
        if (formData.saleLowStockPackageThreshold < 0)
          newErrors.saleLowStockPackageThreshold = 'حد التنبيه لا يمكن أن يكون سالباً'
        if (formData.inventoryPackageStock < 0)
          newErrors.inventoryPackageStock = 'كمية المخزون لا يمكن أن تكون سالبة'
        if (formData.inventoryLowStockPackageThreshold < 0)
          newErrors.inventoryLowStockPackageThreshold = 'حد التنبيه لا يمكن أن يكون سالباً'

        if (isNaN(retailPriceNum) || retailPriceNum <= 0) {
          newErrors.retailPrice = 'يجب إدخال سعر قطاعي صحيح أكبر من صفر'
        }
        if (isNaN(wholesalePriceNum) || wholesalePriceNum <= 0) {
          newErrors.wholesalePrice = 'يجب إدخال سعر جملة صحيح أكبر من صفر'
        }
      } else {
        // Retail or wholesale only: unit stock fields
        if (formData.saleUnitStock < 0) newErrors.saleUnitStock = 'كمية البيع لا يمكن أن تكون سالبة'
        if (formData.saleLowStockThreshold < 0)
          newErrors.saleLowStockThreshold = 'حد التنبيه لا يمكن أن يكون سالباً'
        if (formData.inventoryUnitStock < 0)
          newErrors.inventoryUnitStock = 'كمية المخزون لا يمكن أن تكون سالبة'
        if (formData.inventoryLowStockThreshold < 0)
          newErrors.inventoryLowStockThreshold = 'حد التنبيه لا يمكن أن يكون سالباً'

        if (formData.saleType === 'retail') {
          if (isNaN(retailPriceNum) || retailPriceNum <= 0) {
            newErrors.retailPrice = 'يجب إدخال سعر قطاعي صحيح أكبر من صفر'
          }
        }
        if (formData.saleType === 'wholesale') {
          if (isNaN(wholesalePriceNum) || wholesalePriceNum <= 0) {
            newErrors.wholesalePrice = 'يجب إدخال سعر جملة صحيح أكبر من صفر'
          }
        }
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = (): void => {
    if (validateStep1()) {
      setStep(2)
    }
  }

  const handleBack = (): void => {
    setStep(1)
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()

    if (!validateStep2()) return

    setIsSubmitting(true)
    setSubmitMessage(null)

    // Build product object based on configuration
    const base = {
      name: formData.name,
      barcode: formData.barcode
        ? extractProductCodeForStorage(formData.barcode, formData.measurementType)
        : undefined,
      description: formData.description || undefined,
      measurementType: formData.measurementType,
      saleType: formData.saleType
    } as Omit<Product, 'id' | 'createdAt' | 'updatedAt'>

    // Ensure prices are numbers
    const retailPriceNum =
      typeof formData.retailPrice === 'string'
        ? parseFloat(formData.retailPrice)
        : formData.retailPrice
    const wholesalePriceNum =
      typeof formData.wholesalePrice === 'string'
        ? parseFloat(formData.wholesalePrice)
        : formData.wholesalePrice

    let product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> = base

    if (formData.measurementType === 'weight') {
      // Weight product: retail only, no stock tracking
      product = {
        ...base,
        retailPrice: retailPriceNum
      }
    } else if (formData.measurementType === 'unit') {
      if (formData.saleType === 'both') {
        // Unit with both: package-based stock, dual prices
        const pkg: PackageDefinition = {
          label: formData.packageLabel,
          packageSize: formData.packageSize
        }

        // Convert sale stock from packages + pieces to base units
        const baseSaleStock = formData.salePackages * formData.packageSize + formData.salePieces
        const baseSaleThreshold = packagesToBaseUnits(
          formData.saleLowStockPackageThreshold,
          formData.packageSize
        )
        const baseInventoryStock = packagesToBaseUnits(
          formData.inventoryPackageStock,
          formData.packageSize
        )
        const baseInventoryThreshold = packagesToBaseUnits(
          formData.inventoryLowStockPackageThreshold,
          formData.packageSize
        )

        product = {
          ...base,
          packageDefinition: pkg,
          saleStock: {
            stock: baseSaleStock,
            threshold: baseSaleThreshold,
            alert: formData.saleStockAlert
          },
          inventoryStock: {
            stock: baseInventoryStock,
            threshold: baseInventoryThreshold,
            alert: formData.inventoryStockAlert
          },
          retailPrice: retailPriceNum,
          wholesalePrice: wholesalePriceNum
        }
      } else {
        // Unit with retail or wholesale only: unit counts in sale and inventory
        product = {
          ...base,
          saleStock: {
            stock: formData.saleUnitStock,
            threshold: formData.saleLowStockThreshold,
            alert: formData.saleStockAlert
          },
          inventoryStock: {
            stock: formData.inventoryUnitStock,
            threshold: formData.inventoryLowStockThreshold,
            alert: formData.inventoryStockAlert
          },
          retailPrice: formData.saleType === 'retail' ? retailPriceNum : undefined,
          wholesalePrice: formData.saleType === 'wholesale' ? wholesalePriceNum : undefined
        }
      }
    }

    try {
      // Call IPC to create product
      const response = await window.api.product.create(product)

      handleIPCResponse(response, {
        onSuccess: (createdProduct) => {
          setSubmitMessage({ type: 'success', text: 'تم إضافة المنتج بنجاح' })

          // Reset form after short delay
          setTimeout(() => {
            setFormData(initialFormData)
            setStep(1)
            setSubmitMessage(null)
            // Restore focus to name input after form reset
            setTimeout(() => {
              nameInputRef.current?.focus()
            }, 100)
            onSuccess?.()
          }, 1500)
        },
        onError: (errorCode, errorMessage) => {
          console.error('Error creating product:', errorCode, errorMessage)
          setSubmitMessage({ type: 'error', text: errorMessage })
        }
      })
    } catch (error) {
      console.error('Unexpected error:', error)
      setSubmitMessage({ type: 'error', text: 'حدث خطأ غير متوقع' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getPriceLabel = (): string => {
    return formData.measurementType === 'unit' ? 'سعر القطعة' : 'سعر الكيلو'
  }

  const getPackageSizeLabel = (): string => {
    return formData.measurementType === 'unit' ? 'عدد القطع في العبوة' : 'الكيلوجرامات في العبوة'
  }

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="flex items-center gap-3 mb-6">
        <Package className="w-6 h-6 text-blue-600" />
        <h2 className="text-2xl font-bold text-gray-900">إضافة منتج جديد</h2>
      </div>

      {/* Step Indicator */}
      <div className="mb-6">
        <div className="flex items-center justify-center gap-4">
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
              step === 1 ? 'bg-blue-100 text-blue-800 font-semibold' : 'bg-gray-100 text-gray-600'
            }`}
          >
            <span>1</span>
            <span>المعلومات الأساسية</span>
          </div>
          <ChevronLeft className="w-5 h-5 text-gray-400" />
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
              step === 2 ? 'bg-blue-100 text-blue-800 font-semibold' : 'bg-gray-100 text-gray-600'
            }`}
          >
            <span>2</span>
            <span>نوع البيع والمخزون</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {step === 1 && (
          <>
            {/* Step 1: Main Information */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">المعلومات الأساسية</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    اسم المنتج *
                  </label>
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.name ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="مثال: بسكويت أوريو"
                  />
                  {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Barcode className="w-4 h-4 inline mr-1" />
                    الباركود (اختياري)
                    {isScanning && (
                      <span className="mr-2 text-blue-600 text-xs font-medium inline-flex items-center gap-1">
                        <ScanBarcode className="w-4 h-4 animate-pulse" />
                        جاري المسح...
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => handleInputChange('barcode', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="اختياري - يمكنك استخدام ماسح الباركود"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    الوصف (اختياري)
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="وصف المنتج"
                    rows={2}
                  />
                </div>
              </div>
            </div>

            {/* Measurement Type */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">نوع القياس</h3>

              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="measurementType"
                    value="unit"
                    checked={formData.measurementType === 'unit'}
                    onChange={(e) =>
                      handleInputChange('measurementType', e.target.value as ProductMeasurementType)
                    }
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-gray-700">يباع بالعدد (قطع)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="measurementType"
                    value="weight"
                    checked={formData.measurementType === 'weight'}
                    onChange={(e) =>
                      handleInputChange('measurementType', e.target.value as ProductMeasurementType)
                    }
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-gray-700">يباع بالوزن (كيلو)</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 transition-colors font-medium"
              >
                <span>التالي</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            {/* Step 2: Sale Type and Stock Configuration */}
            {formData.measurementType === 'weight' ? (
              // Weight products: retail only, just price
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">السعر</h3>
                <p className="text-sm text-gray-600 mb-4">
                  المنتجات المباعة بالوزن تباع قطاعي فقط ولا يتم تتبع المخزون
                </p>

                <div className="max-w-xs">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    السعر - {getPriceLabel()} *
                  </label>
                  <input
                    type="text"
                    value={formData.retailPrice === '' ? '' : String(formData.retailPrice)}
                    onChange={(e) => handleInputChange('retailPrice', e.target.value)}
                    onBlur={(e) => {
                      if (e.target.value.trim() && e.target.value !== '') {
                        const validated = validatePrice(e.target.value, 'retailPrice')
                        if (validated !== null) {
                          handleInputChange('retailPrice', validated)
                        }
                      }
                    }}
                    className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      errors.retailPrice ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="0.00"
                  />
                  {errors.retailPrice && (
                    <p className="text-red-500 text-sm mt-1">{errors.retailPrice}</p>
                  )}
                </div>
              </div>
            ) : (
              // Unit products: show sale type selection
              <>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">نوع البيع</h3>

                  <div className="flex flex-col gap-3">
                    <label className="flex items-start gap-3 cursor-pointer p-3 border border-gray-300 rounded-lg hover:bg-gray-100">
                      <input
                        type="radio"
                        name="saleType"
                        value="retail"
                        checked={formData.saleType === 'retail'}
                        onChange={(e) => handleInputChange('saleType', e.target.value as SaleType)}
                        className="w-4 h-4 text-blue-600 mt-1"
                      />
                      <div>
                        <span className="font-medium text-gray-700">قطاعي فقط</span>
                        <p className="text-sm text-gray-500">
                          يتم إدخال عدد الوحدات في البيع والمخزون
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 cursor-pointer p-3 border border-gray-300 rounded-lg hover:bg-gray-100">
                      <input
                        type="radio"
                        name="saleType"
                        value="wholesale"
                        checked={formData.saleType === 'wholesale'}
                        onChange={(e) => handleInputChange('saleType', e.target.value as SaleType)}
                        className="w-4 h-4 text-blue-600 mt-1"
                      />
                      <div>
                        <span className="font-medium text-gray-700">جملة فقط</span>
                        <p className="text-sm text-gray-500">
                          يتم إدخال عدد الوحدات في البيع والمخزون
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 cursor-pointer p-3 border border-gray-300 rounded-lg hover:bg-gray-100">
                      <input
                        type="radio"
                        name="saleType"
                        value="both"
                        checked={formData.saleType === 'both'}
                        onChange={(e) => handleInputChange('saleType', e.target.value as SaleType)}
                        className="w-4 h-4 text-blue-600 mt-1"
                      />
                      <div>
                        <span className="font-medium text-gray-700">قطاعي وجملة (كلاهما)</span>
                        <p className="text-sm text-gray-500">
                          يتم تعريف العبوة وإدخال سعرين (قطاعي وجملة)
                        </p>
                      </div>
                    </label>
                  </div>
                </div>

                {formData.saleType === 'both' ? (
                  // Package-based configuration
                  <>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4">تعريف العبوة</h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            اسم العبوة *
                          </label>
                          <select
                            value={formData.packageLabel}
                            onChange={(e) => handleInputChange('packageLabel', e.target.value)}
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.packageLabel ? 'border-red-500' : 'border-gray-300'
                            }`}
                          >
                            <option value="">اختر نوع العبوة</option>
                            <option value="علبة">علبة</option>
                            <option value="كرتونة">كرتونة</option>
                            <option value="لفة">لفة</option>
                            <option value="شيكارة">شيكارة</option>
                            <option value="شوال">شوال</option>
                          </select>
                          {errors.packageLabel && (
                            <p className="text-red-500 text-sm mt-1">{errors.packageLabel}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            {getPackageSizeLabel()} *
                          </label>
                          <input
                            type="text"
                            value={formData.packageSize}
                            onChange={(e) =>
                              handleInputChange('packageSize', parseFloat(e.target.value) || 0)
                            }
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.packageSize ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="مثال: 24"
                          />
                          {errors.packageSize && (
                            <p className="text-red-500 text-sm mt-1">{errors.packageSize}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            عدد {formData.packageLabel || 'العبوات'}
                          </label>
                          <input
                            type="text"
                            value={formData.salePackages}
                            onChange={(e) =>
                              handleInputChange('salePackages', parseInt(e.target.value) || 0)
                            }
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.salePackages ? 'border-red-500' : 'border-gray-300'
                            }`}
                          />
                          {errors.salePackages && (
                            <p className="text-red-500 text-sm mt-1">{errors.salePackages}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            عدد القطع
                          </label>
                          <input
                            type="text"
                            value={formData.salePieces}
                            onChange={(e) =>
                              handleInputChange('salePieces', parseInt(e.target.value) || 0)
                            }
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.salePieces ? 'border-red-500' : 'border-gray-300'
                            }`}
                          />
                          {errors.salePieces && (
                            <p className="text-red-500 text-sm mt-1">{errors.salePieces}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            تنبيه المعروض عند ({formData.packageLabel || 'العبوات'})
                          </label>
                          <input
                            type="text"
                            value={formData.saleLowStockPackageThreshold}
                            onChange={(e) =>
                              handleInputChange(
                                'saleLowStockPackageThreshold',
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.saleLowStockPackageThreshold
                                ? 'border-red-500'
                                : 'border-gray-300'
                            }`}
                          />
                          {errors.saleLowStockPackageThreshold && (
                            <p className="text-red-500 text-sm mt-1">
                              {errors.saleLowStockPackageThreshold}
                            </p>
                          )}
                        </div>

                        <div className="md:col-span-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.saleStockAlert}
                              onChange={(e) =>
                                handleInputChange('saleStockAlert', e.target.checked)
                              }
                              className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                            />
                            <span className="text-sm font-medium text-gray-700">
                              تفعيل تنبيه المخزون المنخفض للمعروض
                            </span>
                          </label>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            كمية المخزون ({formData.packageLabel || 'العبوات'})
                          </label>
                          <input
                            type="text"
                            value={formData.inventoryPackageStock}
                            onChange={(e) =>
                              handleInputChange(
                                'inventoryPackageStock',
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.inventoryPackageStock ? 'border-red-500' : 'border-gray-300'
                            }`}
                          />
                          {errors.inventoryPackageStock && (
                            <p className="text-red-500 text-sm mt-1">
                              {errors.inventoryPackageStock}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            تنبيه المخزون عند ({formData.packageLabel || 'العبوات'})
                          </label>
                          <input
                            type="text"
                            value={formData.inventoryLowStockPackageThreshold}
                            onChange={(e) =>
                              handleInputChange(
                                'inventoryLowStockPackageThreshold',
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.inventoryLowStockPackageThreshold
                                ? 'border-red-500'
                                : 'border-gray-300'
                            }`}
                          />
                          {errors.inventoryLowStockPackageThreshold && (
                            <p className="text-red-500 text-sm mt-1">
                              {errors.inventoryLowStockPackageThreshold}
                            </p>
                          )}
                        </div>

                        <div className="md:col-span-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.inventoryStockAlert}
                              onChange={(e) =>
                                handleInputChange('inventoryStockAlert', e.target.checked)
                              }
                              className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                            />
                            <span className="text-sm font-medium text-gray-700">
                              تفعيل تنبيه المخزون المنخفض للجرد
                            </span>
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4">الأسعار</h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            السعر القطاعي - {getPriceLabel()} *
                          </label>
                          <input
                            type="text"
                            value={formData.retailPrice === '' ? '' : String(formData.retailPrice)}
                            onChange={(e) => handleInputChange('retailPrice', e.target.value)}
                            onBlur={(e) => {
                              if (e.target.value.trim() && e.target.value !== '') {
                                const validated = validatePrice(e.target.value, 'retailPrice')
                                if (validated !== null) {
                                  handleInputChange('retailPrice', validated)
                                }
                              }
                            }}
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.retailPrice ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="0.00"
                          />
                          {errors.retailPrice && (
                            <p className="text-red-500 text-sm mt-1">{errors.retailPrice}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            سعر الجملة - {getPriceLabel()} *
                          </label>
                          <input
                            type="text"
                            value={
                              formData.wholesalePrice === '' ? '' : String(formData.wholesalePrice)
                            }
                            onChange={(e) => handleInputChange('wholesalePrice', e.target.value)}
                            onBlur={(e) => {
                              if (e.target.value.trim() && e.target.value !== '') {
                                const validated = validatePrice(e.target.value, 'wholesalePrice')
                                if (validated !== null) {
                                  handleInputChange('wholesalePrice', validated)
                                }
                              }
                            }}
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.wholesalePrice ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="0.00"
                          />
                          {errors.wholesalePrice && (
                            <p className="text-red-500 text-sm mt-1">{errors.wholesalePrice}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  // Unit-based configuration (retail or wholesale only)
                  <>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4">المعروض</h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            عدد الوحدات في المعروض
                          </label>
                          <input
                            type="text"
                            value={formData.saleUnitStock}
                            onChange={(e) =>
                              handleInputChange('saleUnitStock', parseInt(e.target.value) || 0)
                            }
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.saleUnitStock ? 'border-red-500' : 'border-gray-300'
                            }`}
                          />
                          {errors.saleUnitStock && (
                            <p className="text-red-500 text-sm mt-1">{errors.saleUnitStock}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            تنبيه عند (وحدات)
                          </label>
                          <input
                            type="text"
                            value={formData.saleLowStockThreshold}
                            onChange={(e) =>
                              handleInputChange(
                                'saleLowStockThreshold',
                                parseInt(e.target.value) || 0
                              )
                            }
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.saleLowStockThreshold ? 'border-red-500' : 'border-gray-300'
                            }`}
                          />
                          {errors.saleLowStockThreshold && (
                            <p className="text-red-500 text-sm mt-1">
                              {errors.saleLowStockThreshold}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.saleStockAlert}
                            onChange={(e) => handleInputChange('saleStockAlert', e.target.checked)}
                            className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-sm font-medium text-gray-700">
                            تفعيل تنبيه المخزون المنخفض
                          </span>
                        </label>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4">مخزون الجرد</h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            عدد الوحدات في المخزون
                          </label>
                          <input
                            type="text"
                            value={formData.inventoryUnitStock}
                            onChange={(e) =>
                              handleInputChange('inventoryUnitStock', parseInt(e.target.value) || 0)
                            }
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.inventoryUnitStock ? 'border-red-500' : 'border-gray-300'
                            }`}
                          />
                          {errors.inventoryUnitStock && (
                            <p className="text-red-500 text-sm mt-1">{errors.inventoryUnitStock}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            تنبيه عند (وحدات)
                          </label>
                          <input
                            type="text"
                            value={formData.inventoryLowStockThreshold}
                            onChange={(e) =>
                              handleInputChange(
                                'inventoryLowStockThreshold',
                                parseInt(e.target.value) || 0
                              )
                            }
                            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                              errors.inventoryLowStockThreshold
                                ? 'border-red-500'
                                : 'border-gray-300'
                            }`}
                          />
                          {errors.inventoryLowStockThreshold && (
                            <p className="text-red-500 text-sm mt-1">
                              {errors.inventoryLowStockThreshold}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.inventoryStockAlert}
                            onChange={(e) =>
                              handleInputChange('inventoryStockAlert', e.target.checked)
                            }
                            className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-sm font-medium text-gray-700">
                            تفعيل تنبيه المخزون المنخفض
                          </span>
                        </label>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4">السعر</h3>

                      <div className="max-w-xs">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {formData.saleType === 'retail'
                            ? `السعر القطاعي - ${getPriceLabel()}`
                            : `سعر الجملة - ${getPriceLabel()}`}{' '}
                          *
                        </label>
                        <input
                          type="text"
                          value={
                            formData.saleType === 'retail'
                              ? formData.retailPrice === ''
                                ? ''
                                : String(formData.retailPrice)
                              : formData.wholesalePrice === ''
                                ? ''
                                : String(formData.wholesalePrice)
                          }
                          onChange={(e) => {
                            handleInputChange(
                              formData.saleType === 'retail' ? 'retailPrice' : 'wholesalePrice',
                              e.target.value
                            )
                          }}
                          onBlur={(e) => {
                            if (e.target.value.trim() && e.target.value !== '') {
                              const fieldName =
                                formData.saleType === 'retail' ? 'retailPrice' : 'wholesalePrice'
                              const validated = validatePrice(e.target.value, fieldName)
                              if (validated !== null) {
                                handleInputChange(fieldName, validated)
                              }
                            }
                          }}
                          className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                            formData.saleType === 'retail'
                              ? errors.retailPrice
                                ? 'border-red-500'
                                : 'border-gray-300'
                              : errors.wholesalePrice
                                ? 'border-red-500'
                                : 'border-gray-300'
                          }`}
                          placeholder="0.00"
                        />
                        {formData.saleType === 'retail' && errors.retailPrice && (
                          <p className="text-red-500 text-sm mt-1">{errors.retailPrice}</p>
                        )}
                        {formData.saleType === 'wholesale' && errors.wholesalePrice && (
                          <p className="text-red-500 text-sm mt-1">{errors.wholesalePrice}</p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between">
              <button
                type="button"
                onClick={handleBack}
                disabled={isSubmitting}
                className="flex items-center gap-2 bg-gray-200 text-gray-700 px-6 py-3 rounded-md hover:bg-gray-300 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
                <span>السابق</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-4 h-4" />
                <span>{isSubmitting ? 'جاري الحفظ...' : 'حفظ المنتج'}</span>
              </button>
            </div>

            {/* Success/Error Message */}
            {submitMessage && (
              <div
                className={`mt-4 p-4 rounded-lg flex items-center gap-3 ${
                  submitMessage.type === 'success'
                    ? 'bg-green-50 text-green-800 border border-green-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                {submitMessage.type === 'success' ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  <XCircle className="w-5 h-5" />
                )}
                <span className="font-medium">{submitMessage.text}</span>
              </div>
            )}
          </>
        )}
      </form>
    </div>
  )
}
