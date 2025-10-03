# Bank Management System - Angular Frontend

A comprehensive Angular frontend application for managing bank operations including customers, accounts, and transactions with role-based access control.

## 🚀 Features

### Core Functionality
- **Role-based Authentication** - Admin and User roles with different permissions
- **Customer Management** - Add, edit, delete, and view customer records (Admin only)
- **Account Management** - Manage bank accounts with different types (savings, checking, business)
- **Transaction Processing** - View transaction history and perform deposits/withdrawals
- **Responsive Design** - Works on desktop, tablet, and mobile devices

### Technical Features
- **Angular 18+** with standalone components
- **Bootstrap 5** for responsive UI
- **Font Awesome** icons
- **Reactive Forms** with validation
- **HTTP Interceptors** for authentication
- **Route Guards** for authorization
- **TypeScript** for type safety

## 📋 Prerequisites

- Node.js (version 18 or higher)
- Angular CLI (version 18 or higher)
- A running backend API server (Spring Boot recommended)

## 🛠️ Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Update API Configuration**
   
   Update the API endpoints in the service files to match your backend:
   - `src/app/services/auth.ts`
   - `src/app/services/customer.ts`
   - `src/app/services/account.ts`
   - `src/app/services/transaction.ts`

3. **Run the development server**
   ```bash
   ng serve
   ```

4. **Open your browser**
   Navigate to `http://localhost:4200`

## 🔐 Demo Credentials

### Admin User
- **Username:** admin
- **Password:** admin123
- **Access:** Full system access (customers, accounts, transactions)

### Regular Users
- **Username:** user1
- **Password:** user123
- **Access:** Limited to own accounts and transactions

- **Username:** user2
- **Password:** user234
- **Access:** Limited to own accounts and transactions

## 🎯 Usage

### Admin Features
1. **Login** with admin credentials
2. **Manage Customers**
   - View all customers
   - Add new customers
   - Edit customer information
   - Delete customers
3. **Manage Accounts**
   - View all accounts
   - Create new accounts
   - Edit account details
   - Delete accounts
4. **View Transactions**
   - See all system transactions
   - Filter by account or customer

### User Features
1. **Login** with user credentials
2. **View Accounts**
   - See personal accounts only
   - Check account balances
3. **Manage Transactions**
   - View personal transaction history
   - Perform deposits
   - Make withdrawals
   - Add transaction descriptions

## 🏗️ Project Structure

```
src/
├── app/
│   ├── components/
│   │   ├── login/          # Login component
│   │   ├── navbar/         # Navigation component
│   │   ├── customers/      # Customer management (Admin)
│   │   ├── accounts/       # Account management
│   │   └── transactions/   # Transaction management
│   ├── services/
│   │   ├── auth.ts         # Authentication service
│   │   ├── customer.ts     # Customer API service
│   │   ├── account.ts      # Account API service
│   │   └── transaction.ts  # Transaction API service
│   ├── models/
│   │   ├── user.model.ts       # User interfaces
│   │   ├── customer.model.ts   # Customer interfaces
│   │   ├── account.model.ts    # Account interfaces
│   │   └── transaction.model.ts # Transaction interfaces
│   ├── guards/
│   │   └── auth.guard.ts   # Route protection
│   ├── interceptors/
│   │   └── auth.interceptor.ts # HTTP token injection
│   └── app.routes.ts       # Application routing
└── styles.css              # Global styles
```

## 🔧 Configuration

### API Endpoints
Update these base URLs in the service files to match your backend:

```typescript
// Default configuration (update as needed)
private apiUrl = 'http://localhost:8080/api';
```

## 🎨 UI/UX Features

### Design Elements
- **Gradient backgrounds** for modern look
- **Card-based layouts** for content organization
- **Hover effects** for interactive elements
- **Loading spinners** for better UX
- **Toast notifications** for user feedback
- **Modal dialogs** for forms
- **Responsive tables** for data display

## 🚀 Build & Deployment

### Development Build
```bash
ng serve
```

### Production Build
```bash
ng build --prod
```

---

**Happy Banking! 🏦**
