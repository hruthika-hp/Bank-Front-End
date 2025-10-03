import { Injectable } from '@angular/core';
import { Observable, of, delay, throwError } from 'rxjs';
import { User } from '../models/user.model';
import { Customer } from '../models/customer.model';
import { Account } from '../models/account.model';
import { Transaction } from '../models/transaction.model';

@Injectable({
  providedIn: 'root'
})
export class MockDataService {
  private users: User[] = [
    { id: 1, username: 'admin', role: 'admin' },
    { id: 2, username: 'John Doe', role: 'user', customerId: 1 },
    { id: 3, username: 'Alice Smith', role: 'user', customerId: 2 },
    { id: 4, username: 'Bob Johnson', role: 'user', customerId: 3 }
  ];

  private customers: Customer[] = [
    { id: 1, name: 'John Doe', email: 'john@example.com', phone: '1234567890' },
    { id: 2, name: 'Alice Smith', email: 'alice@example.com', phone: '9876543210' },
    { id: 3, name: 'Bob Johnson', email: 'bob@example.com', phone: '5556667777' }
  ];

  private accounts: Account[] = [
    { id: 1, customerId: 1, customerName: 'John Doe', accountType: 'SAVINGS', balance: 5500.00 },
    { id: 2, customerId: 2, customerName: 'Alice Smith', accountType: 'CURRENT', balance: 3700.00 },
    { id: 3, customerId: 3, customerName: 'Bob Johnson', accountType: 'SAVINGS', balance: 5800.00 },
    { id: 4, customerId: 1, customerName: 'John Doe', accountType: 'CURRENT', balance: 2000.00 }
  ];

  private transactions: Transaction[] = [
    { id: 1, accountId: 1, type: 'DEPOSIT', amount: 5000.00, description: 'Initial deposit', date: '2024-01-01', balance: 5000.00 },
    { id: 2, accountId: 2, type: 'DEPOSIT', amount: 3000.00, description: 'Initial deposit', date: '2024-01-01', balance: 3000.00 },
    { id: 3, accountId: 3, type: 'DEPOSIT', amount: 7000.00, description: 'Initial deposit', date: '2024-01-01', balance: 7000.00 },
    { id: 4, accountId: 1, type: 'WITHDRAW', amount: 1000.00, description: 'ATM withdrawal', date: '2024-01-02', balance: 4000.00 },
    { id: 5, accountId: 2, type: 'WITHDRAW', amount: 500.00, description: 'Online payment', date: '2024-01-02', balance: 2500.00 },
    { id: 6, accountId: 4, type: 'DEPOSIT', amount: 2000.00, description: 'Initial deposit', date: '2024-01-03', balance: 2000.00 },
    { id: 7, accountId: 3, type: 'WITHDRAW', amount: 2000.00, description: 'Transfer', date: '2024-01-03', balance: 5000.00 },
    { id: 8, accountId: 1, type: 'DEPOSIT', amount: 1500.00, description: 'Salary', date: '2024-01-04', balance: 5500.00 },
    { id: 9, accountId: 2, type: 'DEPOSIT', amount: 1200.00, description: 'Bonus', date: '2024-01-04', balance: 3700.00 },
    { id: 10, accountId: 3, type: 'DEPOSIT', amount: 800.00, description: 'Interest', date: '2024-01-05', balance: 5800.00 }
  ];

  // Mock login - matches backend database credentials
  login(username: string, password: string): Observable<User | null> {
    let user: User | null = null;
    
    // Check against backend database credentials
    if (username === 'admin' && password === 'admin123') {
      user = this.users.find(u => u.username === 'admin') || null;
    } else if (username === 'John Doe' && password === 'John123') {
      user = this.users.find(u => u.username === 'John Doe') || null;
    } else if (username === 'Alice Smith' && password === 'Alice123') {
      user = this.users.find(u => u.username === 'Alice Smith') || null;
    } else if (username === 'Bob Johnson' && password === 'Bob123') {
      user = this.users.find(u => u.username === 'Bob Johnson') || null;
    }
    
    if (user) {
      return of(user).pipe(delay(500));
    }
    return throwError(() => new Error('Invalid credentials')).pipe(delay(500));
  }

  // Mock data getters
  getCustomers(): Observable<Customer[]> {
    return of(this.customers).pipe(delay(300));
  }

  getAccounts(): Observable<Account[]> {
    return of(this.accounts).pipe(delay(300));
  }

  getAccountsByCustomer(customerId: number): Observable<Account[]> {
    return of(this.accounts.filter(a => a.customerId === customerId)).pipe(delay(300));
  }

  getTransactions(): Observable<Transaction[]> {
    return of(this.transactions).pipe(delay(300));
  }

  getTransactionsByCustomer(customerId: number): Observable<Transaction[]> {
    const customerAccounts = this.accounts.filter(a => a.customerId === customerId).map(a => a.id);
    return of(this.transactions.filter(t => customerAccounts.includes(t.accountId))).pipe(delay(300));
  }

  getTransactionsByAccount(accountId: number): Observable<Transaction[]> {
    return of(this.transactions.filter(t => t.accountId === accountId)).pipe(delay(300));
  }
}