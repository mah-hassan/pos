import { app } from 'electron'
import { IPCResponse, ERROR_CODES } from '../../../shared/ipc'
import { getDatabasePath } from '../../database/connection'
import fs from 'fs'
import path from 'path'

/**
 * Create automatic backup in app's backup folder
 */
export async function autoBackupHandler(): Promise<IPCResponse<{ path: string }>> {
  try {
    const dbPath = getDatabasePath()
    const userDataPath = app.getPath('userData')
    const backupDir = path.join(userDataPath, 'backups')

    // Ensure backup directory exists
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true })
    }

    // Create backup file with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const backupFileName = `auto-backup-${timestamp}.db`
    const backupPath = path.join(backupDir, backupFileName)

    // Copy database file to backup location
    fs.copyFileSync(dbPath, backupPath)

    // Clean up old backups (keep last 10)
    const backupFiles = fs
      .readdirSync(backupDir)
      .filter((file) => file.startsWith('auto-backup-') && file.endsWith('.db'))
      .map((file) => ({
        name: file,
        path: path.join(backupDir, file),
        time: fs.statSync(path.join(backupDir, file)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time)

    // Delete old backups
    if (backupFiles.length > 10) {
      backupFiles.slice(10).forEach((file) => {
        try {
          fs.unlinkSync(file.path)
        } catch (error) {
          console.error('Failed to delete old backup:', file.name, error)
        }
      })
    }

    return {
      success: true,
      data: { path: backupPath },
      message: 'تم إنشاء نسخة احتياطية تلقائية بنجاح',
      timestamp: Date.now()
    }
  } catch (error) {
    return {
      success: false,
      error: {
        code: ERROR_CODES.DATABASE_ERROR,
        message: error instanceof Error ? error.message : 'حدث خطأ أثناء إنشاء النسخة الاحتياطية',
        details: error
      },
      timestamp: Date.now()
    }
  }
}
