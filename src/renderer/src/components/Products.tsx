import React, { useState } from 'react'
import { ArrowRight, Plus } from 'lucide-react'
import { Product } from '../../../shared/types'
import { ProductInsertionForm } from './ProductInsertionForm'
import { ProductsList } from './ProductsList'

interface ProductsProps {
  onBack: () => void
}

// Mock sample products
const sampleProducts: Product[] = [
  {
    id: 1,
    name: 'بسكويت أوريو',
    category: 'بسكويت ووافر',
    measurementType: 'unit',
    currentStock: 240, // 10 cartons × 24 pieces
    lowStockThreshold: 48, // 2 cartons × 24 pieces
    stockPackage: {
      label: 'كرتونة',
      packageSize: 24
    },
    retailPrice: 5.5,
    wholesalePrice: 4.8,
    isActive: true,
    barcode: '123456789012',
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01')
  },
  {
    id: 2,
    name: 'أرز بسمتي',
    category: 'أرز وحبوب',
    measurementType: 'weight',
    currentStock: 125, // 5 bags × 25 kg
    lowStockThreshold: 50, // 2 bags × 25 kg
    stockPackage: {
      label: 'شيكارة',
      packageSize: 25
    },
    retailPrice: 18.5,
    wholesalePrice: 16.8,
    isActive: true,
    barcode: '987654321098',
    createdAt: new Date('2025-01-02'),
    updatedAt: new Date('2025-01-02')
  },
  {
    id: 3,
    name: 'شاي ليبتون',
    category: 'مشروبات ساخنة',
    measurementType: 'unit',
    currentStock: 180, // 15 boxes × 12 pieces
    lowStockThreshold: 36, // 3 boxes × 12 pieces
    stockPackage: {
      label: 'علبة',
      packageSize: 12
    },
    retailPrice: 12.0,
    wholesalePrice: 10.5,
    isActive: true,
    createdAt: new Date('2025-01-03'),
    updatedAt: new Date('2025-01-03')
  },
  {
    id: 4,
    name: 'سكر أبيض',
    category: 'سكر ومحليات',
    measurementType: 'weight',
    currentStock: 40, // 8 bags × 5 kg (LOW STOCK)
    lowStockThreshold: 50, // 10 bags × 5 kg
    stockPackage: {
      label: 'كيس',
      packageSize: 5
    },
    retailPrice: 22.0,
    wholesalePrice: 20.0,
    isActive: true,
    barcode: '456789123456',
    createdAt: new Date('2025-01-04'),
    updatedAt: new Date('2025-01-04')
  },
  {
    id: 5,
    name: 'معكرونة بنا',
    category: 'معكرونة ومكرونة',
    measurementType: 'unit',
    currentStock: 0, // Out of stock
    lowStockThreshold: 24, // 2 cartons × 12 pieces
    stockPackage: {
      label: 'كرتونة',
      packageSize: 12
    },
    retailPrice: 8.5,
    wholesalePrice: 7.2,
    isActive: false, // Disabled due to no stock
    barcode: '789123456789',
    createdAt: new Date('2025-01-05'),
    updatedAt: new Date('2025-01-05')
  }
]

export default function Products({ onBack }: ProductsProps) {
  const [products, setProducts] = useState<Product[]>(sampleProducts)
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
            <h1 className="text-2xl font-bold text-gray-800">إدارة المنتجات</h1>
          </div>

          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Plus size={20} />
            {showForm ? 'إلغاء' : 'إضافة منتج جديد'}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {showForm ? (
          <ProductInsertionForm onSubmit={handleProductSubmit} />
        ) : (
          <ProductsList products={products} />
        )}
      </div>
    </div>
  )
}
