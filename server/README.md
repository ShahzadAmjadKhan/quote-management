# QuotePro Server - Backend API

A robust Express.js backend server for the QuotePro quotation management system, featuring SQLite database, JWT authentication, PDF generation, and comprehensive RESTful APIs.

## 🎯 Overview

The QuotePro server provides a complete backend solution for quotation management, including user authentication, product management, template handling, quote processing, and PDF generation. Built with modern Node.js technologies and designed for scalability and security.

## ✨ Features

### Core Functionality
- **User Authentication**: JWT-based authentication with role management
- **Product Management**: Categories and options with flexible pricing
- **Template System**: Customizable quote templates with company branding
- **Quote Processing**: Full CRUD operations for quotations
- **PDF Generation**: Professional PDF export with custom templates
- **File Upload**: Image and document handling with Multer
- **Database Management**: SQLite with automatic migrations

### Security & Performance
- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt-style password security with scrypt
- **CORS Support**: Cross-origin resource sharing configuration
- **Input Validation**: Comprehensive request validation
- **Error Handling**: Structured error responses
- **Logging**: Request logging with Morgan

## 🛠️ Technology Stack

- **Express.js** - Web application framework
- **SQLite** - Lightweight, serverless database
- **better-sqlite3** - High-performance SQLite driver
- **JWT** - JSON Web Token authentication
- **PDFKit** - PDF generation library
- **Multer** - File upload middleware
- **Morgan** - HTTP request logger
- **CORS** - Cross-origin resource sharing

## 🚀 Getting Started

### Prerequisites
- Node.js 18 or higher
- npm or yarn package manager

### Installation

1. **Navigate to the server directory:**
   ```bash
   cd server
   ```

2. **Install dependencies:**
   ```bash
npm install
```

3. **Initialize the database:**
   ```bash
   npm run seed
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Access the server:**
   The API will be available at http://localhost:4000

### Development Commands

```bash
# Install dependencies
npm install

# Start development server with auto-reload
npm run dev

# Start production server
npm start

# Seed database with sample data
npm run seed
```

## 📁 Project Structure

```
server/
├── src/
│   ├── index.js           # Main server file
│   └── seed.js           # Database seeding script
├── db/                   # Database files
│   ├── app.sqlite        # SQLite database
│   ├── products.json     # Legacy product data
│   ├── templates.json    # Legacy template data
│   ├── quotes.json       # Legacy quote data
│   └── users.json        # Legacy user data
├── uploads/              # File upload storage
├── package.json         # Dependencies and scripts
└── README.md           # This file
```

## 🗄️ Database Schema

The server uses SQLite with the following schema:

### Users Table
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL,
  passwordHash TEXT NOT NULL,
  passwordSalt TEXT NOT NULL
);
```

### Categories Table
```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  basePrice REAL DEFAULT 0,
  isActive INTEGER DEFAULT 1
);
```

### Options Table
```sql
CREATE TABLE options (
  id TEXT PRIMARY KEY,
  categoryId TEXT NOT NULL,
  name TEXT NOT NULL,
  priceModifier REAL DEFAULT 0,
  isActive INTEGER DEFAULT 1,
  FOREIGN KEY(categoryId) REFERENCES categories(id) ON DELETE CASCADE
);
```

### Templates Table
```sql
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
```

### Quotes Table
```sql
CREATE TABLE quotes (
  id TEXT PRIMARY KEY,
  status TEXT,
  data TEXT NOT NULL
);
```

## 🔐 Authentication

### JWT Token Structure
```json
{
  "sub": "user_id",
  "role": "admin|sales",
  "email": "user@example.com",
  "iat": 1234567890
}
```

### Default Admin User
- **Email**: `admin@example.com`
- **Password**: `admin123`
- **Role**: `admin`

### Password Security
- Passwords are hashed using Node.js crypto.scrypt
- Each user has a unique salt
- Timing-safe comparison prevents timing attacks

## 📡 API Endpoints

### Health Check
```
GET /health
```
Returns server status.

