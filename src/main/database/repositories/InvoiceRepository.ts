import Database from 'better-sqlite3'
import { getDatabase } from '../connection'
import { Invoice, SaleItem } from '../../../shared/types'
import { ProductRepository } from './ProductRepository'

export class InvoiceRepository {
  private static instance: InvoiceRepository | null = null
  private db: Database.Database

  private constructor() {
    this.db = getDatabase()
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): InvoiceRepository {
    if (!InvoiceRepository.instance) {
      InvoiceRepository.instance = new InvoiceRepository()
    }
    return InvoiceRepository.instance
  }

  /**
   * Reset singleton (for testing)
   */
  public static resetInstance(): void {
    InvoiceRepository.instance = null
  }

  /**
   * Generate unique invoice number
   * Format: INV-YYYYMMDD-HHMMSS-NNN (e.g., INV-20260109-143025-001)
   * Includes timestamp to ensure uniqueness even with concurrent requests
   */
  private generateInvoiceNumber(): string {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const hour = String(now.getHours()).padStart(2, '0')
    const minute = String(now.getMinutes()).padStart(2, '0')
    const second = String(now.getSeconds()).padStart(2, '0')

    const dateTimeStr = `${year}${month}${day}-${hour}${minute}${second}`

    // Get count of invoices with same datetime prefix to handle rapid requests
    const stmt = this.db.prepare(`
      SELECT COUNT(*) as count
      FROM invoices
      WHERE invoiceNumber LIKE ?
    `)
    const result = stmt.get(`INV-${dateTimeStr}-%`) as { count: number }
    const count = result.count + 1

    return `INV-${dateTimeStr}-${String(count).padStart(3, '0')}`
  }

  /**
   * Create a new invoice
   */
  create(invoice: Omit<Invoice, 'id' | 'invoiceNumber' | 'createdAt' | 'updatedAt'>): Invoice {
    const invoiceNumber = this.generateInvoiceNumber()

    // Start transaction
    const insertInvoice = this.db.prepare(`
      INSERT INTO invoices (
        invoiceNumber, totalAmount
      ) VALUES (
        @invoiceNumber, @totalAmount
      )
    `)

    const insertItem = this.db.prepare(`
      INSERT INTO invoice_items (
        invoiceId, productId, productName, measurementType,
        quantity, saleType, unitPrice, totalPrice
      ) VALUES (
        @invoiceId, @productId, @productName, @measurementType,
        @quantity, @saleType, @unitPrice, @totalPrice
      )
    `)

    const transaction = this.db.transaction((inv: typeof invoice, invNumber: string) => {
      // Insert invoice
      const result = insertInvoice.run({
        invoiceNumber: invNumber,
        totalAmount: inv.totalAmount
      })

      const invoiceId = result.lastInsertRowid as number

      // Use ProductRepository to update stock
      const productRepo = ProductRepository.getInstance()

      // Insert items and update stock
      for (const item of inv.items) {
        insertItem.run({
          invoiceId,
          productId: item.productId,
          productName: item.productName,
          measurementType: item.measurementType,
          quantity: item.quantity,
          saleType: item.saleType,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice
        })

        // Deduct from sale stock (only for unit-based products)
        // For retail: deduct quantity as-is
        // For wholesale: deduct quantity * packageSize (convert packages to units)
        if (item.measurementType === 'unit') {
          // Get product to check package size for wholesale
          const product = productRepo.findById(item.productId)
          let quantityToDeduct = item.quantity

          if (item.saleType === 'wholesale' && product?.packageDefinition?.packageSize) {
            // Wholesale: multiply by package size
            quantityToDeduct = item.quantity * product.packageDefinition.packageSize
          }

          const updated = productRepo.updateSaleStock(item.productId, quantityToDeduct)
          if (!updated) {
            throw new Error(
              `رصيد البيع غير كافي للمنتج: ${item.productName}\nيرجى إعادة تعبئة المخزون والمحاولة لاحقاً`
            )
          }
        }
      }

      return invoiceId
    })

    const invoiceId = transaction(invoice, invoiceNumber)

    // Fetch and return the created invoice
    return this.findById(invoiceId)!
  }

