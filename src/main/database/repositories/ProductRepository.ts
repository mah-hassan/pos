import Database from 'better-sqlite3'
import { getDatabase } from '../connection'
import { Product } from '../../../shared/types'

export class ProductRepository {
  private static instance: ProductRepository | null = null
  private db: Database.Database

  private constructor() {
    this.db = getDatabase()
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): ProductRepository {
    if (!ProductRepository.instance) {
      ProductRepository.instance = new ProductRepository()
    }
    return ProductRepository.instance
  }

  /**
   * Reset singleton (for testing)
   */
  public static resetInstance(): void {
    ProductRepository.instance = null
  }

  /**
   * Create a new product
   */
  create(product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Product {
    try {
      console.log('[ProductRepository] Creating product:', product.name)

      const stmt = this.db.prepare(`
        INSERT INTO products (
          name, barcode, description, measurementType, saleType,
          saleStock_stock, saleStock_threshold, saleStock_alert,
          inventoryStock_stock, inventoryStock_threshold, inventoryStock_alert,
          packageDefinition_label, packageDefinition_packageSize,
          retailPrice, wholesalePrice
        ) VALUES (
          @name, @barcode, @description, @measurementType, @saleType,
          @saleStock_stock, @saleStock_threshold, @saleStock_alert,
          @inventoryStock_stock, @inventoryStock_threshold, @inventoryStock_alert,
          @packageDefinition_label, @packageDefinition_packageSize,
          @retailPrice, @wholesalePrice
        )
      `)

      const result = stmt.run({
        name: product.name,
        barcode: product.barcode || null,
        description: product.description || null,
        measurementType: product.measurementType,
        saleType: product.saleType,
        saleStock_stock: product.saleStock?.stock ?? null,
        saleStock_threshold: product.saleStock?.threshold ?? null,
        saleStock_alert: product.saleStock?.alert ? 1 : 0,
        inventoryStock_stock: product.inventoryStock?.stock ?? null,
        inventoryStock_threshold: product.inventoryStock?.threshold ?? null,
        inventoryStock_alert: product.inventoryStock?.alert ? 1 : 0,
        packageDefinition_label: product.packageDefinition?.label || null,
        packageDefinition_packageSize: product.packageDefinition?.packageSize || null,
        retailPrice: product.retailPrice ?? null,
        wholesalePrice: product.wholesalePrice ?? null
      })

      console.log('[ProductRepository] Product inserted with ID:', result.lastInsertRowid)

      // Fetch the created product
      return this.findById(result.lastInsertRowid as number)!
    } catch (error) {
      console.error('[ProductRepository] Error creating product:', error)
      throw error
    }
  }

  /**
   * Find product by ID
   */
  findById(id: number): Product | null {
    const stmt = this.db.prepare('SELECT * FROM products WHERE id = ?')
    const row = stmt.get(id) as any

    if (!row) return null

    return this.mapRowToProduct(row)
  }

  /**
   * Find all products
   */
  findAll(): Product[] {
    const stmt = this.db.prepare(`
      SELECT * FROM products p 
      ORDER BY 
        COALESCE(p.saleStock_stock - p.saleStock_threshold, p.inventoryStock_stock - p.inventoryStock_threshold, 999999) ASC
    `)
    const rows = stmt.all() as any[]

    return rows.map((row) => this.mapRowToProduct(row))
  }

  /**
   * Find product by barcode
   */
  findByBarcode(barcode: string): Product | null {
    const stmt = this.db.prepare('SELECT * FROM products WHERE barcode = ?')
    const row = stmt.get(barcode) as any

    if (!row) return null

    return this.mapRowToProduct(row)
  }

  /**
   * Update product
   */
  update(id: number, product: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>): Product {
    const stmt = this.db.prepare(`
      UPDATE products SET
        name = COALESCE(@name, name),
        barcode = COALESCE(@barcode, barcode),
        description = COALESCE(@description, description),
        measurementType = COALESCE(@measurementType, measurementType),
        saleType = COALESCE(@saleType, saleType),
        saleStock_stock = COALESCE(@saleStock_stock, saleStock_stock),
        saleStock_threshold = COALESCE(@saleStock_threshold, saleStock_threshold),
        saleStock_alert = COALESCE(@saleStock_alert, saleStock_alert),
        inventoryStock_stock = COALESCE(@inventoryStock_stock, inventoryStock_stock),
        inventoryStock_threshold = COALESCE(@inventoryStock_threshold, inventoryStock_threshold),
        inventoryStock_alert = COALESCE(@inventoryStock_alert, inventoryStock_alert),
        packageDefinition_label = COALESCE(@packageDefinition_label, packageDefinition_label),
        packageDefinition_packageSize = COALESCE(@packageDefinition_packageSize, packageDefinition_packageSize),
        retailPrice = COALESCE(@retailPrice, retailPrice),
        wholesalePrice = COALESCE(@wholesalePrice, wholesalePrice),
        updatedAt = datetime('now', 'localtime')
      WHERE id = @id
    `)

    stmt.run({
      id,
      name: product.name,
      barcode: product.barcode,
      description: product.description,
      measurementType: product.measurementType,
      saleType: product.saleType,
      saleStock_stock: product.saleStock?.stock,
      saleStock_threshold: product.saleStock?.threshold,
      saleStock_alert:
        product.saleStock?.alert !== undefined ? (product.saleStock.alert ? 1 : 0) : undefined,
      inventoryStock_stock: product.inventoryStock?.stock,
      inventoryStock_threshold: product.inventoryStock?.threshold,
      inventoryStock_alert:
        product.inventoryStock?.alert !== undefined
          ? product.inventoryStock.alert
            ? 1
            : 0
          : undefined,
      packageDefinition_label: product.packageDefinition?.label,
      packageDefinition_packageSize: product.packageDefinition?.packageSize,
      retailPrice: product.retailPrice,
      wholesalePrice: product.wholesalePrice
    })

    return this.findById(id)!
  }

  /**
   * Delete product
   */
  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM products WHERE id = ?')
    const result = stmt.run(id)
    return result.changes > 0
  }

