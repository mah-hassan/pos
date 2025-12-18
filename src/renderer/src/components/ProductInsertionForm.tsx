import React, { useState } from 'react'
import { Package, Barcode, Save } from 'lucide-react'
import { Product, ProductMeasurementType, StockPackage } from '../../../shared/types'
import { packagesToBaseUnits } from '../../../utils/stockConversions'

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
    setFormData(initialFormData)
  }

  const getPriceLabel = () => {
    return formData.measurementType === 'unit' ? 'سعر القطعة' : 'سعر الكيلو'
  }

  const getPackageSizeLabel = () => {
    return formData.measurementType === 'unit' ? 'عدد القطع في العبوة' : 'الكيلوجرامات في العبوة'
  }

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="flex items-center gap-3 mb-6">
        <Package className="w-6 h-6 text-blue-600" />
        <h2 className="text-2xl font-bold text-gray-900">إضافة منتج جديد</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">المعلومات الأساسية</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">اسم المنتج *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md ${errors.name ? 'border-red-500' : 'border-gray-300'}`}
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
                className={`w-full px-3 py-2 border rounded-md ${errors.category ? 'border-red-500' : 'border-gray-300'}`}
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="اختياري"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">حالة المنتج</label>
              <button
                type="button"
                onClick={() => handleInputChange('isActive', !formData.isActive)}
                className={`px-4 py-2 rounded-md ${
                  formData.isActive
                    ? 'bg-green-100 text-green-800 border border-green-300'
                    : 'bg-gray-100 text-gray-600 border border-gray-300'
                }`}
              >
                {formData.isActive ? 'متاح للبيع' : 'غير متاح'}
              </button>
            </div>
          </div>
        </div>

        {/* Selling Type */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">نوع البيع</h3>
          <div className="flex gap-6">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                value="unit"
                checked={formData.measurementType === 'unit'}
                onChange={(e) => handleInputChange('measurementType', e.target.value)}
                className="w-4 h-4"
              />
              <span>يباع بالعدد</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                value="weight"
                checked={formData.measurementType === 'weight'}
                onChange={(e) => handleInputChange('measurementType', e.target.value)}
                className="w-4 h-4"
              />
              <span>يباع بالوزن</span>
            </label>
          </div>
        </div>

        {/* Package Definition */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">تعريف العبوة</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">اسم العبوة *</label>
              <input
                type="text"
                value={formData.packageLabel}
                onChange={(e) => handleInputChange('packageLabel', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md ${errors.packageLabel ? 'border-red-500' : 'border-gray-300'}`}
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
                className={`w-full px-3 py-2 border rounded-md ${errors.packageSize ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.packageSize && (
                <p className="text-red-500 text-sm mt-1">{errors.packageSize}</p>
              )}
            </div>
          </div>
        </div>

        {/* Stock */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">المخزون</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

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
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
        </div>

        {/* Pricing */}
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
                className={`w-full px-3 py-2 border rounded-md ${errors.retailPrice ? 'border-red-500' : 'border-gray-300'}`}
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
                className={`w-full px-3 py-2 border rounded-md ${errors.wholesalePrice ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.wholesalePrice && (
                <p className="text-red-500 text-sm mt-1">{errors.wholesalePrice}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700"
          >
            <Save className="w-4 h-4" />
            حفظ المنتج
          </button>
        </div>
      </form>
    </div>
  )
}
