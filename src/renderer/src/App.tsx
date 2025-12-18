import { ShoppingCart, PackageSearch, History, Store } from 'lucide-react'
import { useState } from 'react'
import Products from './components/Products'

type CurrentPage = 'home' | 'products' | 'invoices'

export default function App() {
  const [currentPage, setCurrentPage] = useState<CurrentPage>('home')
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
            <button className="bg-green-600 hover:bg-green-700 text-white text-2xl font-semibold py-8 px-12 rounded-2xl shadow-lg flex items-center justify-center gap-4">
              <ShoppingCart size={32} />
              فاتورة جديدة (قطاعي)
            </button>

            {/* فاتورة جديدة جملة */}
            <button className="bg-blue-600 hover:bg-blue-700 text-white text-2xl font-semibold py-8 px-12 rounded-2xl shadow-lg flex items-center justify-center gap-4">
              <ShoppingCart size={32} />
              فاتورة جديدة (جملة)
            </button>
          </div>
        </div>
      )}

      {currentPage === 'products' && <Products onBack={() => setCurrentPage('home')} />}

      {currentPage === 'invoices' && (
        <div className="flex items-center justify-center h-[calc(100%-60px)] p-8">
          <div className="text-center">
            <History size={64} className="mx-auto text-gray-400 mb-4" />
            <h2 className="text-2xl font-bold text-gray-600 mb-2">الفواتير السابقة</h2>
            <p className="text-gray-500">هذه الصفحة قيد التطوير...</p>
            <button
              className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
              onClick={() => setCurrentPage('home')}
            >
              العودة للرئيسية
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
