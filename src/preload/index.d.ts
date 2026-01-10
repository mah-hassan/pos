import { ElectronAPI } from '@electron-toolkit/preload'
import type {
  ProductGetAllResponse,
  ProductGetResponse,
  ProductCreateRequest,
  ProductCreateResponse,
  ProductUpdateRequest,
  ProductUpdateResponse,
  ProductDeleteRequest,
  ProductDeleteResponse,
  ProductSearchRequest,
  ProductSearchResponse,
  StockUpdateRequest,
  StockUpdateResponse,
  StockAdjustRequest,
  StockAdjustResponse,
  StockGetLowResponse,
  SaleCreateRequest,
  SaleCreateResponse,
  SaleGetRequest,
  SaleGetResponse,
  SaleGetAllResponse,
  SaleGetByDateRequest,
  SaleGetByDateResponse,
  PingResponse,
  AppInfoResponse
} from '../shared/ipc'

/**
 * Type-safe API exposed to renderer process
 */
export interface API {
  product: {
    getAll: () => Promise<ProductGetAllResponse>
    get: (id: number) => Promise<ProductGetResponse>
    create: (request: ProductCreateRequest) => Promise<ProductCreateResponse>
    update: (request: ProductUpdateRequest) => Promise<ProductUpdateResponse>
    delete: (request: ProductDeleteRequest) => Promise<ProductDeleteResponse>
    search: (request: ProductSearchRequest) => Promise<ProductSearchResponse>
  }
  stock: {
    update: (request: StockUpdateRequest) => Promise<StockUpdateResponse>
    adjust: (request: StockAdjustRequest) => Promise<StockAdjustResponse>
    getLowStock: () => Promise<StockGetLowResponse>
  }
  sale: {
    create: (request: SaleCreateRequest) => Promise<SaleCreateResponse>
    get: (request: SaleGetRequest) => Promise<SaleGetResponse>
    getAll: () => Promise<SaleGetAllResponse>
    getByDate: (request: SaleGetByDateRequest) => Promise<SaleGetByDateResponse>
  }
  system: {
    ping: () => Promise<PingResponse>
    getAppInfo: () => Promise<AppInfoResponse>
  }
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: API
  }
}
