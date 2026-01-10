# IPC System Documentation

## Overview

This application uses a unified IPC (Inter-Process Communication) system for communication between the Electron main process and renderer process. The system provides type-safe, predictable request/response patterns with built-in error handling.

## Key Features

✅ **Type-safe** - Full TypeScript support with proper type inference  
✅ **Unified Response Format** - Consistent success/error responses  
✅ **Error Codes** - Predefined error codes for easy error handling  
✅ **User-Friendly** - Helper functions for common operations  
✅ **Extensible** - Easy to add new channels and operations

## Architecture

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│                 │         │                  │         │                 │
│  Renderer       │ ◄─────► │  Preload (API)   │ ◄─────► │  Main Process   │
│  (React UI)     │         │  (contextBridge) │         │  (IPC Handlers) │
│                 │         │                  │         │                 │
└─────────────────┘         └──────────────────┘         └─────────────────┘
```

## Response Format

### Success Response

```typescript
{
  success: true,
  data: T,              // Your actual data
  message?: string,     // Optional success message
  timestamp: number     // Response timestamp
}
```

### Error Response

```typescript
{
  success: false,
  error: {
    code: string,       // Error code (e.g., "PRODUCT_NOT_FOUND")
    message: string,    // Human-readable error message
    details?: unknown   // Optional error details
  },
  timestamp: number
}
```

## Usage Examples

### 1. Fetching All Products

```typescript
// In a React component
const loadProducts = async () => {
  const response = await window.api.product.getAll()

  if (response.success) {
    setProducts(response.data)
    console.log('Loaded products:', response.data)
  } else {
    console.error('Error:', response.error.message)
    alert(`خطأ: ${response.error.message}`)
  }
}
```

### 2. Creating a Product

```typescript
const createProduct = async (productData) => {
  const response = await window.api.product.create({
    product: productData
  })

  await handleIPCResponse(
    response,
    (product) => {
      console.log('Product created:', product)
      // Refresh product list
      loadProducts()
    },
    (error) => {
      const message = getErrorMessage(error)
      alert(message)
    }
  )
}
```

### 3. Updating Stock

```typescript
const updateStock = async (productId: number, newQuantity: number) => {
  const response = await window.api.stock.update({
    productId,
    stockType: 'sale',
    quantity: newQuantity,
    reason: 'Manual adjustment'
  })

  if (response.success) {
    console.log('Stock updated successfully')
  } else {
    alert(`فشل تحديث المخزون: ${response.error.message}`)
  }
}
```

### 4. Searching Products

```typescript
const searchProducts = async (query: string) => {
  const response = await window.api.product.search({
    query,
    lowStockOnly: false
  })

  if (response.success) {
    setSearchResults(response.data)
  }
}
```

## Helper Functions

### handleIPCResponse

Simplifies response handling with callbacks:

```typescript
await handleIPCResponse(
  response,
  (data) => {
    // Success handler
  },
  (error) => {
    // Error handler
  }
)
```

### unwrapIPCResponse

Extracts data or throws error:

```typescript
try {
  const products = unwrapIPCResponse(await window.api.product.getAll())
  setProducts(products)
} catch (error) {
  console.error(error)
}
```

### getErrorMessage

Converts error codes to user-friendly Arabic messages:

```typescript
const message = getErrorMessage(error)
// Returns: "المنتج غير موجود" for PRODUCT_NOT_FOUND
```

## Available API Methods

### Product Operations

- `window.api.product.getAll()` - Get all products
- `window.api.product.get(id)` - Get single product
- `window.api.product.create(request)` - Create new product
- `window.api.product.update(request)` - Update product
- `window.api.product.delete(request)` - Delete product
- `window.api.product.search(request)` - Search products

### Stock Operations

- `window.api.stock.update(request)` - Update stock to absolute value
- `window.api.stock.adjust(request)` - Adjust stock by amount (+/-)
- `window.api.stock.getLowStock()` - Get products with low stock

### Sale Operations

- `window.api.sale.create(request)` - Create new sale
- `window.api.sale.get(request)` - Get single sale
- `window.api.sale.getAll()` - Get all sales
- `window.api.sale.getByDate(request)` - Get sales by date range

### System Operations

- `window.api.system.ping()` - Health check
- `window.api.system.getAppInfo()` - Get app version info

## Error Codes

| Code                       | Arabic Message              | Description                    |
| -------------------------- | --------------------------- | ------------------------------ |
| `UNKNOWN_ERROR`            | حدث خطأ غير متوقع           | Unknown error occurred         |
| `INVALID_REQUEST`          | طلب غير صحيح                | Invalid request data           |
| `NOT_FOUND`                | العنصر غير موجود            | Item not found                 |
| `PRODUCT_NOT_FOUND`        | المنتج غير موجود            | Product not found              |
| `PRODUCT_ALREADY_EXISTS`   | المنتج موجود بالفعل         | Product already exists         |
| `PRODUCT_VALIDATION_ERROR` | بيانات المنتج غير صحيحة     | Product data validation failed |
| `INSUFFICIENT_STOCK`       | المخزون غير كافٍ            | Not enough stock               |
| `STOCK_UPDATE_FAILED`      | فشل تحديث المخزون           | Stock update failed            |
| `SALE_CREATION_FAILED`     | فشل إنشاء عملية البيع       | Sale creation failed           |
| `SALE_NOT_FOUND`           | عملية البيع غير موجودة      | Sale not found                 |
| `DB_ERROR`                 | خطأ في قاعدة البيانات       | Database error                 |
| `DB_CONNECTION_ERROR`      | فشل الاتصال بقاعدة البيانات | DB connection failed           |

## Adding New Operations

1. **Add channel name** in `src/shared/ipc.ts`:

```typescript
export const IPC_CHANNELS = {
  // ... existing channels
  MY_NEW_OPERATION: 'my:new-operation'
}
```

2. **Define request/response types**:

```typescript
export interface MyNewRequest {
  param1: string
  param2: number
}