  /**
   * Update product sale stock (deduct quantity)
   */
  updateSaleStock(productId: number, quantityToDeduct: number): boolean {
    const stmt = this.db.prepare(`
      UPDATE products
      SET saleStock_stock = saleStock_stock - ?,
          updatedAt = datetime('now', 'localtime')
      WHERE id = ? AND saleStock_stock >= ?
    `)
    const result = stmt.run(quantityToDeduct, productId, quantityToDeduct)
    return result.changes > 0
  }

  /**
   * Search products
   */
  search(query?: string, barcode?: string): Product[] {
    let sql = 'SELECT * FROM products WHERE 1=1'
    const params: any = {}

    if (query) {
      sql += ' AND name LIKE @query'
      params.query = `%${query}%`
    }

    if (barcode) {
      sql += ' AND barcode = @barcode'
      params.barcode = barcode
    }

    sql += ' ORDER BY createdAt DESC'

    const stmt = this.db.prepare(sql)
    const rows = stmt.all(params) as any[]

    return rows.map((row) => this.mapRowToProduct(row))
  }

  /**
   * Get products with low stock
   */
  getLowStock(): Product[] {
    const stmt = this.db.prepare(`
      SELECT * FROM products 
      WHERE (
        (saleStock_alert = 1 AND saleStock_stock IS NOT NULL AND saleStock_stock <= saleStock_threshold)
        OR
        (inventoryStock_alert = 1 AND inventoryStock_stock IS NOT NULL AND inventoryStock_stock <= inventoryStock_threshold)
      )
      ORDER BY createdAt DESC
    `)

    const rows = stmt.all() as any[]
    return rows.map((row) => this.mapRowToProduct(row))
  }

  /**
   * Map database row to Product object
   */
  private mapRowToProduct(row: any): Product {
    const packageDefinition = row.packageDefinition_label
      ? {
          label: row.packageDefinition_label,
          packageSize: row.packageDefinition_packageSize
        }
      : undefined

    // Map sale stock - keep as base units
    const saleStock =
      row.saleStock_stock !== null
        ? {
            stock: row.saleStock_stock,
            threshold: row.saleStock_threshold,
            alert: row.saleStock_alert === 1
          }
        : undefined

    // Map inventory stock - keep as base units
    const inventoryStock =
      row.inventoryStock_stock !== null
        ? {
            stock: row.inventoryStock_stock,
            threshold: row.inventoryStock_threshold,
            alert: row.inventoryStock_alert === 1
          }
        : undefined

    return {
      id: row.id,
      name: row.name,
      barcode: row.barcode || undefined,
      description: row.description || undefined,
      measurementType: row.measurementType,
      saleType: row.saleType,
      saleStock,
      inventoryStock,
      packageDefinition,
      retailPrice: row.retailPrice ?? undefined,
      wholesalePrice: row.wholesalePrice ?? undefined,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }
  }
}
