import { FileText, Calendar, DollarSign, Receipt, ArrowRight } from 'lucide-react'
import { useState, useEffect } from 'react'
import { IPC_CHANNELS, isSuccessResponse } from '../../../shared/ipc'

interface Report {
  id: number
  reportType: string
  title: string
  startDate: string
  endDate: string
  invoiceCount: number
  totalAmount: number
  createdAt: string
}

interface ReportsProps {
  onBack: () => void
}

export default function Reports({ onBack }: ReportsProps): React.JSX.Element {
  const [reports, setReports] = useState<Report[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    loadReports()
  }, [])

  const loadReports = async (): Promise<void> => {
    setIsLoading(true)
    try {
      const response = await window.electron.ipcRenderer.invoke(IPC_CHANNELS.GET_REPORTS)

      if (isSuccessResponse(response)) {
        setReports(response.data as Report[])
      } else {
        console.error('Error loading reports:', response.error)
      }
    } catch (error) {
      console.error('Unexpected error loading reports:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatCurrency = (amount: number): string => {
    return amount.toFixed(2) + ' ج.م'
  }

  return (
    <div className="w-full h-full bg-gray-100 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-md border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FileText className="w-7 h-7 text-blue-600" />
          التقارير الأسبوعية
        </h1>
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg transition-colors"
        >
          <ArrowRight className="w-5 h-5" />
          رجوع
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-500 text-lg">جاري تحميل التقارير...</div>
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <FileText className="w-16 h-16 mb-4 opacity-50" />
            <p className="text-lg">لا توجد تقارير متاحة حالياً</p>
            <p className="text-sm mt-2">سيتم إنشاء تقارير تلقائياً عند حذف الفواتير القديمة</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reports.map((report) => (
              <div
                key={report.id}
                className="bg-white rounded-lg shadow-md border border-gray-200 p-6 hover:shadow-lg transition-shadow"
              >
                {/* Report Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <FileText className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">تقرير أسبوعي</h3>
                      <p className="text-xs text-gray-500">
                        #{report.id} - {formatDate(report.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Date Range */}
                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                    <Calendar className="w-4 h-4" />
                    <span className="font-medium">الفترة الزمنية:</span>
                  </div>
                  <div className="text-sm text-gray-700">
                    <div>من: {formatDate(report.startDate)}</div>
                    <div>إلى: {formatDate(report.endDate)}</div>
                  </div>
                </div>

                {/* Statistics */}
                <div className="space-y-3">
                  {/* Invoice Count */}
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Receipt className="w-5 h-5 text-blue-600" />
                      <span className="text-sm font-medium text-gray-700">عدد الفواتير</span>
                    </div>
                    <span className="text-lg font-bold text-blue-600">{report.invoiceCount}</span>
                  </div>

                  {/* Total Amount */}
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-green-600" />
                      <span className="text-sm font-medium text-gray-700">إجمالي المبيعات</span>
                    </div>
                    <span className="text-lg font-bold text-green-600">
                      {formatCurrency(report.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Summary */}
      {!isLoading && reports.length > 0 && (
        <div className="bg-white border-t border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              إجمالي التقارير: <span className="font-bold text-gray-900">{reports.length}</span>
            </div>
            <div className="text-sm text-gray-600">
              إجمالي الفواتير المؤرشفة:{' '}
              <span className="font-bold text-gray-900">
                {reports.reduce((sum, r) => sum + r.invoiceCount, 0)}
              </span>
            </div>
            <div className="text-sm text-gray-600">
              إجمالي المبيعات المؤرشفة:{' '}
              <span className="font-bold text-green-600">
                {formatCurrency(reports.reduce((sum, r) => sum + r.totalAmount, 0))}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
