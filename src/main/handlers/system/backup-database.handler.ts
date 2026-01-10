import { IpcMainInvokeEvent, dialog } from 'electron'
import { IPCResponse, ERROR_CODES } from '../../../shared/ipc'
import { getDatabasePath } from '../../database/connection'
import fs from 'fs'
import path from 'path'

/**
 * Backup database to user-selected location
 */
export async function backupDatabaseHandler(
  _event: IpcMainInvokeEvent
): Promise<IPCResponse<{ path: string }>> {
  try {
    const dbPath = getDatabasePath()

    // Show save dialog
    const result = await dialog.showSaveDialog({
      title: 'حفظ نسخة احتياطية',
      defaultPath: path.join(
        require('os').homedir(),
        'Desktop',
        `pos-backup-${new Date().toISOString().split('T')[0]}.db`
      ),
      filters: [
        { name: 'Database Files', extensions: ['db'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    })

    if (result.canceled || !result.filePath) {
      return {
        success: false,
        error: {
          code: 'USER_CANCELLED',
          message: 'تم إلغاء العملية'
        },
        timestamp: Date.now()
      }
    }

    // Copy database file to selected location
    fs.copyFileSync(dbPath, result.filePath)

    return {
      success: true,
      data: { path: result.filePath },
      message: 'تم حفظ النسخة الاحتياطية بنجاح',
      timestamp: Date.now()
    }
  } catch (error) {
    return {
      success: false,
      error: {
        code: ERROR_CODES.UNKNOWN_ERROR,
        message: error instanceof Error ? error.message : 'حدث خطأ أثناء حفظ النسخة الاحتياطية',
        details: error
      },
      timestamp: Date.now()
    }
  }
}
