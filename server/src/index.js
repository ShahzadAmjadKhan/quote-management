import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { nanoid } from 'nanoid';
import PDFDocument from 'pdfkit';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_DIR = path.join(__dirname, '..', 'db');
const JSON_PRODUCTS = path.join(DB_DIR, 'products.json');
const JSON_TEMPLATES = path.join(DB_DIR, 'templates.json');
const JSON_QUOTES = path.join(DB_DIR, 'quotes.json');
const JSON_USERS = path.join(DB_DIR, 'users.json');
const SQLITE_FILE = path.join(DB_DIR, 'app.sqlite');

function ensureDb() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  // Initialize SQLite if missing
  const firstTime = !fs.existsSync(SQLITE_FILE);
  const db = new Database(SQLITE_FILE);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL,
      passwordHash TEXT NOT NULL,
      passwordSalt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      basePrice REAL DEFAULT 0,
      isActive INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS options (
      id TEXT PRIMARY KEY,
      categoryId TEXT NOT NULL,
      name TEXT NOT NULL,
      priceModifier REAL DEFAULT 0,
      isActive INTEGER DEFAULT 1,
      FOREIGN KEY(categoryId) REFERENCES categories(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS templates (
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
    CREATE TABLE IF NOT EXISTS quotes (
      id TEXT PRIMARY KEY,
      status TEXT,
      data TEXT NOT NULL
    );
  `);

  if (firstTime) {
    // Migrate existing JSON data if present
    try {
      if (fs.existsSync(JSON_USERS)) {
        const json = JSON.parse(fs.readFileSync(JSON_USERS, 'utf-8'));
        const insert = db.prepare('INSERT INTO users (id,name,email,role,passwordHash,passwordSalt) VALUES (@id,@name,@email,@role,@passwordHash,@passwordSalt)');
        db.transaction(() => {
          for (const u of (json.users || [])) insert.run(u);
        })();
      }
    } catch {}
    try {
      if (fs.existsSync(JSON_PRODUCTS)) {
        const json = JSON.parse(fs.readFileSync(JSON_PRODUCTS, 'utf-8'));
        const insertCat = db.prepare('INSERT INTO categories (id,name,basePrice,isActive) VALUES (@id,@name,@basePrice,@isActive)');
        const insertOpt = db.prepare('INSERT INTO options (id,categoryId,name,priceModifier,isActive) VALUES (@id,@categoryId,@name,@priceModifier,@isActive)');
        db.transaction(() => {
          for (const c of (json.categories || [])) {
            insertCat.run({ id: c.id, name: c.name, basePrice: c.basePrice || 0, isActive: c.isActive ? 1 : 0 });
            for (const o of (c.options || [])) {
              const uniqueId = `${c.id}:${o.id}`;
              insertOpt.run({ id: uniqueId, categoryId: c.id, name: o.name, priceModifier: o.priceModifier || 0, isActive: o.isActive ? 1 : 0 });
            }
          }
        })();
      }
    } catch {}
    try {
      if (fs.existsSync(JSON_TEMPLATES)) {
        const json = JSON.parse(fs.readFileSync(JSON_TEMPLATES, 'utf-8'));
        const insertTpl = db.prepare(`INSERT INTO templates (id,name,description,companyLogo,companyName,companyAddress,companyPhone,companyEmail,terms,footerText,isDefault,createdBy,createdAt,usageCount) VALUES (@id,@name,@description,@companyLogo,@companyName,@companyAddress,@companyPhone,@companyEmail,@terms,@footerText,@isDefault,@createdBy,@createdAt,@usageCount)`);
        db.transaction(() => {
          for (const t of (json.templates || [])) insertTpl.run({ ...t, isDefault: t.isDefault ? 1 : 0 });
        })();
      }
    } catch {}
    try {
      if (fs.existsSync(JSON_QUOTES)) {
        const json = JSON.parse(fs.readFileSync(JSON_QUOTES, 'utf-8'));
        const insertQ = db.prepare('INSERT INTO quotes (id,status,data) VALUES (@id,@status,@data)');
        db.transaction(() => {
          for (const q of (json.quotes || [])) insertQ.run({ id: q.id, status: q.status || 'draft', data: JSON.stringify(q) });
        })();
      }
    } catch {}
  }
  return db;
}

const db = ensureDb();

// Simple token HMAC using built-in crypto (no external deps)
const TOKEN_SECRET = process.env.TOKEN_SECRET || 'dev-secret-change-me';
function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(body).digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    return payload;
  } catch {
    return null;
  }
}

function verifyPassword(password, user) {
  if (!user?.passwordHash || !user?.passwordSalt) return false;
  const hash = crypto.scryptSync(password, user.passwordSalt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(user.passwordHash, 'hex'));
}

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// File uploads (store locally under /uploads)
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOADS_DIR);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname) || '.bin';
    cb(null, `${Date.now()}-${nanoid(6)}${ext}`);
  }
});
const upload = multer({ storage });
app.use('/uploads', express.static(UPLOADS_DIR));

// Health
app.get('/health', (req, res) => {
  res.json({ ok: true });
});

// Auth: login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });
  const user = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email);
  if (!user || !verifyPassword(password, user)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const publicUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  const token = signToken({ sub: user.id, role: user.role, email: user.email, iat: Date.now() });
  res.json({ token, user: publicUser });
});

// Get all categories
app.get('/api/categories', (req, res) => {
  try {
    const categories = db.prepare('SELECT id, name, basePrice, isActive FROM categories').all();
    const optionsStmt = db.prepare('SELECT id, categoryId, name, priceModifier, isActive FROM options WHERE categoryId = ?');
    const result = categories.map(c => ({
      id: c.id,
      name: c.name,
      basePrice: c.basePrice || 0,
      isActive: !!c.isActive,
      options: optionsStmt.all(c.id).map(o => ({ id: o.id, name: o.name, priceModifier: o.priceModifier || 0, isActive: !!o.isActive }))
    }));
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

// Get one category
app.get('/api/categories/:id', (req, res) => {
  const c = db.prepare('SELECT id, name, basePrice, isActive FROM categories WHERE id = ?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Not found' });
  const opts = db.prepare('SELECT id, name, priceModifier, isActive FROM options WHERE categoryId = ?').all(req.params.id).map(o => ({ id: o.id, name: o.name, priceModifier: o.priceModifier || 0, isActive: !!o.isActive }));
  res.json({ id: c.id, name: c.name, basePrice: c.basePrice || 0, isActive: !!c.isActive, options: opts });
});

// Create category
app.post('/api/categories', (req, res) => {
  const { name, basePrice = 0, isActive = true, options = [] } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name is required' });
  const id = req.body.id || name.toLowerCase().replace(/\s+/g, '-');
  try {
    db.prepare('INSERT INTO categories (id,name,basePrice,isActive) VALUES (?,?,?,?)')
      .run(id, name, basePrice, isActive ? 1 : 0);
    const insertOpt = db.prepare('INSERT INTO options (id,categoryId,name,priceModifier,isActive) VALUES (?,?,?,?,?)');
    for (const o of (options || [])) {
      insertOpt.run(o.id || nanoid(), id, o.name, o.priceModifier || 0, o.isActive ? 1 : 0);
    }
    const created = db.prepare('SELECT id, name, basePrice, isActive FROM categories WHERE id = ?').get(id);
    const opts = db.prepare('SELECT id, name, priceModifier, isActive FROM options WHERE categoryId = ?').all(id).map(o => ({ id: o.id, name: o.name, priceModifier: o.priceModifier || 0, isActive: !!o.isActive }));
    res.status(201).json({ id: created.id, name: created.name, basePrice: created.basePrice || 0, isActive: !!created.isActive, options: opts });
  } catch (e) {
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// Update category
app.put('/api/categories/:id', (req, res) => {
  const id = req.params.id;
  const current = db.prepare('SELECT id FROM categories WHERE id = ?').get(id);
  if (!current) return res.status(404).json({ error: 'Not found' });
  const { name, basePrice, isActive } = req.body || {};
  const newName = name ?? db.prepare('SELECT name FROM categories WHERE id = ?').get(id).name;
  const newBase = basePrice ?? db.prepare('SELECT basePrice FROM categories WHERE id = ?').get(id).basePrice;
  const newActive = (typeof isActive === 'boolean') ? (isActive ? 1 : 0) : db.prepare('SELECT isActive FROM categories WHERE id = ?').get(id).isActive;
  db.prepare('UPDATE categories SET name = ?, basePrice = ?, isActive = ? WHERE id = ?').run(newName, newBase, newActive, id);
  const updated = db.prepare('SELECT id, name, basePrice, isActive FROM categories WHERE id = ?').get(id);
  const opts = db.prepare('SELECT id, name, priceModifier, isActive FROM options WHERE categoryId = ?').all(id).map(o => ({ id: o.id, name: o.name, priceModifier: o.priceModifier || 0, isActive: !!o.isActive }));
  res.json({ id: updated.id, name: updated.name, basePrice: updated.basePrice || 0, isActive: !!updated.isActive, options: opts });
});

// Delete category
app.delete('/api/categories/:id', (req, res) => {
  const info = db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

// Add option to category
app.post('/api/categories/:id/options', (req, res) => {
  const { name, priceModifier = 0, isActive = true } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name is required' });
  const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(req.params.id);
  if (!category) return res.status(404).json({ error: 'Category not found' });
  const option = { id: req.body.id || nanoid(), name, priceModifier, isActive };
  db.prepare('INSERT INTO options (id,categoryId,name,priceModifier,isActive) VALUES (?,?,?,?,?)')
    .run(option.id, req.params.id, name, priceModifier, isActive ? 1 : 0);
  res.status(201).json(option);
});

// Update option
app.put('/api/categories/:id/options/:optionId', (req, res) => {
  const exists = db.prepare('SELECT id FROM options WHERE id = ? AND categoryId = ?').get(req.params.optionId, req.params.id);
  if (!exists) return res.status(404).json({ error: 'Option not found' });
  const current = db.prepare('SELECT name, priceModifier, isActive FROM options WHERE id = ?').get(req.params.optionId);
  const name = req.body?.name ?? current.name;
  const priceModifier = req.body?.priceModifier ?? current.priceModifier;
  const isActive = (typeof req.body?.isActive === 'boolean') ? (req.body.isActive ? 1 : 0) : current.isActive;
  db.prepare('UPDATE options SET name = ?, priceModifier = ?, isActive = ? WHERE id = ?').run(name, priceModifier, isActive, req.params.optionId);
  const updated = db.prepare('SELECT id, name, priceModifier, isActive FROM options WHERE id = ?').get(req.params.optionId);
  res.json({ id: updated.id, name: updated.name, priceModifier: updated.priceModifier || 0, isActive: !!updated.isActive });
});

// Delete option
app.delete('/api/categories/:id/options/:optionId', (req, res) => {
  const info = db.prepare('DELETE FROM options WHERE id = ? AND categoryId = ?').run(req.params.optionId, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Option not found' });
  res.status(204).end();
});

// Template endpoints
app.get('/api/templates', (req, res) => {
  const rows = db.prepare('SELECT * FROM templates').all();
  res.json(rows.map(t => ({ ...t, isDefault: !!t.isDefault })));
});

app.get('/api/templates/:id', (req, res) => {
  const t = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Not found' });
  res.json({ ...t, isDefault: !!t.isDefault });
});

app.post('/api/templates', (req, res) => {
  const body = req.body || {};
  if (!body.name) return res.status(400).json({ error: 'name is required' });
  const id = body.id || nanoid();
  const tpl = {
    id,
    name: body.name,
    description: body.description || '',
    companyLogo: body.companyLogo || '',
    companyName: body.companyName || '',
    companyAddress: body.companyAddress || '',
    companyPhone: body.companyPhone || '',
    companyEmail: body.companyEmail || '',
    terms: body.terms || '',
    footerText: body.footerText || '',
    isDefault: body.isDefault ? 1 : 0,
    createdBy: body.createdBy || 'System',
    createdAt: body.createdAt || new Date().toISOString().slice(0, 10),
    usageCount: body.usageCount ?? 0
  };
  try {
    if (tpl.isDefault) db.prepare('UPDATE templates SET isDefault = 0').run();
    db.prepare(`INSERT INTO templates (id,name,description,companyLogo,companyName,companyAddress,companyPhone,companyEmail,terms,footerText,isDefault,createdBy,createdAt,usageCount) VALUES (@id,@name,@description,@companyLogo,@companyName,@companyAddress,@companyPhone,@companyEmail,@terms,@footerText,@isDefault,@createdBy,@createdAt,@usageCount)`).run(tpl);
    res.status(201).json({ ...tpl, isDefault: !!tpl.isDefault });
  } catch (e) {
    res.status(500).json({ error: 'Failed to create template' });
  }
});

app.put('/api/templates/:id', (req, res) => {
  const exists = db.prepare('SELECT id FROM templates WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ error: 'Not found' });
  const current = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
  const updated = { ...current, ...req.body };
  if (updated.isDefault) db.prepare('UPDATE templates SET isDefault = 0').run();
  db.prepare(`UPDATE templates SET name=@name, description=@description, companyLogo=@companyLogo, companyName=@companyName, companyAddress=@companyAddress, companyPhone=@companyPhone, companyEmail=@companyEmail, terms=@terms, footerText=@footerText, isDefault=@isDefault, createdBy=@createdBy, createdAt=@createdAt, usageCount=@usageCount WHERE id=@id`).run({ ...updated, isDefault: updated.isDefault ? 1 : 0 });
  const final = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
  res.json({ ...final, isDefault: !!final.isDefault });
});

app.post('/api/templates/:id/duplicate', (req, res) => {
  const tpl = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
  if (!tpl) return res.status(404).json({ error: 'Not found' });
  const copyId = nanoid();
  const copy = { ...tpl, id: copyId, name: `${tpl.name} (Copy)`, isDefault: 0, createdAt: new Date().toISOString().slice(0, 10), usageCount: 0 };
  db.prepare(`INSERT INTO templates (id,name,description,companyLogo,companyName,companyAddress,companyPhone,companyEmail,terms,footerText,isDefault,createdBy,createdAt,usageCount) VALUES (@id,@name,@description,@companyLogo,@companyName,@companyAddress,@companyPhone,@companyEmail,@terms,@footerText,@isDefault,@createdBy,@createdAt,@usageCount)`).run(copy);
  res.status(201).json({ ...copy, isDefault: !!copy.isDefault });
});

app.post('/api/templates/:id/default', (req, res) => {
  const exists = db.prepare('SELECT id FROM templates WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE templates SET isDefault = 0').run();
  db.prepare('UPDATE templates SET isDefault = 1 WHERE id = ?').run(req.params.id);
  const current = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
  res.json({ ...current, isDefault: !!current.isDefault });
});

app.delete('/api/templates/:id', (req, res) => {
  const tpl = db.prepare('SELECT isDefault FROM templates WHERE id = ?').get(req.params.id);
  if (!tpl) return res.status(404).json({ error: 'Not found' });
  if (tpl.isDefault) return res.status(400).json({ error: 'Cannot delete default template' });
  db.prepare('DELETE FROM templates WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// Quotes endpoints
app.get('/api/quotes', (req, res) => {
  const rows = db.prepare('SELECT data FROM quotes').all();
  res.json(rows.map(r => JSON.parse(r.data)));
});

app.get('/api/quotes/:id', (req, res) => {
  const row = db.prepare('SELECT data FROM quotes WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(JSON.parse(row.data));
});

app.post('/api/quotes', (req, res) => {
  const body = req.body || {};
  const id = body.id || `Q-${Date.now()}`;
  const quote = { status: 'draft', ...body, id };
  db.prepare('INSERT INTO quotes (id,status,data) VALUES (?,?,?)').run(id, quote.status, JSON.stringify(quote));
  res.status(201).json(quote);
});

app.put('/api/quotes/:id', (req, res) => {
  const row = db.prepare('SELECT data FROM quotes WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  const existing = JSON.parse(row.data);
  const updated = { ...existing, ...req.body, id: req.params.id };
  db.prepare('UPDATE quotes SET status = ?, data = ? WHERE id = ?').run(updated.status || 'draft', JSON.stringify(updated), req.params.id);
  res.json(updated);
});

app.delete('/api/quotes/:id', (req, res) => {
  const info = db.prepare('DELETE FROM quotes WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

// Generate PDF for a quote
app.get('/api/quotes/:id/pdf', (req, res) => {
  const row = db.prepare('SELECT data FROM quotes WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Quote not found' });
  const quote = JSON.parse(row.data);
  const tpl = db.prepare('SELECT * FROM templates WHERE isDefault = 1').get() || db.prepare('SELECT * FROM templates LIMIT 1').get();

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${quote.id}.pdf"`);

  const doc = new PDFDocument({ margin: 36 });
  doc.pipe(res);

  // Header layout similar to sample
  const pageWidth = doc.page.width;
  const contentLeft = doc.page.margins.left;
  const contentRight = pageWidth - doc.page.margins.right;

  // Top company block (right)
  doc.fontSize(10).text(tpl?.companyName || 'Company', contentRight - 260, 36, { width: 260, align: 'right' });
  doc.text(tpl?.companyAddress || '', { width: 260, align: 'right' });
  const contactLine = [
    tpl?.companyPhone ? `T: ${tpl.companyPhone}` : '',
    tpl?.companyEmail ? `E: ${tpl.companyEmail}` : ''
  ].filter(Boolean).join('   ');
  if (contactLine) doc.text(contactLine, { width: 260, align: 'right' });

  // Title row
  doc.moveTo(contentLeft, 80).lineTo(contentRight, 80).stroke();
  doc.fontSize(12).text('Quotation', contentLeft, 92);
  doc.fontSize(10).text(quote.date || new Date().toISOString().slice(0,10), contentRight - 100, 92, { width: 100, align: 'right' });

  // Project/Client details table
  const detailsTop = 120;
  const labelWidth = 110;
  const detailsWidth = contentRight - contentLeft - labelWidth;
  const rowH = 18;
  const rows = [
    ['Project Name', quote.projectName || ''],
    ['Thru', quote.clientName || ''],
    ['Contact', quote.clientName || ''],
    ['Contact Number', quote.clientPhone || ''],
    ['Address', quote.clientAddress || '']
  ];
  doc.fontSize(10);
  rows.forEach((r, i) => {
    const y = detailsTop + i * rowH;
    doc.rect(contentLeft, y, labelWidth, rowH).stroke();
    doc.rect(contentLeft + labelWidth, y, detailsWidth, rowH).stroke();
    doc.text(`${r[0]}:`, contentLeft + 6, y + 5);
    doc.text(r[1] || '', contentLeft + labelWidth + 6, y + 5, { width: detailsWidth - 12 });
  });

  // Items table
  let tableTop = detailsTop + rows.length * rowH + 16;
  // Define column widths to avoid wrapping headers (Unit Price)
  const colW = {
    item: 30,
    size: 60,
    qty: 40,
    unit: 90,
    amount: 90
  };
  const descWidth = (contentRight - contentLeft) - (colW.item + colW.size + colW.qty + colW.unit + colW.amount);
  const x = {
    item: contentLeft,
    size: contentLeft + colW.item,
    desc: contentLeft + colW.item + colW.size,
    qty: contentLeft + colW.item + colW.size + descWidth,
    unit: contentLeft + colW.item + colW.size + descWidth + colW.qty,
    amount: contentRight - colW.amount,
    right: contentRight
  };

  const drawHeaderCell = (label, x0, width, align = 'left') => {
    doc.rect(x0, tableTop, width, 18).stroke();
    doc.fontSize(10).text(label, x0 + 4, tableTop + 5, { width: width - 8, align });
  };
  drawHeaderCell('Item', x.item, colW.item);
  drawHeaderCell('Size', x.size, colW.size);
  drawHeaderCell('Item Description', x.desc, descWidth);
  drawHeaderCell('Qty', x.qty, colW.qty, 'right');
  drawHeaderCell('Unit Price', x.unit, colW.unit, 'right');
  drawHeaderCell('Amount', x.amount, colW.amount, 'right');

  tableTop += 18;
  const currency = (n) => `$${Number(n||0).toFixed(2)}`;
  (quote.items || []).forEach((it, idx) => {
    const y = tableTop + idx * 20;
    const desc = `${it.pattern || ''}${it.pattern && it.color ? ' - ' : ''}${it.color || ''}${(it.material||it.size) ? ' ' : ''}${it.material || ''}`.trim();
    const amount = Number(it.total || 0);
    const unit = Number(it.unitPrice || 0);

    const cells = [
      [String.fromCharCode(65 + (idx % 26)), x.item, colW.item, 'left'],
      [it.size || '', x.size, colW.size, 'left'],
      [desc || 'Item', x.desc, descWidth, 'left'],
      [String(it.quantity || 0), x.qty, colW.qty, 'right'],
      [currency(unit), x.unit, colW.unit, 'right'],
      [currency(amount), x.amount, colW.amount, 'right']
    ];
    cells.forEach(([text, x0, width, align]) => {
      doc.rect(x0, y, width, 20).stroke();
      doc.fontSize(10).text(text, x0 + 4, y + 6, { width: width - 8, align });
    });
  });
  tableTop += (quote.items?.length || 0) * 20;

  // Subtotal and totals box
  const boxWidth = 200;
  const boxX0 = contentRight - boxWidth;
  const lineY1 = tableTop + 8;
  const subtotal = Number(quote.subtotal || 0);
  const discountAmount = (subtotal * Number(quote.generalDiscount || 0)) / 100;
  const taxAmount = ((subtotal - discountAmount) * Number(quote.tax || 0)) / 100;
  const grand = Number(quote.total || 0);
  const lines = [
    ['Sub Total', currency(subtotal)],
    [`Grand Total`, currency(grand)]
  ];
  // Subtotal row
  doc.rect(boxX0, tableTop, boxWidth, 20).stroke();
  doc.text('Sub Total', boxX0 + 8, tableTop + 6, { width: boxWidth - 90 });
  doc.text(currency(subtotal), boxX0, tableTop + 6, { width: boxWidth - 10, align: 'right' });
  // Grand total row (bold)
  doc.rect(boxX0, tableTop + 20, boxWidth, 24).stroke();
  doc.fontSize(12).text('Grand Total', boxX0 + 8, tableTop + 24 + 3, { width: boxWidth - 90 });
  doc.fontSize(12).text(currency(grand), boxX0, tableTop + 24 + 3, { width: boxWidth - 10, align: 'right' });

  // Remarks section
  let remarksTop = tableTop + 60;
  doc.fontSize(10).text('Remarks', contentLeft, remarksTop);
  remarksTop += 6;
  const remarkLines = [
    ['Timeline', quote.timeline || ''],
    ['Rush Timeline', quote.rushTimeline || ''],
    ['Quotation Validity', `${quote.validUntil ? 'Until ' + quote.validUntil : ''}`],
    ['Notes', quote.notes || '']
  ];
  remarkLines.forEach((r, i) => {
    const y = remarksTop + i * 16;
    doc.fontSize(9).text(`${r[0]}:`, contentLeft, y);
    doc.fontSize(9).text(r[1], contentLeft + 100, y, { width: contentRight - (contentLeft + 100) });
  });

  // Terms & Conditions block
  if (tpl?.terms) {
    const termsTop = remarksTop + remarkLines.length * 16 + 12;
    doc.fontSize(10).text('Terms & Conditions', contentLeft, termsTop);
    doc.fontSize(9).text(tpl.terms, contentLeft, termsTop + 14, { width: contentRight - contentLeft });
  }

  // FooterText at the bottom footer
  const drawFooter = () => {
    if (tpl?.footerText) {
      const footerY = doc.page.height - 20;
      doc.fontSize(10).text(tpl.footerText, contentLeft, footerY, { width: contentRight - contentLeft, align: 'center' });
    }
  };
  // Draw footer for the current and any new pages
  drawFooter();
  doc.on('pageAdded', drawFooter);

  doc.end();
});

// Upload photo for a quote item
// Returns a public URL to the uploaded file
app.post('/api/uploads', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const publicUrl = `/uploads/${req.file.filename}`;
  res.status(201).json({ url: publicUrl });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});


