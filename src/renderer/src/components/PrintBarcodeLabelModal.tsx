import { useState } from 'react'
import { X, Printer } from 'lucide-react'
import { Product } from '../../../shared/types'

interface PrintBarcodeLabelModalProps {
  product: Product
  onClose: () => void
}

export const PrintBarcodeLabelModal: React.FC<PrintBarcodeLabelModalProps> = ({
  product,
  onClose
}) => {
  const [numberOfLabels, setNumberOfLabels] = useState<number>(1)

  const handlePrint = (): void => {
    // Create a new window for printing
    const printWindow = window.open('', '_blank', 'width=800,height=600')
    if (!printWindow) return

    const labelsHtml = Array.from({ length: numberOfLabels })
      .map(
        () => `
      <div class="label">
        <div class="product-name">${product.name}</div>
        <div class="barcode-container">
          <svg class="barcode"></svg>
          <div class="barcode-text">${product.barcode || 'لا يوجد باركود'}</div>
        </div>
        <div class="price">السعر: ${product.retailPrice || product.wholesalePrice || 0} جنيه</div>
      </div>
    `
      )
      .join('')

    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl">
        <head>
          <meta charset="UTF-8">
          <title>طباعة ملصقات - ${product.name}</title>
          <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            
            body {
              font-family: 'Arial', sans-serif;
              padding: 10mm;
              background: white;
            }
            
            .container {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 5mm;
              width: 100%;
            }
            
            .label {
              border: 1px solid #333;
              padding: 3mm;
              text-align: center;
              page-break-inside: avoid;
              background: white;
              width: 60mm;
              height: 40mm;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
            }
            
            .product-name {
              font-size: 10pt;
              font-weight: bold;
              margin-bottom: 2mm;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
            
            .barcode-container {
              flex: 1;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
            }
            
            .barcode {
              width: 100%;
              height: auto;
              max-height: 20mm;
            }
            
            .barcode-text {
              font-size: 8pt;
              margin-top: 1mm;
              font-family: monospace;
            }
            
            .price {
              font-size: 11pt;
              font-weight: bold;
              margin-top: 2mm;
            }
            
            @media print {
              body {
                padding: 0;
              }
              
              .container {
                gap: 3mm;
              }
              
              @page {
                margin: 10mm;
              }
            }
          </style>
        </head>
        <body>
          <div class="container">
            ${labelsHtml}
          </div>
          <script>
            window.onload = function() {
              const barcodes = document.querySelectorAll('.barcode');
              const barcodeValue = '${product.barcode || '0000000000'}';
              
              barcodes.forEach(barcode => {
                try {
                  JsBarcode(barcode, barcodeValue, {
                    format: 'CODE128',
                    width: 2,
                    height: 40,
                    displayValue: false,
                    margin: 0
                  });
                } catch (e) {
                  console.error('Error generating barcode:', e);
                }
              });
              
              // Auto print after a short delay to ensure barcodes are rendered
              setTimeout(() => {
                window.print();
              }, 500);
            };
          </script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <Printer className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">طباعة ملصق باركود</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="space-y-4">
            {/* Product Info */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">المنتج</p>
              <p className="font-semibold text-gray-900">{product.name}</p>
              <p className="text-sm text-gray-600 mt-2">الباركود</p>
              <p className="font-mono text-gray-900">{product.barcode || 'لا يوجد باركود'}</p>
            </div>

            {/* Number of Labels */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">عدد الملصقات</label>
              <input
                type="number"
                min="1"
                max="100"
                value={numberOfLabels}
                onChange={(e) => {
                  const value = parseInt(e.target.value) || 1
                  setNumberOfLabels(Math.max(1, Math.min(100, value)))
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                autoFocus
              />
              <p className="text-xs text-gray-500 mt-1">الحد الأقصى: 100 ملصق</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
          >
            إلغاء
          </button>
          <button
            onClick={handlePrint}
            disabled={!product.barcode}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            title={!product.barcode ? 'يجب إضافة باركود للمنتج أولاً' : ''}
          >
            <Printer className="w-4 h-4" />
            طباعة
          </button>
        </div>
      </div>
    </div>
  )
}
