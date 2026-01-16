import Database from 'better-sqlite3'
import { app } from 'electron'
import path from 'path'
import fs from 'fs'

let db: Database.Database | null = null

/**
 * Get or create the SQLite database connection
 */
export function getDatabase(): Database.Database {
  if (!db) {
    try {
      const userDataPath = app.getPath('userData')

      console.log('[Database] User Data Path:', userDataPath)
      console.log('[Database] Platform:', process.platform)

      // Ensure userData directory exists (important for Windows)
      if (!fs.existsSync(userDataPath)) {
        console.log('[Database] Creating userData directory...')
        fs.mkdirSync(userDataPath, { recursive: true })
        console.log('[Database] Directory created successfully')
      } else {
        console.log('[Database] userData directory already exists')
      }

      const dbPath = path.join(userDataPath, 'pos.db')
      console.log('[Database] Database file path:', dbPath)

      // Disable verbose logging in production for better performance
      const options = process.env.NODE_ENV === 'development' ? { verbose: console.log } : {}
      db = new Database(dbPath, options)

      // Enable WAL mode for better performance
      db.pragma('journal_mode = WAL')
      db.pragma('foreign_keys = ON')

      // Optimize for long-running operations (20+ hours)
      db.pragma('cache_size = -64000') // 64MB cache
      db.pragma('temp_store = MEMORY') // Use memory for temp tables
      db.pragma('mmap_size = 268435456') // 256MB memory-mapped I/O
      db.pragma('page_size = 4096') // Optimal page size

      // Initialize schema
      initializeSchema(db)

      console.log('[Database] ✓ Database initialized successfully')
      console.log('[Database] Database file location:', dbPath)
    } catch (error) {
      console.error('[Database] ✗ Failed to initialize database:', error)
      throw error
    }
  }

  return db
}

/**
 * Initialize database schema
 */
function initializeSchema(database: Database.Database): void {
  // Create products table
  database.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      barcode TEXT UNIQUE,
      description TEXT,
      measurementType TEXT NOT NULL CHECK(measurementType IN ('unit', 'weight')),
      saleType TEXT NOT NULL CHECK(saleType IN ('retail', 'wholesale', 'both')),
      
      -- Sale Stock
      saleStock_stock INTEGER,
      saleStock_threshold INTEGER,
      saleStock_alert INTEGER CHECK(saleStock_alert IN (0, 1)) DEFAULT 1,
      
      -- Inventory Stock
      inventoryStock_stock INTEGER,
      inventoryStock_threshold INTEGER,
      inventoryStock_alert INTEGER CHECK(inventoryStock_alert IN (0, 1)) DEFAULT 1,
      
      -- Package Definition
      packageDefinition_label TEXT,
      packageDefinition_packageSize INTEGER,
      
      -- Pricing
      retailPrice REAL,
      wholesalePrice REAL,
      
      -- Timestamps
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
    CREATE INDEX IF NOT EXISTS idx_products_measurementType ON products(measurementType);
    CREATE INDEX IF NOT EXISTS idx_products_saleType ON products(saleType);
  `)

  // Create invoices table
  database.exec(`
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoiceNumber TEXT UNIQUE NOT NULL,
      totalAmount REAL NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE INDEX IF NOT EXISTS idx_invoices_invoiceNumber ON invoices(invoiceNumber);
    CREATE INDEX IF NOT EXISTS idx_invoices_createdAt ON invoices(createdAt);
  `)

  // Create invoice_items table
  database.exec(`
    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoiceId INTEGER NOT NULL,
      productId INTEGER,
      productName TEXT NOT NULL,
      measurementType TEXT NOT NULL CHECK(measurementType IN ('unit', 'weight')),
      quantity REAL NOT NULL,
      saleType TEXT NOT NULL CHECK(saleType IN ('retail', 'wholesale', 'both')),
      unitPrice REAL NOT NULL,
      totalPrice REAL NOT NULL,
      FOREIGN KEY (invoiceId) REFERENCES invoices(id) ON DELETE CASCADE,
      FOREIGN KEY (productId) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_invoice_items_invoiceId ON invoice_items(invoiceId);
    CREATE INDEX IF NOT EXISTS idx_invoice_items_productId ON invoice_items(productId);
  `)

  // Create reports table for weekly invoice summaries
  database.exec(`
    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reportType TEXT NOT NULL DEFAULT 'weekly_cleanup',
      title TEXT NOT NULL,
      startDate TEXT NOT NULL,
      endDate TEXT NOT NULL,
      invoiceCount INTEGER NOT NULL,
      totalAmount REAL NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE INDEX IF NOT EXISTS idx_reports_reportType ON reports(reportType);
    CREATE INDEX IF NOT EXISTS idx_reports_createdAt ON reports(createdAt);
  `)

  // Migrate existing invoice_items table if needed
  migrateInvoiceItems(database)
}

/**
 * Migrate invoice_items table to allow product deletion
 */
function migrateInvoiceItems(database: Database.Database): void {
  try {
    // Check if migration is needed by checking the schema
    const tableInfo = database.pragma('table_info(invoice_items)')
    const productIdColumn = tableInfo.find((col: any) => col.name === 'productId')

    // Check if productId is already nullable
    if (productIdColumn && productIdColumn.notnull === 1) {
      console.log('[Database] Migrating invoice_items table to allow product deletion...')

      // Disable foreign keys temporarily
      database.pragma('foreign_keys = OFF')

      // Start transaction
      database.exec('BEGIN TRANSACTION')

      try {
        // Create new table with updated schema
        database.exec(`
          CREATE TABLE invoice_items_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            invoiceId INTEGER NOT NULL,
            productId INTEGER,
            productName TEXT NOT NULL,
            measurementType TEXT NOT NULL CHECK(measurementType IN ('unit', 'weight')),
            quantity REAL NOT NULL,
            saleType TEXT NOT NULL CHECK(saleType IN ('retail', 'wholesale', 'both')),
            unitPrice REAL NOT NULL,
            totalPrice REAL NOT NULL,
            FOREIGN KEY (invoiceId) REFERENCES invoices(id) ON DELETE CASCADE,
            FOREIGN KEY (productId) REFERENCES products(id) ON DELETE SET NULL
          )
        `)

        // Copy data from old table to new table
        database.exec(`
          INSERT INTO invoice_items_new 
          SELECT * FROM invoice_items
        `)

        // Drop old table
        database.exec('DROP TABLE invoice_items')

        // Rename new table to original name
        database.exec('ALTER TABLE invoice_items_new RENAME TO invoice_items')

        // Recreate indexes
        database.exec(`
          CREATE INDEX idx_invoice_items_invoiceId ON invoice_items(invoiceId);
          CREATE INDEX idx_invoice_items_productId ON invoice_items(productId);
        `)

        // Commit transaction
        database.exec('COMMIT')

        console.log('[Database] ✓ Invoice items table migrated successfully')
      } catch (error) {
        database.exec('ROLLBACK')
        console.error('[Database] ✗ Migration failed:', error)
        throw error
      } finally {
        // Re-enable foreign keys
        database.pragma('foreign_keys = ON')
      }
    } else {
      console.log('[Database] Invoice items table already migrated')
    }
  } catch (error) {
    console.error('[Database] Error checking migration status:', error)
  }
}

/**
 * Get database file path for backup
 */
export function getDatabasePath(): string {
  return path.join(app.getPath('userData'), 'pos.db')
}

/**
 * Close database connection
 */
export function closeDatabase(): void {
  if (db) {
    db.close()
    db = null
  }
}
