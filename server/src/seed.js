import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_DIR = path.join(__dirname, '..', 'db');
const DB_FILE = path.join(DB_DIR, 'products.json');
const TPL_FILE = path.join(DB_DIR, 'templates.json');
const QUOTES_FILE = path.join(DB_DIR, 'quotes.json');
const USERS_FILE = path.join(DB_DIR, 'users.json');
const SQLITE_FILE = path.join(DB_DIR, 'app.sqlite');
import crypto from 'crypto';

const defaultData = {
  categories: [
    {
      id: 'patterns',
      name: 'Patterns',
      basePrice: 0,
      isActive: true,
      options: [
        { id: 'solid', name: 'Solid', priceModifier: 25.0, isActive: true },
        { id: 'striped', name: 'Striped', priceModifier: 30.0, isActive: true },
        { id: 'plaid', name: 'Plaid', priceModifier: 35.0, isActive: true },
        { id: 'floral', name: 'Floral', priceModifier: 40.0, isActive: true },
        { id: 'geometric', name: 'Geometric', priceModifier: 45.0, isActive: true },
      ],
    },
    {
      id: 'colors',
      name: 'Colors',
      basePrice: 0,
      isActive: true,
      options: [
        { id: 'white', name: 'White', priceModifier: 0, isActive: true },
        { id: 'black', name: 'Black', priceModifier: 0, isActive: true },
        { id: 'navy', name: 'Navy Blue', priceModifier: 2.0, isActive: true },
        { id: 'red', name: 'Red', priceModifier: 3.0, isActive: true },
        { id: 'green', name: 'Forest Green', priceModifier: 3.0, isActive: true },
        { id: 'purple', name: 'Purple', priceModifier: 5.0, isActive: true },
        { id: 'custom', name: 'Custom Color', priceModifier: 15.0, isActive: true },
      ],
    },
    {
      id: 'sizes',
      name: 'Sizes',
      basePrice: 0,
      isActive: true,
      options: [
        { id: 'xs', name: 'Extra Small (XS)', priceModifier: -5.0, isActive: true },
        { id: 's', name: 'Small (S)', priceModifier: 0, isActive: true },
        { id: 'm', name: 'Medium (M)', priceModifier: 0, isActive: true },
        { id: 'l', name: 'Large (L)', priceModifier: 5.0, isActive: true },
        { id: 'xl', name: 'Extra Large (XL)', priceModifier: 10.0, isActive: true },
        { id: 'xxl', name: 'XX Large (XXL)', priceModifier: 15.0, isActive: true },
        { id: 'custom', name: 'Custom Size', priceModifier: 25.0, isActive: true },
      ],
    },
    {
      id: 'materials',
      name: 'Materials',
      basePrice: 0,
      isActive: true,
      options: [
        { id: 'cotton', name: 'Cotton', priceModifier: 0, isActive: true },
        { id: 'polyester', name: 'Polyester', priceModifier: -3.0, isActive: true },
        { id: 'silk', name: 'Silk', priceModifier: 50.0, isActive: true },
        { id: 'linen', name: 'Linen', priceModifier: 20.0, isActive: true },
        { id: 'wool', name: 'Wool', priceModifier: 35.0, isActive: true },
        { id: 'blend', name: 'Cotton-Poly Blend', priceModifier: 5.0, isActive: true },
      ],
    },
  ],
};

