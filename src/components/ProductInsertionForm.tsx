import React, { useState } from 'react'
import { Package, Barcode, Toggle, Save } from 'lucide-react'
import { Product, ProductMeasurementType, StockPackage } from '../shared/types'
import { packagesToBaseUnits } from '../utils/stockConversions'

interface ProductFormData {
  name: string
  category: string
  barcode: string
  isActive: boolean
  measurementType: ProductMeasurementType
  packageLabel: string
  packageSize: number
  currentPackageStock: number
  lowStockPackageThreshold: number
  retailPrice: number
  wholesalePrice: number
}

const initialFormData: ProductFormData = {
  name: '',
  category: '',
  barcode: '',
  isActive: true,
  measurementType: 'unit',
  packageLabel: '',
  packageSize: 0,
  currentPackageStock: 0,
  lowStockPackageThreshold: 0,
  retailPrice: 0,
  wholesalePrice: 0
}

interface ProductInsertionFormProps {
  onSubmit: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => void
}

export const ProductInsertionForm: React.FC<ProductInsertionFormProps> = ({ onSubmit }) => {
  const [formData, setFormData] = useState<ProductFormData>(initialFormData)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleInputChange = (field: keyof ProductFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) newErrors.name = 'اسم المنتج مطلوب'
    if (!formData.category.trim()) newErrors.category = 'الفئة مطلوبة'
    if (!formData.packageLabel.trim()) newErrors.packageLabel = 'اسم العبوة مطلوب'
    if (formData.packageSize <= 0) newErrors.packageSize = 'حجم العبوة يجب أن يكون أكبر من صفر'
    if (formData.currentPackageStock < 0)
      newErrors.currentPackageStock = 'الكمية الحالية لا يمكن أن تكون سالبة'
    if (formData.lowStockPackageThreshold < 0)
      newErrors.lowStockPackageThreshold = 'حد التنبيه لا يمكن أن يكون سالباً'
    if (formData.retailPrice <= 0) newErrors.retailPrice = 'السعر القطاعي مطلوب'
    if (formData.wholesalePrice <= 0) newErrors.wholesalePrice = 'سعر الجملة مطلوب'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) return

    // Convert package units to base units for internal storage
    const stockPackage: StockPackage = {
      label: formData.packageLabel,
      packageSize: formData.packageSize
    }

    const product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> = {
      name: formData.name,
      category: formData.category,
      measurementType: formData.measurementType,
      currentStock: packagesToBaseUnits(formData.currentPackageStock, formData.packageSize),
      lowStockThreshold: packagesToBaseUnits(
        formData.lowStockPackageThreshold,
        formData.packageSize
      ),
      stockPackage,
      retailPrice: formData.retailPrice,
      wholesalePrice: formData.wholesalePrice,
      isActive: formData.isActive,
      barcode: formData.barcode || undefined
    }

    console.log('Product to be saved:', product)
    onSubmit(product)

    // Reset form
    setFormData(initialFormData)
  }

  const getPriceLabel = () => {
    return formData.measurementType === 'unit' ? 'سعر القطعة' : 'سعر الكيلو'
  }

  const getPackageSizeLabel = () => {
    return formData.measurementType === 'unit' ? 'عدد القطع في العبوة' : 'الكيلوجرامات في العبوة'
  }

  const getPackageSizeHelper = () => {
    return formData.measurementType === 'unit'
      ? 'مثال: 24 قطعة في الكرتونة'
      : 'مثال: 25 كيلو في الشيكارة'
  }

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="flex items-center gap-3 mb-6">
        <Package className="w-6 h-6 text-blue-600" />
        <h2 className="text-2xl font-bold text-gray-900">إضافة منتج جديد</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Basic Info */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">المعلومات الأساسية</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">اسم المنتج *</label>
              <input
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

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">الفئة *</label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => handleInputChange('category', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.category ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="مثال: بسكويت ووافر"
              />
              {errors.category && <p className="text-red-500 text-sm mt-1">{errors.category}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Barcode className="w-4 h-4 inline mr-1" />
                الباركود
              </label>
              <input
                type="text"
                value={formData.barcode}
                onChange={(e) => handleInputChange('barcode', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="اختياري"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">حالة المنتج</label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleInputChange('isActive', !formData.isActive)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md transition-colors ${
                    formData.isActive
                      ? 'bg-green-100 text-green-800 border border-green-300'
                      : 'bg-gray-100 text-gray-600 border border-gray-300'
                  }`}
                >
                  <Toggle className="w-4 h-4" />
                  {formData.isActive ? 'متاح للبيع' : 'غير متاح'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Selling Type */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">نوع البيع</h3>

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
              <span className="text-gray-700">يباع بالعدد</span>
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
              <span className="text-gray-700">يباع بالوزن</span>
            </label>
          </div>
        </div>

        {/* Section 3: Package Definition */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">تعريف العبوة</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">اسم العبوة *</label>
              <input
                type="text"
                value={formData.packageLabel}
                onChange={(e) => handleInputChange('packageLabel', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.packageLabel ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder={formData.measurementType === 'unit' ? 'مثال: كرتونة' : 'مثال: شيكارة'}
              />
              {errors.packageLabel && (
                <p className="text-red-500 text-sm mt-1">{errors.packageLabel}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {getPackageSizeLabel()} *
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.packageSize}
                onChange={(e) => handleInputChange('packageSize', parseFloat(e.target.value) || 0)}
                className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.packageSize ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="0"
              />
              <p className="text-gray-500 text-xs mt-1">{getPackageSizeHelper()}</p>
              {errors.packageSize && (
                <p className="text-red-500 text-sm mt-1">{errors.packageSize}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 4: Initial Stock */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">المخزون الحالي</h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              الكمية الحالية ({formData.packageLabel || 'العبوات'})
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.currentPackageStock}
              onChange={(e) =>
                handleInputChange('currentPackageStock', parseFloat(e.target.value) || 0)
              }
              className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.currentPackageStock ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="0"
            />
            {errors.currentPackageStock && (
              <p className="text-red-500 text-sm mt-1">{errors.currentPackageStock}</p>
            )}
          </div>
        </div>

        {/* Section 5: Low Stock Threshold */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">تنبيه المخزون المنخفض</h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              تنبيه عند وصول المخزون إلى ({formData.packageLabel || 'العبوات'})
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.lowStockPackageThreshold}
              onChange={(e) =>
                handleInputChange('lowStockPackageThreshold', parseFloat(e.target.value) || 0)
              }
              className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.lowStockPackageThreshold ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="0"
            />
            {errors.lowStockPackageThreshold && (
              <p className="text-red-500 text-sm mt-1">{errors.lowStockPackageThreshold}</p>
            )}
          </div>
        </div>

        {/* Section 6: Pricing */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">الأسعار</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                السعر القطاعي - {getPriceLabel()} *
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.retailPrice}
                onChange={(e) => handleInputChange('retailPrice', parseFloat(e.target.value) || 0)}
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
                type="number"
                step="0.01"
                value={formData.wholesalePrice}
                onChange={(e) =>
                  handleInputChange('wholesalePrice', parseFloat(e.target.value) || 0)
                }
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

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 transition-colors font-medium"
          >
            <Save className="w-4 h-4" />
            حفظ المنتج
          </button>
        </div>
      </form>
    </div>
  )
}
