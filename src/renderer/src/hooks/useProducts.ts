import { useState, useCallback } from 'react'
import { Product } from '../../../shared/types'
import { handleIPCResponse } from '../../../shared/ipc'

/**
 * Custom hook for managing products state and operations
 */
export function useProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const loadProducts = useCallback(async (): Promise<void> => {
    setIsLoading(true)
    try {
      const response = await window.api.product.getAll()
      handleIPCResponse(response, {
        onSuccess: (fetchedProducts) => {
          setProducts(fetchedProducts as Product[])
        },
        onError: (code, message) => {
          console.error('Error loading products:', code, message)
        }
      })
    } catch (error) {
      console.error('Unexpected error loading products:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const updateProduct = useCallback(
    async (updatedProduct: Product): Promise<boolean> => {
      try {
        const response = await window.api.product.update(updatedProduct)

        let success = false
        handleIPCResponse(response, {
          onSuccess: () => {
            success = true
            loadProducts()
          },
          onError: (code, message) => {
            console.error('Error updating product:', code, message)
          }
        })
        return success
      } catch (error) {
        console.error('Unexpected error updating product:', error)
        return false
      }
    },
    [loadProducts]
  )

  const deleteProduct = useCallback(
    async (productId: number, productName: string): Promise<boolean> => {
      if (!confirm(`هل أنت متأكد من حذف "${productName}"؟`)) {
        return false
      }

      try {
        const response = await window.api.product.delete({ id: productId })

        return new Promise<boolean>((resolve) => {
          handleIPCResponse(response, {
            onSuccess: () => {
              loadProducts()
              resolve(true)
            },
            onError: (code, message) => {
              console.error('Error deleting product:', code, message)
              alert('فشل حذف المنتج')
              resolve(false)
            }
          })
        })
      } catch (error) {
        console.error('Unexpected error deleting product:', error)
        alert('فشل حذف المنتج')
        return false
      }
    },
    [loadProducts]
  )

  return {
    products,
    isLoading,
    loadProducts,
    updateProduct,
    deleteProduct
  }
}
