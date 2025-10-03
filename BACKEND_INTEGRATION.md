# Backend Integration Guide

## 🔧 Current Setup Status

The Angular frontend is currently configured to work with **mock data** that matches your backend database structure exactly.

### Database Credentials (from your data.sql)
- **Admin:** `admin/admin123`
- **User1:** `user1/user123` 
- **User2:** `user2/user234`

## 🚀 How to Connect to Your Real Backend

### Step 1: Update AuthService
In `src/app/services/auth.ts`, change the flag:
```typescript
private useMockData = false; // Change from true to false
```

### Step 2: Verify Backend API Endpoints
Make sure your Spring Boot backend has these endpoints:

```typescript
POST /api/auth/login
GET  /api/customers
POST /api/customers
PUT  /api/customers/{id}
DELETE /api/customers/{id}

GET  /api/accounts
GET  /api/accounts/customer/{customerId}
POST /api/accounts
PUT  /api/accounts/{id}
DELETE /api/accounts/{id}

GET  /api/transactions
GET  /api/transactions/customer/{customerId}
GET  /api/transactions/account/{accountId}
POST /api/transactions
```

### Step 3: Update Service URLs (if needed)
If your backend runs on a different port, update these files:
- `src/app/services/auth.ts`
- `src/app/services/customer.ts`
- `src/app/services/account.ts`
- `src/app/services/transaction.ts`

Change the `apiUrl` from `http://localhost:8080/api` to your backend URL.

### Step 4: Enable CORS on Backend
Make sure your Spring Boot backend allows requests from `http://localhost:4200`:

```java
@CrossOrigin(origins = "http://localhost:4200")
```

## 🧪 Testing with Mock Data

Currently enabled for easy testing:
- Uses the exact same credentials as your database
- Mimics the same data structure
- No backend required for frontend development

## 💾 Data Structure Mapping

Your database structure → Angular models:

```sql
-- Your Database
users (username, password, role)
customers (id, name, email, phone)  
accounts (id, customer_id, account_type, balance)
transactions (id, account_id, type, amount, date)
```

```typescript
// Angular Models
User { id, username, role, customerId? }
Customer { id, name, email, phone, address? }
Account { id, customerId, customerName, accountType, balance }
Transaction { id, accountId, type, amount, description?, createdAt, balance? }
```

## 🎯 Ready to Test

You can now login with:
- **admin/admin123** (Full access)
- **user1/user123** (Customer John Doe's accounts)
- **user2/user234** (Customer Alice Smith's accounts)

The frontend will work seamlessly with both mock data and your real backend! 🚀