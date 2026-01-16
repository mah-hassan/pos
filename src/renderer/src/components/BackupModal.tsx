import { Download, Upload, Database, X } from 'lucide-react'
import { useState } from 'react'
import { IPC_CHANNELS, isSuccessResponse } from '../../../shared/ipc'

interface BackupModalProps {
  onClose: () => void
}

export default function BackupModal({ onClose }: BackupModalProps): React.JSX.Element {
  const [isProcessing, setIsProcessing] = useState(false)

  const handleAutoBackup = async (): Promise<void> => {
    setIsProcessing(true)
    try {
      const response = await window.electron.ipcRenderer.invoke(IPC_CHANNELS.AUTO_BACKUP)

      if (isSuccessResponse(response)) {
        alert('تم إنشاء نسخة احتياطية تلقائية بنجاح في مجلد البيانات')
      } else {
        alert(`فشل إنشاء النسخة الاحتياطية: ${response.error?.message}`)
      }
    } catch {
      alert('حدث خطأ أثناء إنشاء النسخة الاحتياطية')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleExportBackup = async (): Promise<void> => {
    setIsProcessing(true)
    try {
      const response = await window.electron.ipcRenderer.invoke(IPC_CHANNELS.BACKUP_DATABASE)

      if (isSuccessResponse(response)) {
        alert('تم تصدير النسخة الاحتياطية بنجاح')
      } else if (response.error?.code !== 'USER_CANCELLED') {
        alert(`فشل تصدير النسخة الاحتياطية: ${response.error?.message}`)
      }
    } catch {
      alert('حدث خطأ أثناء تصدير النسخة الاحتياطية')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleRestoreBackup = async (): Promise<void> => {
    if (!confirm('تحذير: سيتم استبدال البيانات الحالية بالنسخة الاحتياطية. هل أنت متأكد؟')) {
      return
    }

    setIsProcessing(true)
    try {
      const response = await window.electron.ipcRenderer.invoke(IPC_CHANNELS.RESTORE_DATABASE)

      if (isSuccessResponse(response)) {
        alert('تم استعادة النسخة الاحتياطية بنجاح. سيتم إعادة تشغيل التطبيق الآن.')
        // Reload the app
        window.location.reload()
      } else if (response.error?.code !== 'USER_CANCELLED') {
        alert(`فشل استعادة النسخة الاحتياطية: ${response.error?.message}`)
      }
    } catch {
      alert('حدث خطأ أثناء استعادة النسخة الاحتياطية')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Database className="w-6 h-6 text-blue-600" />
            إدارة النسخ الاحتياطية
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
            disabled={isProcessing}
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Auto Backup Section */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <Database className="w-5 h-5 text-blue-600" />
                  نسخ احتياطي سريع
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  حفظ نسخة احتياطية تلقائية داخل مجلد بيانات البرنامج. مناسبة للحفظ السريع اليومي.
                  البرنامج يحتفظ تلقائياً بآخر 10 نسخ فقط ويحذف القديمة.
                </p>
              </div>
            </div>
            <button
              onClick={handleAutoBackup}
              disabled={isProcessing}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Database className="w-5 h-5" />
              {isProcessing ? 'جاري الحفظ...' : 'حفظ نسخة احتياطية سريعة'}
            </button>
          </div>

          {/* Export Backup Section */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <Download className="w-5 h-5 text-green-600" />
                  استخراج نسخة احتياطية
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  استخراج نسخة احتياطية كاملة إلى موقع خارجي (سطح المكتب، فلاش ميموري، إلخ). يمكن
                  استخدام هذه النسخة لاستعادة البيانات حتى بعد حذف البرنامج بالكامل.
                </p>
              </div>
            </div>
            <button
              onClick={handleExportBackup}
              disabled={isProcessing}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-5 h-5" />
              {isProcessing ? 'جاري الاستخراج...' : 'استخراج نسخة احتياطية'}
            </button>
          </div>

          {/* Restore Backup Section */}
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <Upload className="w-5 h-5 text-orange-600" />
                  استعادة نسخة احتياطية
                </h3>
                <p className="text-sm text-gray-600 mb-2">
                  استعادة البيانات من نسخة احتياطية سابقة.
                </p>
                <p className="text-sm text-red-600 font-medium mb-4">
                  ⚠️ تحذير: سيتم استبدال جميع البيانات الحالية بالنسخة الاحتياطية المحددة.
                </p>
              </div>
            </div>
            <button
              onClick={handleRestoreBackup}
              disabled={isProcessing}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white font-medium py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload className="w-5 h-5" />
              {isProcessing ? 'جاري الاستعادة...' : 'استعادة نسخة احتياطية'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 bg-gray-50 rounded-b-lg">
          <p className="text-sm text-gray-600 text-center">
            يوصى باستخراج نسخة احتياطية خارجية بشكل دوري للحفاظ على بياناتك آمنة
          </p>
        </div>
      </div>
    </div>
  )
}