function seed() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  // Initialize SQLite
  const db = new Database(SQLITE_FILE);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    DROP TABLE IF EXISTS options;
    DROP TABLE IF EXISTS categories;
    DROP TABLE IF EXISTS templates;
    DROP TABLE IF EXISTS quotes;
    DROP TABLE IF EXISTS users;
    CREATE TABLE users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL,
      passwordHash TEXT NOT NULL,
      passwordSalt TEXT NOT NULL
    );
    CREATE TABLE categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      basePrice REAL DEFAULT 0,
      isActive INTEGER DEFAULT 1
    );
    CREATE TABLE options (
      id TEXT PRIMARY KEY,
      categoryId TEXT NOT NULL,
      name TEXT NOT NULL,
      priceModifier REAL DEFAULT 0,
      isActive INTEGER DEFAULT 1,
      FOREIGN KEY(categoryId) REFERENCES categories(id) ON DELETE CASCADE
    );
    CREATE TABLE templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      companyLogo TEXT,
      companyName TEXT,
      companyAddress TEXT,
      companyPhone TEXT,
      companyEmail TEXT,
      terms TEXT,
      footerText TEXT,
      isDefault INTEGER DEFAULT 0,
      createdBy TEXT,
      createdAt TEXT,
      usageCount INTEGER DEFAULT 0
    );
    CREATE TABLE quotes (
      id TEXT PRIMARY KEY,
      status TEXT,
      data TEXT NOT NULL
    );
  `);
  const defaultTemplates = {
    templates: [
      {
        id: 'template-1',
        name: 'Standard Business Template',
        description: 'Professional template for standard business quotations',
        companyLogo: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=200&h=80&fit=crop',
        companyName: 'Your Company Name',
        companyAddress: '123 Business Ave, Suite 100\nCity, State 12345',
        companyPhone: '+1 (555) 123-4567',
        companyEmail: 'contact@yourcompany.com',
        terms: 'Payment terms: Net 30 days\nPrices valid for 30 days\nAll sales final',
        footerText: 'Thank you for your business!',
        isDefault: true,
        createdBy: 'Admin',
        createdAt: '2024-01-01',
        usageCount: 15
      },
      {
        id: 'template-2',
        name: 'Premium Services Template',
        description: 'Elegant template for premium service offerings',
        companyLogo: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=200&h=80&fit=crop',
        companyName: 'Premium Services Inc.',
        companyAddress: '456 Luxury Blvd\nPremium City, State 54321',
        companyPhone: '+1 (555) 987-6543',
        companyEmail: 'premium@services.com',
        terms: 'Payment terms: 50% deposit, 50% on completion\nPrices include premium service guarantee\nRevisions included in price',
        footerText: 'Exceeding expectations, delivering excellence.',
        isDefault: false,
        createdBy: 'Sales Team',
        createdAt: '2024-01-10',
        usageCount: 8
      }
    ]
  };
  const insertCat = db.prepare('INSERT INTO categories (id,name,basePrice,isActive) VALUES (@id,@name,@basePrice,@isActive)');
  const insertOpt = db.prepare('INSERT INTO options (id,categoryId,name,priceModifier,isActive) VALUES (@id,@categoryId,@name,@priceModifier,@isActive)');
  db.transaction(() => {
    for (const c of defaultData.categories) {
      insertCat.run({ id: c.id, name: c.name, basePrice: c.basePrice || 0, isActive: c.isActive ? 1 : 0 });
      for (const o of c.options) {
        const uniqueId = `${c.id}:${o.id}`;
        insertOpt.run({ id: uniqueId, categoryId: c.id, name: o.name, priceModifier: o.priceModifier || 0, isActive: o.isActive ? 1 : 0 });
      }
    }
  })();
  const insertTpl = db.prepare(`INSERT INTO templates (id,name,description,companyLogo,companyName,companyAddress,companyPhone,companyEmail,terms,footerText,isDefault,createdBy,createdAt,usageCount) VALUES (@id,@name,@description,@companyLogo,@companyName,@companyAddress,@companyPhone,@companyEmail,@terms,@footerText,@isDefault,@createdBy,@createdAt,@usageCount)`);
  db.transaction(() => {
    for (const t of defaultTemplates.templates) {
      insertTpl.run({ ...t, isDefault: t.isDefault ? 1 : 0 });
    }
  })();

  // Seed users with hashed passwords
  const makeUser = (id, name, email, role, password) => {
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
    return { id, name, email, role, passwordHash, passwordSalt: salt };
  };
  const users = [
    makeUser('u-admin-1', 'Alice Admin', 'alice.admin@example.com', 'admin', 'password123'),
    makeUser('u-admin-2', 'Bob Admin', 'bob.admin@example.com', 'admin', 'password123'),
    makeUser('u-sales-1', 'Sally Sales', 'sally.sales@example.com', 'sales', 'password123'),
    makeUser('u-sales-2', 'Sam Sales', 'sam.sales@example.com', 'sales', 'password123'),
    makeUser('u-sales-3', 'Sid Sales', 'sid.sales@example.com', 'sales', 'password123')
  ];
  const insertUser = db.prepare('INSERT INTO users (id,name,email,role,passwordHash,passwordSalt) VALUES (@id,@name,@email,@role,@passwordHash,@passwordSalt)');
  db.transaction(() => {
    for (const u of users) insertUser.run(u);
  })();
  console.log(`Seeded SQLite at ${SQLITE_FILE}`);
}

seed();


