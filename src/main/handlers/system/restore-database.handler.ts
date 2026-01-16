import { dialog } from 'electron'
import { IPCResponse, ERROR_CODES } from '../../../shared/ipc'
import { getDatabasePath, closeDatabase } from '../../database/connection'
import fs from 'fs'
import os from 'os'

/**
 * Restore database from user-selected backup file
 */
export async function restoreDatabaseHandler(): Promise<IPCResponse<{ path: string }>> {
  try {
    // Show open dialog
    const result = await dialog.showOpenDialog({
      title: 'استعادة نسخة احتياطية',
      defaultPath: os.homedir(),
      filters: [
        { name: 'Database Files', extensions: ['db'] },
        { name: 'All Files', extensions: ['*'] }
      ],
      properties: ['openFile']
    })

    if (result.canceled || !result.filePaths.length) {
      return {
        success: false,
        error: {
          code: 'USER_CANCELLED',
          message: 'تم إلغاء العملية'
        },
        timestamp: Date.now()
      }
    }

    const backupPath = result.filePaths[0]
    const dbPath = getDatabasePath()

    // Verify the backup file is a valid SQLite database
    if (!fs.existsSync(backupPath)) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.DATABASE_ERROR,
          message: 'الملف المحدد غير موجود'
        },
        timestamp: Date.now()
      }
    }

    // Close current database connection
    closeDatabase()

    // Create backup of current database before replacing
    const currentBackupPath = `${dbPath}.before-restore-${Date.now()}.backup`
    if (fs.existsSync(dbPath)) {
      fs.copyFileSync(dbPath, currentBackupPath)
    }

    // Copy backup file to database location
    fs.copyFileSync(backupPath, dbPath)

    return {
      success: true,
      data: { path: backupPath },
      message: 'تم استعادة النسخة الاحتياطية بنجاح. سيتم إعادة تشغيل التطبيق.',
      timestamp: Date.now()
    }
  } catch (error) {
    return {
      success: false,
      error: {
        code: ERROR_CODES.DATABASE_ERROR,
        message: error instanceof Error ? error.message : 'حدث خطأ أثناء استعادة النسخة الاحتياطية',
        details: error
      },
      timestamp: Date.now()
    }
  }
}