export type MyNewResponse = IPCResponse<{ result: string }>
```

3. **Add handler in main process** (`src/main/index.ts`):

```typescript
ipcMain.handle(IPC_CHANNELS.MY_NEW_OPERATION, async (_, request: MyNewRequest) => {
  try {
    // Your logic here
    const result = { result: 'success' }
    return createSuccessResponse(result)
  } catch (error) {
    return createErrorResponse(ERROR_CODES.UNKNOWN_ERROR, 'Operation failed', error)
  }
})
```

4. **Expose in preload** (`src/preload/index.ts`):

```typescript
const api = {
  myCategory: {
    newOperation: (request: MyNewRequest): Promise<MyNewResponse> =>
      ipcRenderer.invoke(IPC_CHANNELS.MY_NEW_OPERATION, request)
  }
}
```

5. **Update type definitions** (`src/preload/index.d.ts`):

```typescript
export interface API {
  myCategory: {
    newOperation: (request: MyNewRequest) => Promise<MyNewResponse>
  }
}
```

6. **Use in renderer**:

```typescript
const result = await window.api.myCategory.newOperation({ param1: 'test', param2: 123 })
```

## Best Practices

1. ✅ Always handle both success and error cases
2. ✅ Use helper functions (`handleIPCResponse`, `unwrapIPCResponse`)
3. ✅ Show user-friendly error messages with `getErrorMessage()`
4. ✅ Log errors for debugging: `console.error(response.error)`
5. ✅ Provide meaningful error codes and messages
6. ✅ Use TypeScript types for compile-time safety
7. ✅ Keep IPC handlers focused and single-purpose
8. ✅ Add loading states in UI during async operations

## ProductStockDisplay Interface

The new `ProductStockDisplay` interface provides user-friendly product data:

```typescript
interface ProductStockDisplay {
  id: number
  name: string
  barcode?: string
  description?: string
  measurementType: 'unit' | 'weight'
  saleType: 'retail' | 'wholesale' | 'both'

  // Separate stock displays for sale and inventory
  saleStock?: {
    quantity: number // In user-friendly units (packages/pieces/kg)
    threshold: number
    unit: string // e.g., "كرتونة", "قطعة", "كيلو"
    isLowStock: boolean
    alertEnabled: boolean
  }

  inventoryStock?: {
    quantity: number
    threshold: number
    unit: string
    isLowStock: boolean
    alertEnabled: boolean
  }

  retailPrice?: number
  wholesalePrice?: number

  packageInfo?: {
    label: string // e.g., "كرتونة"
    size: number // Items per package
  }
}
```

### Benefits

- ✅ Separate sale and inventory stock display
- ✅ Automatic unit conversion (packages ↔ base units)
- ✅ Built-in low stock detection
- ✅ Alert status included
- ✅ User-friendly unit labels in Arabic
- ✅ Optional fields for different product types
