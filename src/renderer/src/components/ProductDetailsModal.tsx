import { useState, useEffect } from 'react'
import { X, Save, Package } from 'lucide-react'
import { Product } from '../../../shared/types'
import { baseUnitsToPackages, packagesToBaseUnits } from '../../../utils/stockConversions'

interface ProductDetailsModalProps {
  product: Product
  onClose: () => void
  onSave: (product: Product) => void
}

export const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({
  product,
  onClose,
  onSave
}) => {
  const [editedProduct, setEditedProduct] = useState<Product>(product)

  // Display values for sale stock (packages + pieces)
  const [displaySalePackages, setDisplaySalePackages] = useState<number>(0)
  const [displaySalePieces, setDisplaySalePieces] = useState<number>(0)
  const [displaySaleThreshold, setDisplaySaleThreshold] = useState<number>(0)

  // Display values for inventory stock (packages only)
  const [displayInventoryStock, setDisplayInventoryStock] = useState<number>(0)
  const [displayInventoryThreshold, setDisplayInventoryThreshold] = useState<number>(0)

  // Unit labels for display
  const [saleStockUnit, setSaleStockUnit] = useState<string>('قطعة')
  const [inventoryStockUnit, setInventoryStockUnit] = useState<string>('قطعة')

  // Initialize display values from product ONCE on mount
  useEffect(() => {
    const pkg = product.packageDefinition

    // Also update editedProduct to match the initial product
    setEditedProduct(product)

    if (product.saleStock) {
      if (pkg) {
        // Has package - show as packages + pieces
        const wholePackages = Math.floor(product.saleStock.stock / pkg.packageSize)
        const remainingPieces = product.saleStock.stock % pkg.packageSize
        setDisplaySalePackages(wholePackages)
        setDisplaySalePieces(remainingPieces)
        setDisplaySaleThreshold(baseUnitsToPackages(product.saleStock.threshold, pkg.packageSize))
        setSaleStockUnit(pkg.label)
      } else {
        // No package - show in base units
        setDisplaySalePackages(0)
        setDisplaySalePieces(product.saleStock.stock)
        setDisplaySaleThreshold(product.saleStock.threshold)
        setSaleStockUnit(product.measurementType === 'weight' ? 'كيلو' : 'قطعة')
      }
    }

    if (product.inventoryStock) {
      if (pkg) {
        // Has package - always show in packages
        const displayPackages = baseUnitsToPackages(product.inventoryStock.stock, pkg.packageSize)
        setDisplayInventoryStock(displayPackages)
        setDisplayInventoryThreshold(
          baseUnitsToPackages(product.inventoryStock.threshold, pkg.packageSize)
        )
        setInventoryStockUnit(pkg.label)
      } else {
        // No package - show in base units
        setDisplayInventoryStock(product.inventoryStock.stock)
        setDisplayInventoryThreshold(product.inventoryStock.threshold)
        setInventoryStockUnit(product.measurementType === 'weight' ? 'كيلو' : 'قطعة')
      }
    }
  }, [product])

  const handleChange = (field: string, value: unknown): void => {
    setEditedProduct((prev) => ({ ...prev, [field]: value }))
  }

  const handleNestedChange = (parent: string, field: string, value: unknown): void => {
    setEditedProduct((prev) => ({
      ...prev,
      [parent]: {
        ...(prev[parent as keyof Product] as Record<string, unknown> | undefined || {}),
        [field]: value
      }
    }))
  }

  // Handle sale stock changes (packages + pieces)
  const handleSaleStockChange = (
    field: 'packages' | 'pieces' | 'threshold',
    value: number
  ): void => {
    const pkg = editedProduct.packageDefinition
    const intValue = Math.floor(value) // Ensure integer for packages/pieces

    if (field === 'packages') {
      setDisplaySalePackages(intValue)
      if (pkg) {
        // Calculate base units using current pieces value
        const baseUnits = intValue * pkg.packageSize + displaySalePieces
        handleNestedChange('saleStock', 'stock', baseUnits)
      }
    } else if (field === 'pieces') {
      setDisplaySalePieces(intValue)
      if (pkg) {
        // Calculate base units using current packages value
        const baseUnits = displaySalePackages * pkg.packageSize + intValue
        handleNestedChange('saleStock', 'stock', baseUnits)
      } else {
        handleNestedChange('saleStock', 'stock', intValue)
      }
    } else if (field === 'threshold') {
      setDisplaySaleThreshold(value)
      if (pkg) {
        handleNestedChange('saleStock', 'threshold', packagesToBaseUnits(value, pkg.packageSize))
      } else {
        handleNestedChange('saleStock', 'threshold', value)
      }
    }
  }

  // Handle inventory stock changes (packages only)
  const handleStockChange = (
    stockType: 'inventoryStock',
    field: 'stock' | 'threshold',
    displayValue: number
  ): void => {
    const pkg = editedProduct.packageDefinition
    const intValue = Math.floor(displayValue) // Ensure integer for packages
    let baseUnits = intValue

    // Convert from packages to base units if product has package definition
    if (pkg) {
      baseUnits = packagesToBaseUnits(intValue, pkg.packageSize)
    }

    handleNestedChange(stockType, field, baseUnits)

    // Update display values
    if (field === 'stock') setDisplayInventoryStock(intValue)
    else setDisplayInventoryThreshold(intValue)
  }

  const handleSave = (): void => {
    onSave(editedProduct)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <Package className="w-6 h-6 text-blue-600" />
            <h2 className="text-2xl font-bold text-gray-900">تفاصيل المنتج</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">المعلومات الأساسية</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    اسم المنتج *
                  </label>
                  <input
                    type="text"
                    value={editedProduct.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الباركود</label>
                  <input
                    type="text"
                    value={editedProduct.barcode || ''}
                    onChange={(e) => handleChange('barcode', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">الوصف</label>
                  <textarea
                    value={editedProduct.description || ''}
                    onChange={(e) => handleChange('description', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={2}
                  />
                </div>
              </div>
            </div>

            {/* Stock Information - Sale Stock */}
            {editedProduct.saleStock && (
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">مخزون المعروض</h3>
                {editedProduct.packageDefinition ? (
                  // Product with package - show packages + pieces
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        عدد {saleStockUnit}
                      </label>
                      <input
                        type="text"
                        value={displaySalePackages}
                        onChange={(e) => {
                          const val = e.target.value === '' ? 0 : parseInt(e.target.value)
                          if (!isNaN(val)) {
                            handleSaleStockChange('packages', val)
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        عدد القطع
                      </label>
                      <input
                        type="text"
                        value={displaySalePieces}
                        onChange={(e) => {
                          const val = e.target.value === '' ? 0 : parseInt(e.target.value)
                          if (!isNaN(val)) {
                            handleSaleStockChange('pieces', val)
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        حد التنبيه ({saleStockUnit})
                      </label>
                      <input
                        type="text"
                        value={displaySaleThreshold}
                        onChange={(e) =>
                          handleSaleStockChange('threshold', parseFloat(e.target.value) || 0)
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div className="flex items-end">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editedProduct.saleStock.alert}
                          onChange={(e) =>
                            handleNestedChange('saleStock', 'alert', e.target.checked)
                          }
                          className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-sm font-medium text-gray-700">تفعيل التنبيه</span>
                      </label>
                    </div>
                  </div>
                ) : (
                  // Product without package - show single quantity field
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        الكمية ({saleStockUnit})
                      </label>
                      <input
                        type="text"
                        value={displaySalePieces}
                        onChange={(e) =>
                          handleSaleStockChange('pieces', parseFloat(e.target.value) || 0)
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        حد التنبيه ({saleStockUnit})
                      </label>
                      <input
                        type="text"
                        value={displaySaleThreshold}
                        onChange={(e) =>
                          handleSaleStockChange('threshold', parseFloat(e.target.value) || 0)
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div className="flex items-end">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editedProduct.saleStock.alert}
                          onChange={(e) =>
                            handleNestedChange('saleStock', 'alert', e.target.checked)
                          }
                          className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-sm font-medium text-gray-700">تفعيل التنبيه</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Stock Information - Inventory Stock */}
            {editedProduct.inventoryStock && (
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  مخزون الجرد ({inventoryStockUnit})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      الكمية ({inventoryStockUnit})
                    </label>
                    <input
                      type="text"
                      value={displayInventoryStock}
                      onChange={(e) => {
                        const val = e.target.value === '' ? 0 : parseInt(e.target.value)
                        if (!isNaN(val)) {
                          handleStockChange('inventoryStock', 'stock', val)
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      حد التنبيه ({inventoryStockUnit})
                    </label>
                    <input
                      type="text"
                      value={displayInventoryThreshold}
                      onChange={(e) => {
                        const val = e.target.value === '' ? 0 : parseInt(e.target.value)
                        if (!isNaN(val)) {
                          handleStockChange('inventoryStock', 'threshold', val)
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editedProduct.inventoryStock.alert}
                        onChange={(e) =>
                          handleNestedChange('inventoryStock', 'alert', e.target.checked)
                        }
                        className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium text-gray-700">تفعيل التنبيه</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Pricing */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">الأسعار</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {editedProduct.retailPrice !== undefined && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      السعر القطاعي
                    </label>
                    <input
                      type="text"
                      value={editedProduct.retailPrice}
                      onChange={(e) => handleChange('retailPrice', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                )}
                {editedProduct.wholesalePrice !== undefined && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      سعر الجملة
                    </label>
                    <input
                      type="text"
                      value={editedProduct.wholesalePrice}
                      onChange={(e) =>
                        handleChange('wholesalePrice', parseFloat(e.target.value) || 0)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Package Info (read-only) */}
            {editedProduct.packageDefinition && (
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">معلومات العبوة</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      نوع العبوة
                    </label>
                    <input
                      type="text"
                      value={editedProduct.packageDefinition.label}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      حجم العبوة
                    </label>
                    <input
                      type="text"
                      value={editedProduct.packageDefinition.packageSize}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
          >
            إلغاء
          </button>
          <button
            onClick={handleSave}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            حفظ التعديلات
          </button>
        </div>
      </div>
    </div>
  )
}
