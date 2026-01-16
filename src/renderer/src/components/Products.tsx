import { useState, useEffect } from 'react'
import {
  ArrowRight,
  Plus,
  AlertTriangle,
  Search,
  Trash2,
  PackagePlus,
  ScanBarcode
} from 'lucide-react'
import { Product, ProductStockDisplay } from '../../../shared/types'
import { ProductInsertionForm } from './ProductInsertionForm'
import { ProductDetailsModal } from './ProductDetailsModal'
import FillStockModal from './FillStockModal'
import { productToDisplayFormat } from '../../../utils/stockConversions'
import { useProducts } from '../hooks/useProducts'
import { useBarcodeScanner } from '../hooks/useBarcodeScanner'

interface ProductsProps {
  onBack: () => void
}

export default function Products({ onBack }: ProductsProps): React.ReactElement {
  const { products, isLoading, loadProducts, updateProduct, deleteProduct } = useProducts()
  const [showForm, setShowForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [showFillStock, setShowFillStock] = useState(false)

  // Barcode scanner integration - auto-search when scanning
  const { barcode: _scannedBarcode, isScanning } = useBarcodeScanner({
    onScan: (code) => {
      // Auto-fill search query with scanned barcode
      setSearchQuery(code)
    },
    minLength: 4,
    enabled: !showForm // Only enable when not showing the form
  })

  // Load products from database on mount
  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  const handleProductSuccess = (): void => {
    setShowForm(false)
    loadProducts()
  }

  const handleProductUpdate = async (updatedProduct: Product): Promise<void> => {
    const success = await updateProduct(updatedProduct)
    if (success) {
      setShowDetails(false)
      setSelectedProduct(null)
    }
  }

  const handleViewDetails = (product: Product): void => {
    setSelectedProduct(product)
    setShowDetails(true)
  }

  const handleFillStock = (product: Product): void => {
    setSelectedProduct(product)
    setShowFillStock(true)
  }

  const handleDeleteProduct = async (product: Product): Promise<void> => {
    await deleteProduct(product.id, product.name)
  }

  // Convert products to display format
  const displayProducts = products.map(productToDisplayFormat)

  // Filter by search query
  const filteredProducts = displayProducts.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.barcode && p.barcode.includes(searchQuery))
  )

  // Compact product card
  const renderCompactCard = (product: ProductStockDisplay): React.ReactElement => {
    const hasSaleAlert = product.saleStock?.isLowStock && product.saleStock?.alertEnabled
    const hasInventoryAlert =
      product.inventoryStock?.isLowStock && product.inventoryStock?.alertEnabled
    const originalProduct = products.find((p) => p.id === product.id)!

    return (
      <div
        key={product.id}
        className="bg-white rounded-lg border border-gray-200 p-3 transition-all hover:shadow-md cursor-pointer"
        onClick={() => handleViewDetails(originalProduct)}
      >
        {/* Header Row */}
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-gray-900 truncate text-sm">{product.name}</h3>
            {product.barcode && <p className="text-xs text-gray-500 truncate">{product.barcode}</p>}
          </div>
          <div className="flex items-center gap-1 shrink-0 ml-2">
            {originalProduct.measurementType === 'unit' && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleFillStock(originalProduct)
                }}
                className="px-2 py-1 text-blue-600 hover:bg-blue-50 rounded transition-colors flex items-center gap-1 cursor-pointer"
                title="ملئ المعروض"
              >
                <span className="text-xs font-medium">ملئ المعروض</span>
                <PackagePlus className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleDeleteProduct(originalProduct)
              }}
              className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
              title="حذف"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stock Indicators */}
        <div className="flex flex-col gap-1 mb-2">
          {product.saleStock && (
            <div className="flex items-center gap-1">
              <span className="text-xs text-gray-600">بيع:</span>
              <span
                className={`px-2 py-0.5 rounded-full font-medium text-xs ${
                  product.saleStock.isLowStock && product.saleStock.alertEnabled
                    ? 'bg-red-100 text-red-700'
                    : 'bg-green-100 text-green-700'
                }`}
              >
                {product.saleStock.remainingPieces !== undefined && product.packageInfo ? (
                  // Show "X cartons + Y pieces" format
                  product.saleStock.quantity > 0 || product.saleStock.remainingPieces > 0 ? (
                    <>
                      {product.saleStock.quantity > 0 &&
                        `${product.saleStock.quantity} ${product.saleStock.unit}`}
                      {product.saleStock.quantity > 0 &&
                        product.saleStock.remainingPieces > 0 &&
                        ' + '}
                      {product.saleStock.remainingPieces > 0 &&
                        `${product.saleStock.remainingPieces} قطعة`}
                    </>
                  ) : (
                    '0 قطعة'
                  )
                ) : (
                  // Regular display for products without package
                  `${product.saleStock.quantity} ${product.saleStock.unit}`
                )}
              </span>
              {hasSaleAlert && <AlertTriangle className="w-3 h-3 text-red-600" />}
            </div>
          )}
          {product.inventoryStock && (
            <div className="flex items-center gap-1">
              <span className="text-xs text-gray-600">جرد:</span>
              <span
                className={`px-2 py-0.5 rounded-full font-medium text-xs ${
                  product.inventoryStock.isLowStock && product.inventoryStock.alertEnabled
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-blue-100 text-blue-700'
                }`}
              >
                {product.inventoryStock.quantity} {product.inventoryStock.unit}
              </span>
              {hasInventoryAlert && <AlertTriangle className="w-3 h-3 text-orange-600" />}
            </div>
          )}
        </div>

        {/* Price Row */}
        <div className="font-bold text-green-600 text-sm">
          {product.retailPrice?.toFixed(2) || product.wholesalePrice?.toFixed(2)} ج
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full bg-gray-100">
      {/* Header */}
      <div className="bg-white shadow-md border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors"
            >
              <ArrowRight size={20} />
              العودة
            </button>
            <h1 className="text-2xl font-bold text-gray-800">إدارة المنتجات</h1>
          </div>

          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Plus size={20} />
            {showForm ? 'إلغاء' : 'إضافة منتج'}
          </button>
        </div>

        {/* Search Bar */}
        {!showForm && (
          <div className="relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            {isScanning && (
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                <ScanBarcode className="w-5 h-5 text-blue-600 animate-pulse" />
                <span className="text-sm text-blue-600 font-medium">جاري المسح...</span>
              </div>
            )}
            <input
              type="text"
              placeholder="ابحث عن منتج (الاسم أو الباركود)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-6">
        {showForm ? (
          <ProductInsertionForm
            onSuccess={handleProductSuccess}
            onCancel={() => setShowForm(false)}
          />
        ) : isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="text-gray-500 text-lg mt-4">جاري تحميل المنتجات...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* All Products Section */}
            {filteredProducts.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-gray-800 mb-4">
                  المنتجات ({filteredProducts.length})
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                  {filteredProducts.map(renderCompactCard)}
                </div>
              </div>
            )}

            {/* Empty State */}
            {filteredProducts.length === 0 && (
              <div className="text-center py-12">
                <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">
                  {searchQuery ? 'لا توجد نتائج للبحث' : 'لا توجد منتجات'}
                </p>
                <p className="text-gray-400 text-sm mt-2">
                  {searchQuery ? 'جرب البحث بكلمات مختلفة' : 'ابدأ بإضافة منتج جديد'}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Product Details Modal */}
      {showDetails && selectedProduct && (
        <ProductDetailsModal
          product={selectedProduct}
          onClose={() => {
            setShowDetails(false)
            setSelectedProduct(null)
          }}
          onSave={handleProductUpdate}
        />
      )}

      {/* Fill Stock Modal */}
      {showFillStock && selectedProduct && (
        <FillStockModal
          product={selectedProduct}
          onClose={() => {
            setShowFillStock(false)
            setSelectedProduct(null)
          }}
          onSuccess={() => {
            loadProducts()
          }}
        />
      )}
    </div>
  )
}
