# QuotePro - Quotation Management System

A comprehensive quotation management system built with React and Express.js, designed to streamline the process of creating, managing, and tracking business quotations.

## 🚀 Features

- **User Authentication**: Role-based access control (Admin/Sales)
- **Quote Creation**: Interactive quote builder with product selection
- **Product Management**: Manage product categories and options with pricing
- **Template System**: Customizable quote templates with company branding
- **PDF Generation**: Export quotes as professional PDF documents
- **Dashboard**: Overview of quotes, templates, and system statistics
- **Photo Upload**: Attach images to quote items
- **Real-time Updates**: Modern React frontend with responsive design

## 🏗️ Architecture

This project follows a client-server architecture:

```
quote-management/
├── client/          # React frontend application
├── server/          # Express.js backend API
└── README.md        # This file
```

### Technology Stack

**Frontend (Client)**
- React 18 with TypeScript
- Vite for build tooling
- Radix UI components
- Tailwind CSS for styling
- React Hook Form for form management

**Backend (Server)**
- Express.js with ES modules
- SQLite database with better-sqlite3
- JWT-based authentication
- PDF generation with PDFKit
- File upload handling with Multer

## 🛠️ Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd quote-management
   ```

2. **Install dependencies**
   ```bash
   # Install server dependencies
   cd server
   npm install
   
   # Install client dependencies
   cd ../client
   npm install
   ```

3. **Set up the database**
   ```bash
   cd ../server
   npm run seed
   ```

4. **Start the development servers**

   **Terminal 1 - Start the backend server:**
   ```bash
   cd server
   npm run dev
   ```
   Server will run on http://localhost:4000

   **Terminal 2 - Start the frontend client:**
   ```bash
   cd client
   npm run dev
   ```
   Client will run on http://localhost:3000

5. **Access the application**
   - Open http://localhost:3000 in your browser
   - Use the seeded admin credentials or create new users

## 📁 Project Structure

### Client (`/client`)
- **Components**: Reusable UI components and business logic
- **UI Library**: Radix UI components with custom styling
- **Pages**: Main application views (Dashboard, Quote Builder, etc.)
- **Styles**: Global CSS and component-specific styling

### Server (`/server`)
- **API Routes**: RESTful endpoints for all operations
- **Database**: SQLite database with migration support
- **Uploads**: File storage for images and documents
- **Authentication**: JWT-based user authentication

## 🔧 Development

### Available Scripts

**Client:**
- `npm run dev` - Start development server
- `npm run build` - Build for production

**Server:**
- `npm run dev` - Start with auto-reload
- `npm start` - Start production server
- `npm run seed` - Initialize database with sample data

### Environment Variables

**Server Environment Variables:**
- `PORT` - Server port (default: 4000)
- `TOKEN_SECRET` - JWT secret key (default: 'dev-secret-change-me')

## 📊 Database Schema

The system uses SQLite with the following main tables:
- **users** - User accounts and authentication
- **categories** - Product categories with base pricing
- **options** - Product options and modifiers
- **templates** - Quote templates and branding
- **quotes** - Quote data and status

## 🔐 Authentication

The system supports two user roles:
- **Admin**: Full access to all features including product/template management
- **Sales**: Limited to quote creation and viewing

Default admin credentials (change in production):
- Email: `admin@example.com`
- Password: `admin123`

## 📄 API Documentation

The server provides RESTful APIs for:
- Authentication (`/api/auth/*`)
- Product categories (`/api/categories/*`)
- Quote templates (`/api/templates/*`)
- Quotes (`/api/quotes/*`)
- File uploads (`/api/uploads`)

See individual README files in `/client` and `/server` directories for detailed API documentation.

## 🚀 Deployment

### Production Build

1. **Build the client:**
   ```bash
   cd client
   npm run build
   ```

2. **Start the server:**
   ```bash
   cd server
   npm start
   ```

### Environment Setup

For production deployment:
1. Set secure `TOKEN_SECRET` environment variable
2. Configure proper database backup strategy
3. Set up file storage for uploads
4. Configure reverse proxy (nginx) if needed

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Check the individual README files in `/client` and `/server`
- Review the API documentation
- Open an issue for bugs or feature requests

---

**Note**: This is a development version. Ensure proper security measures and environment configuration before deploying to production.

