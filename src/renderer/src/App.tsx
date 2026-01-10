import { ShoppingCart, PackageSearch, History, Store, Download } from 'lucide-react'
import { useState } from 'react'
import Products from './components/Products'
import Invoice from './components/Invoice'
import InvoiceHistory from './components/InvoiceHistory'
import { IPC_CHANNELS, isSuccessResponse } from '../../shared/ipc'

type CurrentPage = 'home' | 'products' | 'invoices' | 'invoice-retail' | 'invoice-wholesale'

export default function App() {
  const [currentPage, setCurrentPage] = useState<CurrentPage>('home')
  const [isBackingUp, setIsBackingUp] = useState(false)

  const handleBackup = async () => {
    setIsBackingUp(true)
    try {
      const response = await window.electron.ipcRenderer.invoke(IPC_CHANNELS.BACKUP_DATABASE)
      
      if (isSuccessResponse(response)) {
        alert(`تم حفظ النسخة الاحتياطية بنجاح`)
      } else if (response.error?.code !== 'USER_CANCELLED') {
        alert(`فشل حفظ النسخة الاحتياطية: ${response.error?.message}`)
      }
    } catch (error) {
      alert('حدث خطأ أثناء حفظ النسخة الاحتياطية')
    } finally {
      setIsBackingUp(false)
    }
  }

  return (
    <div className="w-full h-full bg-gray-100 text-gray-800 select-none">
      {/* 🔹 Top Navigation Bar */}
      <nav className="w-full bg-white shadow-md border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        {/* Right side (since RTL) */}
        <div className="flex items-center gap-6 text-lg font-medium">
          <button
            className="hover:text-blue-600 flex items-center gap-2 transition-colors"
            onClick={() => setCurrentPage('products')}
          >
            <PackageSearch size={20} />
            المنتجات
          </button>
          <button
            className="hover:text-blue-600 flex items-center gap-2 transition-colors"
            onClick={() => setCurrentPage('invoices')}
          >
            <History size={20} />
            الفواتير السابقة
          </button>
          <button
            className="hover:text-green-600 flex items-center gap-2 transition-colors disabled:opacity-50"
            onClick={handleBackup}
            disabled={isBackingUp}
          >
            <Download size={20} />
            {isBackingUp ? 'جاري النسخ...' : 'نسخ احتياطي'}
          </button>
        </div>

        {/* Left side - Market name with icon */}
        <div
          className="flex items-center gap-2 text-xl font-bold cursor-pointer hover:text-blue-600 transition-colors"
          onClick={() => setCurrentPage('home')}
        >
          <Store size={24} className="text-blue-600" />
          أبو علي ماركت
        </div>
      </nav>

      {/* 🔹 Main content - Conditional rendering based on current page */}
      {currentPage === 'home' && (
        <div className="flex flex-col items-center justify-center h-[calc(100%-60px)] p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-10">
            {/* فاتورة جديدة قطاعي */}
            <button
              onClick={() => setCurrentPage('invoice-retail')}
              className="bg-green-600 hover:bg-green-700 text-white text-2xl font-semibold py-8 px-12 rounded-2xl shadow-lg flex items-center justify-center gap-4"
            >
              <ShoppingCart size={32} />
              فاتورة جديدة (قطاعي)
            </button>

            {/* فاتورة جديدة جملة */}
            <button
              onClick={() => setCurrentPage('invoice-wholesale')}
              className="bg-blue-600 hover:bg-blue-700 text-white text-2xl font-semibold py-8 px-12 rounded-2xl shadow-lg flex items-center justify-center gap-4"
            >
              <ShoppingCart size={32} />
              فاتورة جديدة (جملة)
            </button>
          </div>
        </div>
      )}

      {currentPage === 'products' && <Products onBack={() => setCurrentPage('home')} />}

      {currentPage === 'invoice-retail' && (
        <Invoice saleType="retail" onBack={() => setCurrentPage('home')} />
      )}

      {currentPage === 'invoice-wholesale' && (
        <Invoice saleType="wholesale" onBack={() => setCurrentPage('home')} />
      )}

      {currentPage === 'invoices' && <InvoiceHistory onBack={() => setCurrentPage('home')} />}
    </div>
  )
}
