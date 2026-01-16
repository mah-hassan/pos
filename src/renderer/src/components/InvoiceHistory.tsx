import { useState, useEffect } from 'react'
import { ArrowRight, History, Calendar, Eye, Receipt, Edit, Trash2, Save, X } from 'lucide-react'
import { Invoice, SaleItem } from '../../../shared/types'
import { IPC_CHANNELS, isSuccessResponse } from '../../../shared/ipc'

interface InvoiceHistoryProps {
  onBack: () => void
}

export default function InvoiceHistory({ onBack }: InvoiceHistoryProps): React.ReactElement {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editedItems, setEditedItems] = useState<SaleItem[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadInvoices()
  }, [])

  const loadInvoices = async (): Promise<void> => {
    setIsLoading(true)
    try {
      const response = await window.electron.ipcRenderer.invoke(IPC_CHANNELS.INVOICE_GET_ALL, {
        limit: 100
      })

      if (isSuccessResponse(response)) {
        setInvoices(response.data as Invoice[])
      }
    } catch (error) {
      console.error('Error loading invoices:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleViewDetails = (invoice: Invoice): void => {
    setSelectedInvoice(invoice)
    setEditedItems(JSON.parse(JSON.stringify(invoice.items))) // Deep copy
    setShowDetails(true)
    setIsEditing(false)
    setError(null)
  }

  const handleStartEdit = (): void => {
    setIsEditing(true)
  }

  const handleCancelEdit = (): void => {
    if (selectedInvoice) {
      setEditedItems(JSON.parse(JSON.stringify(selectedInvoice.items)))
    }
    setIsEditing(false)
    setError(null)
  }

  const handleRemoveItem = (index: number): void => {
    setEditedItems(editedItems.filter((_, i) => i !== index))
  }

  const handleQuantityChange = (index: number, newQuantity: number): void => {
    if (newQuantity <= 0) return

    const newItems = [...editedItems]
    newItems[index] = {
      ...newItems[index],
      quantity: newQuantity,
      totalPrice: newQuantity * newItems[index].unitPrice
    }
    setEditedItems(newItems)
  }

  const handleSaveEdit = async (): Promise<void> => {
    if (!selectedInvoice || editedItems.length === 0) {
      setError('يجب أن تحتوي الفاتورة على منتج واحد على الأقل')
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      const totalAmount = editedItems.reduce((sum, item) => sum + item.totalPrice, 0)

      const response = await window.electron.ipcRenderer.invoke(IPC_CHANNELS.INVOICE_UPDATE, {
        invoiceId: selectedInvoice.id,
        items: editedItems,
        totalAmount
      })

      if (isSuccessResponse(response)) {
        // Reload invoices and update selected invoice
        await loadInvoices()
        const invoice = response.data as Invoice
        setSelectedInvoice(invoice)
        setEditedItems(JSON.parse(JSON.stringify(invoice.items)))
        setIsEditing(false)
        alert('تم تحديث الفاتورة بنجاح')
      } else {
        setError(response.error?.message || 'فشل تحديث الفاتورة')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تحديث الفاتورة')
    } finally {
      setIsSaving(false)
    }
  }

  const formatDate = (date: Date): string => {
    const d = new Date(date)
    return d.toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="w-full h-full bg-gray-100">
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
              <History size={28} />
              الفواتير السابقة
            </h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="text-gray-500 text-lg mt-4">جاري تحميل الفواتير...</p>
          </div>
        ) : invoices.length === 0 ? (
          <div className="text-center py-12">
            <Receipt className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">لا توجد فواتير</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">
                    رقم الفاتورة
                  </th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                    عدد الأصناف
                  </th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                    الإجمالي
                  </th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                    التاريخ
                  </th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                    إجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <span className="font-medium text-gray-900">{invoice.invoiceNumber}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-gray-700">{invoice.items.length}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-bold text-green-600 text-lg">
                        {invoice.totalAmount.toFixed(2)} ج
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2 text-gray-600 text-sm">
                        <Calendar size={16} />
                        {formatDate(invoice.createdAt)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleViewDetails(invoice)}
                        className="inline-flex items-center gap-2 px-3 py-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      >
                        <Eye size={16} />
                        عرض
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invoice Details Modal */}
      {showDetails && selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-3xl max-h-[90vh] overflow-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6 pb-4 border-b">
              <h2 className="text-2xl font-bold text-gray-800">
                {isEditing ? 'تعديل الفاتورة' : 'تفاصيل الفاتورة'}
              </h2>
              <button
                onClick={() => {
                  setShowDetails(false)
                  setIsEditing(false)
                }}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">
                {error}
              </div>
            )}

            {/* Invoice Info */}
            <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="col-span-2">
                <p className="text-sm text-gray-600">رقم الفاتورة</p>
                <p className="font-bold text-gray-900">{selectedInvoice.invoiceNumber}</p>
              </div>
              <div className="col-span-2">
                <p className="text-sm text-gray-600">التاريخ</p>
                <p className="font-bold text-gray-900">{formatDate(selectedInvoice.createdAt)}</p>
              </div>
            </div>

            {/* Items Table */}
            <div className="mb-6">
              <h3 className="font-semibold text-gray-800 mb-3">الأصناف</h3>
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-right text-sm font-semibold text-gray-700">
                        المنتج
                      </th>
                      <th className="px-4 py-2 text-center text-sm font-semibold text-gray-700">
                        النوع
                      </th>
                      <th className="px-4 py-2 text-center text-sm font-semibold text-gray-700">
                        الكمية
                      </th>
                      <th className="px-4 py-2 text-center text-sm font-semibold text-gray-700">
                        سعر الوحدة
                      </th>
                      <th className="px-4 py-2 text-center text-sm font-semibold text-gray-700">
                        الإجمالي
                      </th>
                      {isEditing && (
                        <th className="px-4 py-2 text-center text-sm font-semibold text-gray-700">
                          إجراءات
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {editedItems.map((item, index) => (
                      <tr key={index}>
                        <td className="px-4 py-3 text-gray-900">{item.productName}</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              item.saleType === 'retail'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {item.saleType === 'retail' ? 'قطاعي' : 'جملة'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center text-gray-700">
                          {isEditing ? (
                            <input
                              type="number"
                              min="1"
                              step={item.measurementType === 'weight' ? '0.1' : '1'}
                              value={item.quantity}
                              onChange={(e) =>
                                handleQuantityChange(index, parseFloat(e.target.value) || 0)
                              }
                              className="w-20 px-2 py-1 border border-gray-300 rounded text-center"
                            />
                          ) : (
                            item.quantity
                          )}{' '}
                          {item.measurementType === 'weight' ? 'كجم' : 'قطعة'}
                        </td>
                        <td className="px-4 py-3 text-center text-gray-700">
                          {item.unitPrice.toFixed(2)} ج
                        </td>
                        <td className="px-4 py-3 text-center font-semibold text-gray-900">
                          {item.totalPrice.toFixed(2)} ج
                        </td>
                        {isEditing && (
                          <td className="px-4 py-3 text-center">
                            <button
                              onClick={() => handleRemoveItem(index)}
                              className="p-1 text-red-600 hover:bg-red-50 rounded"
                              title="حذف"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Total */}
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
              <span className="text-lg font-semibold text-gray-700">الإجمالي الكلي:</span>
              <span className="text-2xl font-bold text-green-600">
                {editedItems.reduce((sum, item) => sum + item.totalPrice, 0).toFixed(2)} ج
              </span>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex justify-end gap-3">
              {isEditing ? (
                <>
                  <button
                    onClick={handleCancelEdit}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-6 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    <X size={18} />
                    إلغاء
                  </button>
                  <button
                    onClick={handleSaveEdit}
                    disabled={isSaving || editedItems.length === 0}
                    className="flex items-center gap-2 px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Save size={18} />
                    {isSaving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setShowDetails(false)}
                    className="px-6 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                  >
                    إغلاق
                  </button>
                  <button
                    onClick={handleStartEdit}
                    className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                  >
                    <Edit size={18} />
                    تعديل
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
