import { IpcMainInvokeEvent } from 'electron'
import { IPCResponse, ERROR_CODES } from '../../../shared/ipc'
import { getDatabase } from '../../database/connection'

export interface Report {
  id: number
  reportType: string
  title: string
  startDate: string
  endDate: string
  invoiceCount: number
  totalAmount: number
  createdAt: string
}

/**
 * Get all reports
 */
export async function getReportsHandler(
  _event: IpcMainInvokeEvent
): Promise<IPCResponse<Report[]>> {
  const db = getDatabase()

  try {
    const reports = db
      .prepare(
        `SELECT * FROM reports 
         ORDER BY createdAt DESC`
      )
      .all() as Report[]

    return {
      success: true,
      data: reports,
      timestamp: Date.now()
    }
  } catch (error) {
    console.error('Error fetching reports:', error)
    return {
      success: false,
      error: {
        code: ERROR_CODES.DATABASE_ERROR,
        message: error instanceof Error ? error.message : 'حدث خطأ أثناء جلب التقارير',
        details: error
      },
      timestamp: Date.now()
    }
  }
}
