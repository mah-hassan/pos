import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import {
  IPC_CHANNELS,
  createSuccessResponse,
  createErrorResponse,
  ERROR_CODES,
  PingResponse
} from '../shared/ipc'
import { registerProductHandlers } from './handlers/productHandlers'
import { registerInvoiceHandlers } from './handlers/invoiceHandlers'
import { backupDatabaseHandler } from './handlers/system/backup-database.handler'
import { autoBackupHandler } from './handlers/system/auto-backup.handler'
import { restoreDatabaseHandler } from './handlers/system/restore-database.handler'
import { cleanupOldInvoicesHandler } from './handlers/system/cleanup-old-invoices.handler'
import { getReportsHandler } from './handlers/system/get-reports.handler'
import { closeDatabase, getDatabase } from './database/connection'

// Log application paths on startup
console.log('=== Application Paths ===')
console.log('App Path:', app.getAppPath())
console.log('User Data Path:', app.getPath('userData'))
console.log('Temp Path:', app.getPath('temp'))
console.log('========================')

// Add error handling
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error)
  dialog.showErrorBox('Application Error', `An error occurred: ${error.message}`)
})

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason)
})

function createWindow(): BrowserWindow | undefined {
  try {
    // Create the browser window.
    const mainWindow = new BrowserWindow({
      width: 1200,
      height: 800,
      minWidth: 800,
      minHeight: 600,
      show: false,
      autoHideMenuBar: true,
      title: 'أبو علي ماركت',
      ...(process.platform === 'linux' ? { icon } : {}),
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        sandbox: false,
        nodeIntegration: false,
        contextIsolation: true
      }
    })

    mainWindow.on('ready-to-show', () => {
      console.log('Window ready to show')
      mainWindow.show()

      // Focus the window to ensure it appears on top
      mainWindow.focus()
    })

    mainWindow.webContents.setWindowOpenHandler((details) => {
      shell.openExternal(details.url)
      return { action: 'deny' }
    })

    // Add error handling for the renderer process
    mainWindow.webContents.on('render-process-gone', (_, details) => {
      console.error('Renderer process gone:', details)
      dialog.showErrorBox('Application Crashed', 'The application has crashed unexpectedly.')
    })

    mainWindow.webContents.on('unresponsive', () => {
      console.error('Renderer process became unresponsive')
    })

    // HMR for renderer base on electron-vite cli.
    // Load the remote URL for development or the local html file for production.
    if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
      mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
    } else {
      mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
    }

    return mainWindow
  } catch (error) {
    console.error('Error creating window:', error)
    dialog.showErrorBox('Window Creation Error', `Failed to create window: ${error}`)
    return undefined
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // ============================================
  // IPC Handlers - Unified Response System
  // ============================================

  // Initialize database on startup
  try {
    console.log('Initializing database...')
    getDatabase()
    console.log('Database initialized successfully')
  } catch (error) {
    console.error('Failed to initialize database on startup:', error)
  }

  // Register all product handlers
  registerProductHandlers()

  // Register all invoice handlers
  registerInvoiceHandlers()

  // System backup handlers
  ipcMain.handle(IPC_CHANNELS.BACKUP_DATABASE, backupDatabaseHandler)
  ipcMain.handle(IPC_CHANNELS.AUTO_BACKUP, autoBackupHandler)
  ipcMain.handle(IPC_CHANNELS.RESTORE_DATABASE, restoreDatabaseHandler)
  ipcMain.handle(IPC_CHANNELS.CLEANUP_OLD_INVOICES, cleanupOldInvoicesHandler)
  ipcMain.handle(IPC_CHANNELS.GET_REPORTS, getReportsHandler)

  // Run automatic cleanup on app startup (in background)
  cleanupOldInvoicesHandler()
    .then((cleanupResult) => {
      if (cleanupResult.success && cleanupResult.data.deletedCount > 0) {
        console.log(`[Startup] Cleaned up ${cleanupResult.data.deletedCount} old invoices`)
      }
    })
    .catch((error) => {
      console.error('[Startup] Failed to cleanup old invoices:', error)
    })

  // System ping - health check
  ipcMain.handle(IPC_CHANNELS.PING, async (): Promise<PingResponse> => {
    try {
      return createSuccessResponse({ message: 'pong' }, 'System is responding')
    } catch (error) {
      return createErrorResponse(ERROR_CODES.UNKNOWN_ERROR, 'Failed to ping', error)
    }
  })

  // Legacy ping handler (keeping for backwards compatibility)
  ipcMain.on('ping', () => {})

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.

// Close database on app quit
app.on('quit', () => {
  closeDatabase()
})
