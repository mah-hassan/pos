import React from 'react'
import { Package, AlertTriangle, Eye, EyeOff } from 'lucide-react'
import { Product } from '../../../shared/types'
import { productToDisplayFormat } from '../../../utils/stockConversions'

interface ProductsListProps {
  products: Product[]
}

export const ProductsList: React.FC<ProductsListProps> = ({ products }) => {
  if (products.length === 0) {
    return (
      <div className="text-center py-12">
        <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد منتجات</h3>
        <p className="text-gray-500">ابدأ بإضافة منتج جديد</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
          <Package className="w-5 h-5" />
          قائمة المنتجات ({products.length})
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                المنتج
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                الفئة
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                المخزون
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                السعر القطاعي
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                سعر الجملة
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                الحالة
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {products.map((product) => {
              const displayData = productToDisplayFormat(product)

              return (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{product.name}</div>
                      {product.barcode && (
                        <div className="text-xs text-gray-500">باركود: {product.barcode}</div>
                      )}
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-900">{product.category}</span>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900">
                        {displayData.packagesInStock} {displayData.packageLabel}
                      </span>
                      {displayData.isLowStock && (
                        <div className="flex items-center gap-1 bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs">
                          <AlertTriangle className="w-3 h-3" />
                          مخزون منخفض
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      تنبيه عند: {displayData.lowStockPackageThreshold} {displayData.packageLabel}
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-900">
                      {product.retailPrice.toFixed(2)} ج.م
                    </span>
                    <div className="text-xs text-gray-500">
                      {product.measurementType === 'unit' ? 'للقطعة' : 'للكيلو'}
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-900">
                      {product.wholesalePrice.toFixed(2)} ج.م
                    </span>
                    <div className="text-xs text-gray-500">
                      {product.measurementType === 'unit' ? 'للقطعة' : 'للكيلو'}
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {product.isActive ? (
                        <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                          <Eye className="w-3 h-3" />
                          متاح
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-800 px-2 py-1 rounded-full text-xs font-medium">
                          <EyeOff className="w-3 h-3" />
                          غير متاح
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
