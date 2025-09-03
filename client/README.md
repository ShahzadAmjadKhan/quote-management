
  # QuotePro Client - Frontend Application

A modern React-based frontend for the QuotePro quotation management system, built with TypeScript, Vite, and Radix UI components.

## 🎯 Overview

The QuotePro client is a responsive web application that provides an intuitive interface for creating, managing, and tracking business quotations. It features role-based access control, real-time updates, and a modern design system.

## ✨ Features

### Core Functionality
- **Dashboard**: Overview of quotes, templates, and system statistics
- **Quote Builder**: Interactive quote creation with product selection
- **Template Management**: Customize quote templates with company branding
- **Product Management**: Manage product categories and pricing options
- **PDF Export**: Generate professional PDF quotations
- **Photo Upload**: Attach images to quote items

### User Experience
- **Role-based Access**: Different interfaces for Admin and Sales users
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Real-time Updates**: Instant feedback and data synchronization
- **Modern UI**: Clean, professional interface using Radix UI components
- **Form Validation**: Comprehensive form validation with React Hook Form

## 🛠️ Technology Stack

- **React 18** - Modern React with hooks and functional components
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and development server
- **Radix UI** - Accessible, unstyled UI components
- **Tailwind CSS** - Utility-first CSS framework
- **React Hook Form** - Performant forms with easy validation
- **Lucide React** - Beautiful, customizable icons

## 🚀 Getting Started

### Prerequisites
- Node.js 18 or higher
- npm or yarn package manager

### Installation

1. **Navigate to the client directory:**
   ```bash
   cd client
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   The application will be available at http://localhost:3000

### Development Commands

```bash
# Start development server with hot reload
npm run dev

# Build for production
npm run build

# Preview production build locally
npm run preview
```

## 📁 Project Structure

```
client/
├── src/
│   ├── components/          # React components
│   │   ├── ui/             # Reusable UI components (Radix UI)
│   │   ├── Dashboard.tsx   # Main dashboard component
│   │   ├── QuotationBuilder.tsx  # Quote creation interface
│   │   ├── TemplateManager.tsx   # Template management
│   │   ├── ProductManager.tsx    # Product management
│   │   └── ProductSelector.tsx   # Product selection component
│   ├── styles/             # Global styles and CSS
│   ├── guidelines/         # Development guidelines
│   ├── App.tsx            # Main application component
│   ├── main.tsx           # Application entry point
│   └── index.css          # Global CSS imports
├── public/                # Static assets
├── package.json          # Dependencies and scripts
├── vite.config.ts        # Vite configuration
└── README.md            # This file
```

## 🎨 Component Architecture

### Main Components

- **App.tsx**: Root component with routing, authentication, and layout
- **Dashboard**: Overview page with statistics and recent quotes
- **QuotationBuilder**: Interactive quote creation with product selection
- **TemplateManager**: Template creation and customization (Admin only)
- **ProductManager**: Product category and option management (Admin only)

### UI Components

The application uses a comprehensive set of Radix UI components:
- Form controls (Input, Select, Checkbox, etc.)
- Layout components (Card, Tabs, Accordion, etc.)
- Feedback components (Alert, Toast, Progress, etc.)
- Navigation components (Dialog, Dropdown, etc.)

## 🔐 Authentication & Authorization

### User Roles
- **Admin**: Full access to all features including product/template management
- **Sales**: Limited to quote creation and viewing

### Authentication Flow
1. Users log in with email/password
2. JWT token is stored in localStorage
3. Role-based UI rendering and API access
4. Automatic logout on token expiration

## 🎯 Key Features

### Quote Builder
- Interactive product selection with real-time pricing
- Photo upload for quote items
- Template selection and customization
- Automatic calculations and totals
- Save as draft or send to client

### Dashboard
- Quote statistics and analytics
- Recent quotes overview
- Quick actions and shortcuts
- System status and notifications

### Template Management (Admin)
- Create and customize quote templates
- Company branding and logo upload
- Terms and conditions management
- Template duplication and versioning

### Product Management (Admin)
- Product category creation and management
- Pricing options and modifiers
- Product activation/deactivation
- Bulk operations and imports

## 🎨 Styling & Theming

The application uses Tailwind CSS with a custom design system:

- **Colors**: Professional color palette with dark/light mode support
- **Typography**: Consistent font hierarchy and spacing
- **Components**: Styled Radix UI components with custom variants
- **Responsive**: Mobile-first responsive design

## 🔧 Configuration

### Vite Configuration
The `vite.config.ts` file includes:
- React plugin with SWC for fast compilation
- Path aliases for clean imports
- Build optimization settings
- Development server configuration

### Environment Variables
```bash
# Development server port (default: 3000)
VITE_PORT=3000

# API base URL (default: http://localhost:4000)
VITE_API_URL=http://localhost:4000
```

## 📱 Responsive Design

The application is fully responsive with breakpoints:
- **Mobile**: < 768px
- **Tablet**: 768px - 1024px
- **Desktop**: > 1024px

## 🧪 Development Guidelines

### Code Style
- Use TypeScript for all components
- Follow React best practices and hooks patterns
- Use functional components with hooks
- Implement proper error boundaries
- Write accessible components

### Component Guidelines
- Keep components small and focused
- Use proper prop types and interfaces
- Implement loading and error states
- Follow the established naming conventions

## 🚀 Building for Production

1. **Build the application:**
   ```bash
   npm run build
   ```

2. **The build output will be in the `build/` directory**

3. **Serve the built files:**
   ```bash
   # Using a simple HTTP server
   npx serve build
   
   # Or deploy to your preferred hosting platform
   ```

## 🔗 Integration

The client integrates with the QuotePro server API:
- **Base URL**: http://localhost:4000 (development)
- **Authentication**: JWT token-based
- **API Endpoints**: RESTful API for all operations
- **File Uploads**: Multipart form data for images

## 🐛 Troubleshooting

### Common Issues

1. **Port already in use:**
   ```bash
   # Kill process on port 3000
   npx kill-port 3000
   ```

2. **Build errors:**
   ```bash
   # Clear node_modules and reinstall
   rm -rf node_modules package-lock.json
   npm install
   ```

3. **TypeScript errors:**
   - Ensure all dependencies are properly installed
   - Check for missing type definitions

## 📚 Additional Resources

- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)
- [Radix UI Documentation](https://www.radix-ui.com/)
- [Tailwind CSS Documentation](https://tailwindcss.com/)

## 🤝 Contributing

1. Follow the established code style and patterns
2. Write TypeScript for all new components
3. Test your changes thoroughly
4. Update documentation as needed
5. Submit pull requests with clear descriptions

---

For server-side documentation, see the `/server/README.md` file.
  