  /**
   * Update an existing invoice
   * Handles stock adjustments based on changes
   */
  update(invoiceId: string, newItems: SaleItem[], newTotalAmount: number): Invoice | null {
    // Get current invoice
    const currentInvoice = this.findById(parseInt(invoiceId))
    if (!currentInvoice) return null

    const updateInvoice = this.db.prepare(`
      UPDATE invoices 
      SET totalAmount = ?, updatedAt = datetime('now', 'localtime')
      WHERE id = ?
    `)

    const deleteItems = this.db.prepare(`
      DELETE FROM invoice_items WHERE invoiceId = ?
    `)

    const insertItem = this.db.prepare(`
      INSERT INTO invoice_items (
        invoiceId, productId, productName, measurementType,
        quantity, saleType, unitPrice, totalPrice
      ) VALUES (
        @invoiceId, @productId, @productName, @measurementType,
        @quantity, @saleType, @unitPrice, @totalPrice
      )
    `)

    const transaction = this.db.transaction(
      (id: number, items: SaleItem[], totalAmount: number) => {
        const productRepo = ProductRepository.getInstance()

        // Step 1: Restore stock from old items (add back to stock)
        for (const oldItem of currentInvoice.items) {
          if (oldItem.measurementType === 'unit') {
            const product = productRepo.findById(oldItem.productId)
            let quantityToRestore = oldItem.quantity

            if (oldItem.saleType === 'wholesale' && product?.packageDefinition?.packageSize) {
              quantityToRestore = oldItem.quantity * product.packageDefinition.packageSize
            }

            // Add back to stock
            const restoreStmt = this.db.prepare(`
            UPDATE products
            SET saleStock_stock = saleStock_stock + ?,
                updatedAt = datetime('now', 'localtime')
            WHERE id = ?
          `)
            restoreStmt.run(quantityToRestore, oldItem.productId)
          }
        }

        // Step 2: Delete old items
        deleteItems.run(id)

        // Step 3: Update invoice total
        updateInvoice.run(totalAmount, id)

        // Step 4: Insert new items and deduct stock
        for (const item of items) {
          insertItem.run({
            invoiceId: id,
            productId: item.productId,
            productName: item.productName,
            measurementType: item.measurementType,
            quantity: item.quantity,
            saleType: item.saleType,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice
          })

          // Deduct stock for new items
          if (item.measurementType === 'unit') {
            const product = productRepo.findById(item.productId)
            let quantityToDeduct = item.quantity

            if (item.saleType === 'wholesale' && product?.packageDefinition?.packageSize) {
              quantityToDeduct = item.quantity * product.packageDefinition.packageSize
            }

            const updated = productRepo.updateSaleStock(item.productId, quantityToDeduct)
            if (!updated) {
              throw new Error(
                `رصيد البيع غير كافي للمنتج: ${item.productName}\nيرجى إعادة تعبئة المخزون والمحاولة لاحقاً`
              )
            }
          }
        }

        return id
      }
    )

    transaction(parseInt(invoiceId), newItems, newTotalAmount)

    // Fetch and return updated invoice
    return this.findById(parseInt(invoiceId))
  }

  /**
   * Find invoice by ID
   */
  findById(id: number): Invoice | null {
    const stmt = this.db.prepare(`
      SELECT * FROM invoices WHERE id = ?
    `)
    const row = stmt.get(id) as any

    if (!row) return null

    // Get items
    const items = this.getInvoiceItems(id)

    return this.mapRowToInvoice(row, items)
  }

  /**
   * Find invoice by invoice number
   */
  findByInvoiceNumber(invoiceNumber: string): Invoice | null {
    const stmt = this.db.prepare(`
      SELECT * FROM invoices WHERE invoiceNumber = ?
    `)
    const row = stmt.get(invoiceNumber) as any

    if (!row) return null

    const items = this.getInvoiceItems(row.id)
    return this.mapRowToInvoice(row, items)
  }

  /**
   * Get all invoices with optional filtering
   */
  findAll(options?: { limit?: number; offset?: number }): Invoice[] {
    let query = 'SELECT * FROM invoices WHERE 1=1'
    const params: any[] = []

    query += ' ORDER BY createdAt DESC'

    if (options?.limit) {
      query += ' LIMIT ?'
      params.push(options.limit)

      if (options?.offset) {
        query += ' OFFSET ?'
        params.push(options.offset)
      }
    }

    const stmt = this.db.prepare(query)
    const rows = stmt.all(...params) as any[]

    return rows.map((row) => {
      const items = this.getInvoiceItems(row.id)
      return this.mapRowToInvoice(row, items)
    })
  }

  /**
   * Get invoices by date range
   */
  findByDateRange(startDate: Date, endDate: Date): Invoice[] {
    const stmt = this.db.prepare(`
      SELECT * FROM invoices
      WHERE DATE(createdAt) BETWEEN DATE(?) AND DATE(?)
      ORDER BY createdAt DESC
    `)

    const rows = stmt.all(
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    ) as any[]

    return rows.map((row) => {
      const items = this.getInvoiceItems(row.id)
      return this.mapRowToInvoice(row, items)
    })
  }

  /**
   * Update invoice status
   */
  updateStatus(id: number, status: string): boolean {
    const stmt = this.db.prepare(`
      UPDATE invoices
      SET status = ?, updatedAt = datetime('now', 'localtime')
      WHERE id = ?
    `)
    const result = stmt.run(status, id)
    return result.changes > 0
  }

  /**
   * Delete invoice
   */
  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM invoices WHERE id = ?')
    const result = stmt.run(id)
    return result.changes > 0
  }

  /**
   * Get invoice items by invoice ID
   */
  private getInvoiceItems(invoiceId: number): SaleItem[] {
    const stmt = this.db.prepare(`
      SELECT * FROM invoice_items WHERE invoiceId = ?
    `)
    const rows = stmt.all(invoiceId) as any[]

    return rows.map((row) => ({
      productId: row.productId,
      productName: row.productName,
      measurementType: row.measurementType,
      quantity: row.quantity,
      saleType: row.saleType,
      unitPrice: row.unitPrice,
      totalPrice: row.totalPrice
    }))
  }

  /**
   * Map database row to Invoice object
   */
  private mapRowToInvoice(row: any, items: SaleItem[]): Invoice {
    return {
      id: row.id,
      invoiceNumber: row.invoiceNumber,
      items,
      totalAmount: row.totalAmount,
      createdAt: new Date(row.createdAt),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : undefined
    }
  }

  /**
   * Get total sales for today
   */
  getTodayTotal(): number {
    const stmt = this.db.prepare(`
      SELECT COALESCE(SUM(totalAmount), 0) as total
      FROM invoices
      WHERE DATE(createdAt) = DATE('now', 'localtime')
    `)
    const result = stmt.get() as { total: number }
    return result.total
  }
}