### Authentication
```
POST /api/auth/login
```
**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "name": "User Name",
    "email": "user@example.com",
    "role": "admin"
  }
}
```

### Categories API

#### Get All Categories
```
GET /api/categories
```

#### Get Single Category
```
GET /api/categories/:id
```

#### Create Category
```
POST /api/categories
```
**Request Body:**
```json
{
  "name": "Category Name",
  "basePrice": 100.00,
  "isActive": true,
  "options": [
    {
      "name": "Option 1",
      "priceModifier": 10.00,
      "isActive": true
    }
  ]
}
```

#### Update Category
```
PUT /api/categories/:id
```

#### Delete Category
```
DELETE /api/categories/:id
```

### Category Options API

#### Add Option to Category
```
POST /api/categories/:id/options
```
**Request Body:**
```json
{
  "name": "Option Name",
  "priceModifier": 15.00,
  "isActive": true
}
```

#### Update Option
```
PUT /api/categories/:id/options/:optionId
```

#### Delete Option
```
DELETE /api/categories/:id/options/:optionId
```

### Templates API

#### Get All Templates
```
GET /api/templates
```

#### Get Single Template
```
GET /api/templates/:id
```

#### Create Template
```
POST /api/templates
```
**Request Body:**
```json
{
  "name": "Template Name",
  "description": "Template description",
  "companyName": "Company Name",
  "companyAddress": "Company Address",
  "companyPhone": "+1234567890",
  "companyEmail": "company@example.com",
  "terms": "Terms and conditions",
  "footerText": "Footer text",
  "isDefault": false
}
```

#### Update Template
```
PUT /api/templates/:id
```

#### Duplicate Template
```
POST /api/templates/:id/duplicate
```

#### Set Default Template
```
POST /api/templates/:id/default
```

#### Delete Template
```
DELETE /api/templates/:id
```

### Quotes API

#### Get All Quotes
```
GET /api/quotes
```

#### Get Single Quote
```
GET /api/quotes/:id
```

#### Create Quote
```
POST /api/quotes
```
**Request Body:**
```json
{
  "projectName": "Project Name",
  "clientName": "Client Name",
  "clientPhone": "+1234567890",
  "clientAddress": "Client Address",
  "items": [
    {
      "categoryId": "category_id",
      "optionIds": ["option_id"],
      "quantity": 1,
      "unitPrice": 100.00,
      "total": 100.00
    }
  ],
  "subtotal": 100.00,
  "total": 100.00,
  "status": "draft"
}
```

#### Update Quote
```
PUT /api/quotes/:id
```

#### Delete Quote
```
DELETE /api/quotes/:id
```

#### Generate PDF
```
GET /api/quotes/:id/pdf
```
Returns a PDF file for the specified quote.

### File Upload API

#### Upload File
```
POST /api/uploads
```
**Request:** Multipart form data with `file` field

**Response:**
```json
{
  "url": "/uploads/filename.ext"
}
```

## 🔧 Configuration

### Environment Variables

```bash
# Server port (default: 4000)
PORT=4000

# JWT secret key (change in production!)
TOKEN_SECRET=your-secure-secret-key
```

### Database Configuration
- **Database File**: `db/app.sqlite`
- **Journal Mode**: WAL (Write-Ahead Logging)
- **Foreign Keys**: Enabled
- **Auto-migration**: Enabled on first run

### File Upload Configuration
- **Upload Directory**: `uploads/`
- **File Naming**: `timestamp-nanoid.extension`
- **Supported Types**: All file types
- **Size Limit**: No explicit limit (configure as needed)

## 🚀 Production Deployment

### Environment Setup
1. **Set secure environment variables:**
   ```bash
   export TOKEN_SECRET="your-very-secure-secret-key"
   export PORT=4000
   ```

2. **Install production dependencies:**
   ```bash
   npm install --production
   ```

3. **Start the server:**
   ```bash
npm start
```

### Security Considerations
- Change default `TOKEN_SECRET` in production
- Use HTTPS in production
- Implement rate limiting
- Set up proper CORS policies
- Regular database backups
- File upload size limits
- Input sanitization

### Performance Optimization
- Enable SQLite WAL mode
- Use connection pooling for high traffic
- Implement caching for frequently accessed data
- Optimize database queries
- Use CDN for file uploads

## 🧪 Development

### Database Seeding
The `seed.js` script initializes the database with:
- Default admin user
- Sample product categories
- Sample templates
- Test data for development

### API Testing
Use tools like Postman, curl, or any HTTP client:

```bash
# Test health endpoint
curl http://localhost:4000/health

# Test login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'
```

### Error Handling
The server provides structured error responses:
```json
{
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

## 🐛 Troubleshooting

### Common Issues

1. **Database locked error:**
   - Ensure no other processes are using the database
   - Check file permissions

2. **Port already in use:**
   ```bash
   # Kill process on port 4000
   npx kill-port 4000
   ```

3. **File upload issues:**
   - Check uploads directory permissions
   - Verify multer configuration

4. **Authentication errors:**
   - Verify JWT secret is set
   - Check token expiration

## 📚 Additional Resources

- [Express.js Documentation](https://expressjs.com/)
- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [better-sqlite3 Documentation](https://github.com/WiseLibs/better-sqlite3)
- [PDFKit Documentation](https://pdfkit.org/)
- [Multer Documentation](https://github.com/expressjs/multer)

## 🤝 Contributing

1. Follow Node.js best practices
2. Write comprehensive error handling
3. Add proper input validation
4. Test all API endpoints
5. Update documentation for new features
6. Follow security best practices

---

For client-side documentation, see the `/client/README.md` file.
