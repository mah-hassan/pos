import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import {
  IPC_CHANNELS,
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

// Custom APIs for renderer
const api = {
  // ============================================
  // Product Operations
  // ============================================
  product: {
    getAll: (): Promise<ProductGetAllResponse> => ipcRenderer.invoke(IPC_CHANNELS.PRODUCT_GET_ALL),

    get: (id: number): Promise<ProductGetResponse> =>
      ipcRenderer.invoke(IPC_CHANNELS.PRODUCT_GET, { id }),

    create: (request: ProductCreateRequest): Promise<ProductCreateResponse> =>
      ipcRenderer.invoke(IPC_CHANNELS.PRODUCT_CREATE, request),

    update: (request: ProductUpdateRequest): Promise<ProductUpdateResponse> =>
      ipcRenderer.invoke(IPC_CHANNELS.PRODUCT_UPDATE, request),

    delete: (request: ProductDeleteRequest): Promise<ProductDeleteResponse> =>
      ipcRenderer.invoke(IPC_CHANNELS.PRODUCT_DELETE, request),

    search: (request: ProductSearchRequest): Promise<ProductSearchResponse> =>
      ipcRenderer.invoke(IPC_CHANNELS.PRODUCT_SEARCH, request)
  },

  // ============================================
  // Stock Operations
  // ============================================
  stock: {
    update: (request: StockUpdateRequest): Promise<StockUpdateResponse> =>
      ipcRenderer.invoke(IPC_CHANNELS.STOCK_UPDATE, request),

    adjust: (request: StockAdjustRequest): Promise<StockAdjustResponse> =>
      ipcRenderer.invoke(IPC_CHANNELS.STOCK_ADJUST, request),

    getLowStock: (): Promise<StockGetLowResponse> => ipcRenderer.invoke(IPC_CHANNELS.STOCK_GET_LOW)
  },

  // ============================================
  // Sale Operations
  // ============================================
  sale: {
    create: (request: SaleCreateRequest): Promise<SaleCreateResponse> =>
      ipcRenderer.invoke(IPC_CHANNELS.SALE_CREATE, request),

    get: (request: SaleGetRequest): Promise<SaleGetResponse> =>
      ipcRenderer.invoke(IPC_CHANNELS.SALE_GET, request),

    getAll: (): Promise<SaleGetAllResponse> => ipcRenderer.invoke(IPC_CHANNELS.SALE_GET_ALL),

    getByDate: (request: SaleGetByDateRequest): Promise<SaleGetByDateResponse> =>
      ipcRenderer.invoke(IPC_CHANNELS.SALE_GET_BY_DATE, request)
  },

  // ============================================
  // System Operations
  // ============================================
  system: {
    ping: (): Promise<PingResponse> => ipcRenderer.invoke(IPC_CHANNELS.PING),

    getAppInfo: (): Promise<AppInfoResponse> => ipcRenderer.invoke(IPC_CHANNELS.GET_APP_INFO)
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
