import { IPCResponse, ERROR_CODES } from '../../../shared/ipc'
import { getDatabase } from '../../database/connection'

/**
 * Cleanup invoices older than 1 week and create summary reports
 */
export async function cleanupOldInvoicesHandler(): Promise<
  IPCResponse<{ deletedCount: number; reportId: number | null }>
> {
  const db = getDatabase()

  try {
    // Calculate date 1 week ago
    const oneWeekAgo = new Date()
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
    const oneWeekAgoStr = oneWeekAgo.toISOString()

    // Get old invoices (older than 1 week)
    const oldInvoices = db
      .prepare(
        `SELECT * FROM invoices 
         WHERE datetime(createdAt) < datetime(?)
         ORDER BY createdAt ASC`
      )
      .all(oneWeekAgoStr) as Array<{
      id: number
      invoiceNumber: string
      totalAmount: number
      createdAt: string
    }>

    if (oldInvoices.length === 0) {
      return {
        success: true,
        data: { deletedCount: 0, reportId: null },
        message: 'لا توجد فواتير قديمة للحذف',
        timestamp: Date.now()
      }
    }

    // Calculate summary
    const totalAmount = oldInvoices.reduce((sum, invoice) => sum + invoice.totalAmount, 0)
    const startDate = oldInvoices[0].createdAt
    const endDate = oldInvoices[oldInvoices.length - 1].createdAt

    // Create report
    const reportTitle = `تقرير أسبوعي - ${new Date(startDate).toLocaleDateString('ar-EG')} إلى ${new Date(endDate).toLocaleDateString('ar-EG')}`

    const insertReport = db.prepare(`
      INSERT INTO reports (reportType, title, startDate, endDate, invoiceCount, totalAmount)
      VALUES (?, ?, ?, ?, ?, ?)
    `)

    const reportResult = insertReport.run(
      'weekly_cleanup',
      reportTitle,
      startDate,
      endDate,
      oldInvoices.length,
      totalAmount
    )

    // Delete old invoices (invoice_items will be cascade deleted)
    const deleteInvoices = db.prepare(`
      DELETE FROM invoices 
      WHERE datetime(createdAt) < datetime(?)
    `)

    const deleteResult = deleteInvoices.run(oneWeekAgoStr)

    console.log(
      `[Cleanup] Deleted ${deleteResult.changes} old invoices, created report #${reportResult.lastInsertRowid}`
    )

    return {
      success: true,
      data: {
        deletedCount: deleteResult.changes,
        reportId: reportResult.lastInsertRowid as number
      },
      message: `تم حذف ${deleteResult.changes} فاتورة قديمة وإنشاء تقرير ملخص`,
      timestamp: Date.now()
    }
  } catch (error) {
    console.error('Error cleaning up old invoices:', error)
    return {
      success: false,
      error: {
        code: ERROR_CODES.DATABASE_ERROR,
        message: error instanceof Error ? error.message : 'حدث خطأ أثناء تنظيف الفواتير القديمة',
        details: error
      },
      timestamp: Date.now()
    }
  }
}
