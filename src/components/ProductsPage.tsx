import React, { useState } from 'react'
import { Plus } from 'lucide-react'
import { Product } from '../shared/types'
import { ProductInsertionForm } from './ProductInsertionForm'
import { ProductsList } from './ProductsList'

export const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([])
  const [showForm, setShowForm] = useState(false)

  const handleProductSubmit = (productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newProduct: Product = {
      ...productData,
      id: Date.now(), // Simple ID generation for demo
      createdAt: new Date(),
      updatedAt: new Date()
    }

    setProducts((prev) => [...prev, newProduct])
    setShowForm(false)
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">إدارة المنتجات</h1>

          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {showForm ? 'إلغاء' : 'إضافة منتج جديد'}
          </button>
        </div>

        {showForm ? (
          <ProductInsertionForm onSubmit={handleProductSubmit} />
        ) : (
          <ProductsList products={products} />
        )}
      </div>
    </div>
  )
}
