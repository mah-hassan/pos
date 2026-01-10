import { useState } from 'react'
import { Product } from '../../../shared/types'
import { packagesToBaseUnits } from '../../../utils/stockConversions'
import {
  calculateStockTransfer,
  validateStockTransfer,
  getInventoryStockValue,
  formatInventoryDisplay
} from '../utils/stockOperations'
import { ModalWrapper, FormInput, Button, InfoCard, ErrorMessage } from './common'

interface FillStockModalProps {
  product: Product
  onClose: () => void
  onSuccess: () => void
}

export default function FillStockModal({ product, onClose, onSuccess }: FillStockModalProps) {
  const [quantity, setQuantity] = useState<string>('0')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const pkg = product.packageDefinition
  const inventoryStockValue = getInventoryStockValue(product)
  const { value: displayValue, unit: displayUnit } = formatInventoryDisplay(product)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const quantityValue = parseInt(quantity) || 0

    // Calculate transfer amount in base units
    const transferAmount = pkg ? packagesToBaseUnits(quantityValue, pkg.packageSize) : quantityValue

    // Validation
    const validationError = validateStockTransfer(transferAmount, inventoryStockValue)
    if (validationError) {
      setError(validationError)
      return
    }

    setIsSubmitting(true)

    try {
      // Calculate new stock values
      const { newSaleStock, newInventoryStock } = calculateStockTransfer(product, transferAmount)

      // Update product
      await window.api.product.update({
        id: product.id,
        saleStock: newSaleStock,
        inventoryStock: newInventoryStock
      })

      onSuccess()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تحديث المخزون')
      setIsSubmitting(false)
    }
  }

  return (
    <ModalWrapper isOpen={true} title={`ملئ المعروض - ${product.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-4">
        <InfoCard label="المخزون المتاح:" value={`${displayValue} ${displayUnit}`} variant="blue" />

        <div className="mt-4">
          <FormInput
            label={`الكمية (${pkg ? pkg.label : 'قطعة'})`}
            type="text"
            value={quantity}
            onChange={setQuantity}
            disabled={isSubmitting}
          />
        </div>

        {error && (
          <div className="mt-3">
            <ErrorMessage message={error} />
          </div>
        )}

        <div className="flex gap-2 mt-6">
          <Button type="button" onClick={onClose} disabled={isSubmitting} variant="secondary">
            إلغاء
          </Button>
          <Button type="submit" disabled={isSubmitting} variant="primary" className="flex-1">
            {isSubmitting ? 'جاري النقل...' : 'نقل إلى المعروض'}
          </Button>
        </div>
      </form>
    </ModalWrapper>
  )
}
