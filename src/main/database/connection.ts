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

      db = new Database(dbPath, { verbose: console.log })

      // Enable WAL mode for better performance
      db.pragma('journal_mode = WAL')
      db.pragma('foreign_keys = ON')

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
      productId INTEGER NOT NULL,
      productName TEXT NOT NULL,
      measurementType TEXT NOT NULL CHECK(measurementType IN ('unit', 'weight')),
      quantity REAL NOT NULL,
      saleType TEXT NOT NULL CHECK(saleType IN ('retail', 'wholesale', 'both')),
      unitPrice REAL NOT NULL,
      totalPrice REAL NOT NULL,
      FOREIGN KEY (invoiceId) REFERENCES invoices(id) ON DELETE CASCADE,
      FOREIGN KEY (productId) REFERENCES products(id)
    );

    CREATE INDEX IF NOT EXISTS idx_invoice_items_invoiceId ON invoice_items(invoiceId);
    CREATE INDEX IF NOT EXISTS idx_invoice_items_productId ON invoice_items(productId);
  `)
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
