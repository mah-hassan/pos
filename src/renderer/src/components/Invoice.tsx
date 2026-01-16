import { useState, useEffect, useRef } from 'react'
import {
  ShoppingCart,
  Barcode,
  Trash2,
  ArrowRight,
  Plus,
  Minus,
  CheckCircle,
  ScanBarcode,
  AlertCircle,
  Printer,
  Save
} from 'lucide-react'
import { Product, SaleType, Invoice as InvoiceType } from '../../../shared/types'
import { useBarcodeScanner } from '../hooks/useBarcodeScanner'
import { IPC_CHANNELS, isSuccessResponse } from '../../../shared/ipc'
import { parseWeightBarcode } from '../../../shared/utils'

interface InvoiceItem {
  product: Product
  quantity: number
  itemSaleType: SaleType // Track sale type per item
  unitPrice: number
  totalPrice: number
}

interface InvoiceProps {
  saleType: SaleType
  onBack: () => void
}

export default function Invoice({ saleType, onBack }: InvoiceProps): React.ReactElement {
  const [barcodeInput, setBarcodeInput] = useState('')
  const [items, setItems] = useState<InvoiceItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isLoadingProduct, setIsLoadingProduct] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [showCheckoutModal, setShowCheckoutModal] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const barcodeInputRef = useRef<HTMLInputElement>(null)
  const quantityRefs = useRef<{ [key: string]: HTMLInputElement | null }>({})
  const timeoutRefs = useRef<NodeJS.Timeout[]>([]) // Track all timeouts for cleanup

  // Barcode scanner integration
  const { isScanning } = useBarcodeScanner({
    onScan: (code) => {
      handleBarcodeSubmit(code)
    },
    minLength: 4,
    enabled: true
  })

  // Focus barcode input on mount and cleanup timeouts on unmount
  useEffect(() => {
    barcodeInputRef.current?.focus()

    return () => {
      // Cleanup all pending timeouts to prevent memory leaks
      timeoutRefs.current.forEach(clearTimeout)
      timeoutRefs.current = []
    }
  }, [])

  const getProductByBarcode = async (barcode: string): Promise<Product | null> => {
    const response = await window.electron.ipcRenderer.invoke(
      IPC_CHANNELS.PRODUCT_GET_BY_BARCODE,
      barcode
    )

    if (isSuccessResponse(response)) {
      return response.data as Product | null
    }

    return null
  }

  const handleBarcodeSubmit = async (barcode: string): Promise<void> => {
    if (!barcode.trim()) {
      return
    }

    setError(null)
    setIsLoadingProduct(true)

    try {
      // Parse barcode to check if it's a weighted barcode
      const parsedBarcode = parseWeightBarcode(barcode.trim())

      // Determine which barcode to use for product lookup
      const lookupBarcode = parsedBarcode.isWeightBarcode
        ? parsedBarcode.productCode!
        : barcode.trim()

      const product = await getProductByBarcode(lookupBarcode)

      if (!product) {
        setError(`المنتج غير موجود: ${barcode}`)
        setIsLoadingProduct(false)
        setBarcodeInput('')
        return
      }

      // Determine item sale type and unit price
      let itemSaleType: SaleType
      let unitPrice = 0

      if (product.saleType === 'both') {
        // Product supports both, use current page default
        itemSaleType = saleType
        unitPrice = saleType === 'retail' ? product.retailPrice || 0 : product.wholesalePrice || 0
      } else {
        // Product has specific sale type, use it
        itemSaleType = product.saleType
        unitPrice =
          product.saleType === 'retail' ? product.retailPrice || 0 : product.wholesalePrice || 0
      }

      if (unitPrice === 0) {
        setError('المنتج ليس له سعر محدد')
        setIsLoadingProduct(false)
        setBarcodeInput('')
        return
      }

      // Determine quantity based on barcode type
      let quantity = 1
      let calculatedTotalPrice = unitPrice

      if (parsedBarcode.isWeightBarcode && product.measurementType === 'weight') {
        // For weighted products, use the weight from barcode
        quantity = parsedBarcode.weightInKg!
        calculatedTotalPrice = unitPrice * quantity
      }

      // Check if product already exists in items with same sale type
      const existingItemIndex = items.findIndex(
        (item) => item.product.id === product.id && item.itemSaleType === itemSaleType
      )

      if (existingItemIndex !== -1 && product.measurementType === 'unit') {
        // Only increment quantity for unit products
        const newItems = [...items]
        newItems[existingItemIndex].quantity += 1
        newItems[existingItemIndex].totalPrice =
          newItems[existingItemIndex].quantity * newItems[existingItemIndex].unitPrice
        setItems(newItems)

        // Focus on the quantity input of the existing item
        const timeout = setTimeout(() => {
          const input = quantityRefs.current[`${product.id}-${itemSaleType}`]
          if (input) {
            input.focus()
            input.select()
          }
        }, 0)
        timeoutRefs.current.push(timeout)
      } else {
        // Add new item (or add weighted item even if product exists)
        const newItem: InvoiceItem = {
          product,
          quantity,
          itemSaleType,
          unitPrice,
          totalPrice: calculatedTotalPrice
        }
        setItems([...items, newItem])

        // Focus on the quantity input of the new item
        const timeout = setTimeout(() => {
          const input = quantityRefs.current[`${product.id}-${itemSaleType}`]
          if (input) {
            input.focus()
            input.select()
          }
        }, 0)
        timeoutRefs.current.push(timeout)
      }

      setBarcodeInput('')
      setIsLoadingProduct(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تحميل المنتج')
      setIsLoadingProduct(false)
      setBarcodeInput('')
    }
  }

  const handleManualBarcodeSubmit = (e: React.FormEvent): void => {
    e.preventDefault()
    handleBarcodeSubmit(barcodeInput)
  }

  const handleBarcodePaste = (e: React.ClipboardEvent<HTMLInputElement>): void => {
    const pastedText = e.clipboardData.getData('text')

    // Auto-submit after paste
    const timeout = setTimeout(() => {
      if (pastedText.trim().length >= 4) {
        handleBarcodeSubmit(pastedText.trim())
        setBarcodeInput('')
      }
    }, 50)
    timeoutRefs.current.push(timeout)
  }

  const handleItemSaleTypeChange = (
    productId: string,
    currentSaleType: SaleType,
    newSaleType: SaleType
  ): void => {
    const newItems = items.map((item) => {
      if (item.product.id === Number(productId) && item.itemSaleType === currentSaleType) {
        // Update price based on new sale type
        const newUnitPrice =
          newSaleType === 'retail'
            ? item.product.retailPrice || 0
            : item.product.wholesalePrice || 0
        return {
          ...item,
          itemSaleType: newSaleType,
          unitPrice: newUnitPrice,
          totalPrice: item.quantity * newUnitPrice
        }
      }
      return item
    })
    setItems(newItems)
  }

  const handleQuantityChange = (
    productId: string,
    itemSaleType: SaleType,
    newQuantity: number
  ): void => {
    if (newQuantity < 0) return

    const newItems = items
      .map((item) => {
        if (item.product.id === Number(productId) && item.itemSaleType === itemSaleType) {
          return {
            ...item,
            quantity: newQuantity,
            totalPrice: newQuantity * item.unitPrice
          }
        }
        return item
      })
      .filter((item) => item.quantity > 0) // Remove items with 0 quantity

    setItems(newItems)

    // Refocus barcode input if item was removed
    if (newQuantity === 0) {
      barcodeInputRef.current?.focus()
    }
  }

  const handleRemoveItem = (productId: string, itemSaleType: SaleType): void => {
    setItems(
      items.filter(
        (item) => !(item.product.id === Number(productId) && item.itemSaleType === itemSaleType)
      )
    )
    barcodeInputRef.current?.focus()
  }

  const calculateTotal = (): number => {
    return items.reduce((sum, item) => sum + item.totalPrice, 0)
  }

  const handleCheckoutClick = (): void => {
    if (items.length === 0) return
    setShowCheckoutModal(true)
  }

  const handleSaveInvoice = async (shouldPrint: boolean): Promise<void> => {
    setIsSaving(true)
    setError(null)

    try {
      const totalAmount = calculateTotal()

      const invoice: Omit<InvoiceType, 'id' | 'invoiceNumber' | 'createdAt' | 'updatedAt'> = {
        items: items.map((item) => ({
          productId: item.product.id,
          productName: item.product.name,
          measurementType: item.product.measurementType,
          quantity: item.quantity,
          saleType: item.itemSaleType,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice
        })),
        totalAmount
      }

      const response = await window.electron.ipcRenderer.invoke(
        IPC_CHANNELS.INVOICE_CREATE,
        invoice
      )

      if (isSuccessResponse(response)) {
        if (shouldPrint) {
          // TODO: Implement print functionality
        }
        const invoiceData = response.data as { invoiceNumber: string }

        // Show success modal instead of blocking alert
        setSuccessMessage(
          `تم حفظ الفاتورة بنجاح\nرقم الفاتورة: ${invoiceData.invoiceNumber}\nالإجمالي: ${totalAmount.toFixed(2)} ج`
        )
        setShowSuccessModal(true)

        // Reset the invoice state
        setItems([])
        setBarcodeInput('')
        setShowCheckoutModal(false)
        setError(null)

        // Clear quantity refs to free memory
        quantityRefs.current = {}

        // Close success modal after 2 seconds and restore focus
        const timeout1 = setTimeout(() => {
          setShowSuccessModal(false)
          setSuccessMessage('')

          // Restore focus to barcode input
          const timeout2 = setTimeout(() => {
            barcodeInputRef.current?.focus()
          }, 100)
          timeoutRefs.current.push(timeout2)
        }, 2000)
        timeoutRefs.current.push(timeout1)
      } else {
        // Show the exact error message from the backend
        setError(response.error?.message || 'فشل حفظ الفاتورة')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء حفظ الفاتورة')
    } finally {
      setIsSaving(false)
    }
  }

  const getUnitLabel = (product: Product): string => {
    if (product.measurementType === 'weight') {
      return 'كجم'
    }

    if (saleType === 'wholesale' && product.packageDefinition) {
      return product.packageDefinition.label
    }

    return 'قطعة'
  }

  return (
    <div className="w-full h-full bg-gray-100 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-md border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors"
            >
              <ArrowRight size={20} />
              العودة
            </button>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <ShoppingCart size={28} />
              {saleType === 'retail' ? 'فاتورة جديدة - قطاعي' : 'فاتورة جديدة - جملة'}
            </h1>
          </div>
        </div>

        {/* Barcode Input */}
        <form onSubmit={handleManualBarcodeSubmit} className="mt-4">
          <div className="relative">
            <Barcode className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            {isScanning && (
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                <ScanBarcode className="w-5 h-5 text-blue-600 animate-pulse" />
                <span className="text-sm text-blue-600 font-medium">جاري المسح...</span>
              </div>
            )}
            <input
              ref={barcodeInputRef}
              type="text"
              placeholder="امسح الباركود أو أدخله يدوياً..."
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              onPaste={handleBarcodePaste}
              disabled={isLoadingProduct}
              className="w-full pr-10 pl-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg"
              autoComplete="off"
            />
          </div>
        </form>

        {/* Error Message */}
        {error && (
          <div className="mt-3 flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Items Table */}
      <div className="flex-1 overflow-auto p-6">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <ShoppingCart size={64} className="mb-4" />
            <p className="text-xl">السلة فارغة</p>
            <p className="text-sm mt-2">امسح منتج لإضافته</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">
                    المنتج
                  </th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                    النوع
                  </th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                    الكمية
                  </th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                    سعر الوحدة
                  </th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                    الإجمالي
                  </th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                    إجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((item, index) => (
                  <tr
                    key={`${item.product.id}-${item.itemSaleType}-${index}`}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900">{item.product.name}</p>
                        {item.product.barcode && (
                          <p className="text-sm text-gray-500">{item.product.barcode}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {item.product.saleType === 'both' ? (
                        <select
                          value={item.itemSaleType}
                          onChange={(e) =>
                            handleItemSaleTypeChange(
                              String(item.product.id),
                              item.itemSaleType,
                              e.target.value as SaleType
                            )
                          }
                          className="px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="retail">قطاعي</option>
                          <option value="wholesale">جملة</option>
                        </select>
                      ) : (
                        <span
                          className={`px-3 py-1 rounded-full text-sm font-medium ${
                            item.itemSaleType === 'retail'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {item.itemSaleType === 'retail' ? 'قطاعي' : 'جملة'}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() =>
                            handleQuantityChange(
                              String(item.product.id),
                              item.itemSaleType,
                              item.quantity - 1
                            )
                          }
                          className="p-1 rounded hover:bg-gray-200 text-gray-600"
                        >
                          <Minus size={16} />
                        </button>
                        <input
                          ref={(el) => {
                            quantityRefs.current[`${item.product.id}-${item.itemSaleType}`] = el
                          }}
                          type="number"
                          min="0"
                          step={item.product.measurementType === 'weight' ? '0.01' : '1'}
                          value={item.quantity}
                          onChange={(e) =>
                            handleQuantityChange(
                              String(item.product.id),
                              item.itemSaleType,
                              parseFloat(e.target.value) || 0
                            )
                          }
                          onFocus={(e) => e.target.select()}
                          className="w-24 text-center border border-gray-300 rounded px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                        <span className="text-sm text-gray-600 w-16">
                          {getUnitLabel(item.product)}
                        </span>
                        <button
                          onClick={() =>
                            handleQuantityChange(
                              String(item.product.id),
                              item.itemSaleType,
                              item.quantity + 1
                            )
                          }
                          className="p-1 rounded hover:bg-gray-200 text-gray-600"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-medium text-gray-700">
                        {item.unitPrice.toFixed(2)} ج
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-bold text-green-600 text-lg">
                        {item.totalPrice.toFixed(2)} ج
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleRemoveItem(String(item.product.id), item.itemSaleType)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer with Total and Checkout */}
      {items.length > 0 && (
        <div className="bg-white border-t border-gray-200 px-6 py-4 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-xl font-semibold text-gray-700">الإجمالي:</span>
              <span className="text-3xl font-bold text-green-600">
                {calculateTotal().toFixed(2)} ج
              </span>
            </div>

            <button
              onClick={handleCheckoutClick}
              disabled={isSaving}
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-lg flex items-center gap-2 text-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle size={24} />
              إتمام الشراء
            </button>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
            <h3 className="text-2xl font-bold text-gray-800 mb-6 text-center">حفظ الفاتورة</h3>

            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">الإجمالي:</span>
                <span className="text-2xl font-bold text-green-600">
                  {calculateTotal().toFixed(2)} ج
                </span>
              </div>
            </div>

            {error && (
              <div className="mb-4 flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg">
                <AlertCircle size={20} />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleSaveInvoice(true)}
                disabled={isSaving}
                className="px-6 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex flex-col items-center gap-2"
              >
                <Printer size={32} />
                <span className="font-semibold">طباعة وحفظ</span>
              </button>

              <button
                onClick={() => handleSaveInvoice(false)}
                disabled={isSaving}
                className="px-6 py-4 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex flex-col items-center gap-2"
              >
                {isSaving ? (
                  <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Save size={32} />
                )}
                <span className="font-semibold">
                  {isSaving ? 'جاري الحفظ...' : 'حفظ بدون طباعة'}
                </span>
              </button>
            </div>

            <button
              onClick={() => {
                setShowCheckoutModal(false)
                setError(null)
                // Restore focus when modal is closed
                setTimeout(() => {
                  barcodeInputRef.current?.focus()
                }, 100)
              }}
              disabled={isSaving}
              className="mt-4 w-full px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md animate-scale-in">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle size={40} className="text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-4 text-center">تم بنجاح!</h3>
              <p className="text-gray-600 text-center whitespace-pre-line">{successMessage}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
