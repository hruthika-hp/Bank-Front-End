# 🔧 Backend Connection Setup Guide

## Current Status: ✅ CONFIGURED FOR BACKEND

The Angular frontend has been **successfully configured** to connect to your Spring Boot backend!

## 📋 What Was Changed

### ✅ Service Configuration Updated
- **AuthService**: Now uses real backend API (`useMockData = false`)
- **CustomerService**: Now uses real backend API (`useMockData = false`)  
- **AccountService**: Now uses real backend API (`useMockData = false`)
- **TransactionService**: Now uses real backend API (`useMockData = false`)

### ✅ API Endpoints Configured
All services now use proper Spring Boot API endpoints:
```
Authentication: http://localhost:8080/api/auth/login
Customers:      http://localhost:8080/api/customers
Accounts:       http://localhost:8080/api/accounts  
Transactions:   http://localhost:8080/api/transactions
```

## 🚀 Next Steps

### Step 1: Start Your Spring Boot Backend
Make sure your Spring Boot application is running on **port 8080** with these endpoints:

```java
// Authentication
POST /api/auth/login

// Customers  
GET    /api/customers
POST   /api/customers
PUT    /api/customers/{id}
DELETE /api/customers/{id}

// Accounts
GET    /api/accounts
GET    /api/accounts/customer/{customerId}
POST   /api/accounts
PUT    /api/accounts/{id}  
DELETE /api/accounts/{id}

// Transactions
GET    /api/transactions
GET    /api/transactions/customer/{customerId}
GET    /api/transactions/account/{accountId}
POST   /api/transactions
```

### Step 2: Test Backend Connection
1. Open `backend-test.html` in your browser (created in project root)
2. Click "Test Connection" to verify backend is running
3. Test individual API endpoints
4. Try login with your credentials
5. Test creating a customer

### Step 3: Enable CORS (if needed)
Add this to your Spring Boot main application class:

```java
@CrossOrigin(origins = "http://localhost:4200")
@RestController
public class YourController {
    // Your endpoints
}
```

Or configure global CORS:

```java
@Configuration
public class CorsConfig {
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.asList("http://localhost:4200"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", configuration);
        return source;
    }
}
```

## 🔐 Authentication Setup

Your backend should handle these request/response formats:

### Login Request
```json
POST /api/auth/login
{
  "username": "admin",
  "password": "admin123"
}
```

### Login Response
```json
{
  "id": 1,
  "username": "admin", 
  "name": "Administrator",
  "role": "ADMIN",
  "token": "jwt-token-here"
}
```

## 📊 Expected Data Models

### Customer
```json
{
  "id": 1,
  "name": "John Doe",
  "email": "john@example.com", 
  "phone": "1234567890"
}
```

### Account  
```json
{
  "id": 1,
  "customerId": 1,
  "accountType": "SAVINGS",
  "balance": 5000.00
}
```

### Transaction
```json
{
  "id": 1,
  "accountId": 1,
  "amount": 1000.00,
  "type": "DEPOSIT",
  "description": "Initial deposit",
  "date": "2024-01-01T10:00:00"
}
```

## 🎯 Testing Your Setup

1. **Start Backend**: Run your Spring Boot application
2. **Test APIs**: Open `backend-test.html` and run all tests
3. **Start Frontend**: Run `npm start` in this directory
4. **Login**: Use your database credentials (admin/admin123)
5. **Create Data**: Try adding customers, accounts, transactions

## ❗ Common Issues & Solutions

### Issue: CORS Errors
**Solution**: Add CORS configuration to your Spring Boot app (see Step 3 above)

### Issue: 404 Not Found
**Solution**: Verify your Spring Boot endpoints match the expected paths

### Issue: Authentication Failed  
**Solution**: Check your login endpoint returns the expected JSON format

### Issue: Connection Refused
**Solution**: Make sure Spring Boot is running on port 8080

## 📞 Need Help?

If you encounter issues:
1. Check browser console for errors
2. Check Spring Boot logs
3. Use the `backend-test.html` file to debug
4. Verify your database has the test data

## ✨ You're Ready!

Your frontend is now properly configured to work with your Spring Boot backend. Just start both applications and everything should work perfectly! 🎉