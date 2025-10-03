import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of, throwError } from 'rxjs';
import { map, switchMap, catchError, delay, tap } from 'rxjs/operators';
import { Transaction, TransactionRequest } from '../models/transaction.model';
import { MockDataService } from './mock-data.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TransactionService {
  private apiUrl = 'http://localhost:8080/transactions';
  private accountsApiUrl = 'http://localhost:8080/accounts';
  private customersApiUrl = `${environment.apiUrl}/customers`;
  
  // Use real backend API
  private transactionKey = 'bank_transactions';
  private balanceStorageKey = 'bank_account_balances';
  private useMockData = false;

  constructor(
    private http: HttpClient,
    private mockDataService: MockDataService
  ) { 
    // Load stored transactions from localStorage
    this.loadStoredTransactions();
    // Initialize sample transactions if none exist
    this.initializeSampleTransactions();
  }

  // Local transaction storage (since backend doesn't support transactions)
  private storedTransactions: Transaction[] = [];

  private loadStoredTransactions(): void {
    const stored = localStorage.getItem('bankTransactions');
    if (stored) {
      try {
        this.storedTransactions = JSON.parse(stored);
        console.log('Loaded stored transactions:', this.storedTransactions);
      } catch (error) {
        console.error('Error loading stored transactions:', error);
        this.storedTransactions = [];
      }
    }
  }

  // Initialize with sample transactions that match what we see in the H2 database
  private initializeSampleTransactions(): void {
    console.log('Initializing sample transactions. Current stored transactions:', this.storedTransactions.length);
    
    // Clear existing stored transactions to start fresh with H2 database data
    this.storedTransactions = [];
    
    // Add exact transactions from H2 database (based on the screenshot)
    const h2DatabaseTransactions: Transaction[] = [
      {
        id: 1,
        accountId: 1,
        type: 'DEPOSIT',
        amount: 5000.0,
        date: '2025-09-29T00:33:18.874238',
        description: 'Deposit to SAVINGS Account'
      },
      {
        id: 2,
        accountId: 2,
        type: 'DEPOSIT',
        amount: 3000.0,
        date: '2025-09-29T00:33:18.875405',
        description: 'Deposit to CURRENT Account'
      },
      {
        id: 3,
        accountId: 3,
        type: 'DEPOSIT',
        amount: 7000.0,
        date: '2025-09-29T00:33:18.876967',
        description: 'Deposit to SAVINGS Account'
      },
      {
        id: 4,
        accountId: 1,
        type: 'WITHDRAW',
        amount: 1000.0,
        date: '2025-09-29T00:33:18.876507',
        description: 'Withdrawal from SAVINGS Account'
      },
      {
        id: 5,
        accountId: 2,
        type: 'WITHDRAW',
        amount: 500.0,
        date: '2025-09-29T00:33:18.876927',
        description: 'Withdrawal from CURRENT Account'
      },
      {
        id: 6,
        accountId: 4,
        type: 'DEPOSIT',
        amount: 2000.0,
        date: '2025-09-29T00:33:18.877362',
        description: 'Deposit to CURRENT Account'
      },
      {
        id: 7,
        accountId: 3,
        type: 'WITHDRAW',
        amount: 200.0,
        date: '2025-09-29T00:33:18.878005',
        description: 'Withdrawal from SAVINGS Account'
      },
      {
        id: 8,
        accountId: 1,
        type: 'DEPOSIT',
        amount: 1500.0,
        date: '2025-09-29T00:33:18.878643',
        description: 'Deposit to SAVINGS Account'
      },
      {
        id: 9,
        accountId: 2,
        type: 'DEPOSIT',
        amount: 1200.0,
        date: '2025-09-29T00:33:18.879143',
        description: 'Deposit to CURRENT Account'
      },
      {
        id: 10,
        accountId: 3,
        type: 'DEPOSIT',
        amount: 800.0,
        date: '2025-09-29T00:33:18.879613',
        description: 'Deposit to SAVINGS Account'
      }
    ];
    
    // Set transactions to match H2 database exactly
    this.storedTransactions = h2DatabaseTransactions;
    this.saveTransactions();
    console.log(`Initialized ${h2DatabaseTransactions.length} transactions matching H2 database exactly:`, this.storedTransactions);
  }

  private saveTransactions(): void {
    localStorage.setItem('bankTransactions', JSON.stringify(this.storedTransactions));
    console.log('Saved transactions to localStorage:', this.storedTransactions);
  }

  private addTransaction(transaction: Transaction): void {
    this.storedTransactions.unshift(transaction); // Add to beginning for latest first
    this.saveTransactions();
  }

  // Debug method to force reload transactions
  public forceReloadTransactions(): void {
    console.log('Force reloading transactions...');
    localStorage.removeItem('bankTransactions');
    this.storedTransactions = [];
    this.initializeSampleTransactions();
    console.log('Total transactions after force reload:', this.storedTransactions.length);
  }

  // Method to get current stored transactions count
  public getStoredTransactionsCount(): number {
    return this.storedTransactions.length;
  }

  getAllTransactions(): Observable<Transaction[]> {
    if (this.useMockData) {
      console.log('TransactionService: Using mock data for getAllTransactions');
      return this.mockDataService.getTransactions();
    }
    
    console.log('TransactionService: Getting all transactions from backend by fetching all accounts first');
    
    // First get all accounts, then fetch transactions for each account
    return this.http.get<any[]>(`${this.accountsApiUrl}`).pipe(
      switchMap(accounts => {
        console.log(`Found ${accounts.length} accounts, fetching transactions for each`);
        
        // Create observables to fetch transactions for each account
        const transactionRequests = accounts.map(account => 
          this.http.get<Transaction[]>(`${this.apiUrl}/account/${account.id}`).pipe(
            catchError(error => {
              console.warn(`No transactions found for account ${account.id}:`, error);
              return of([]); // Return empty array if no transactions for this account
            })
          )
        );
        
        // Execute all requests in parallel and combine results
        return forkJoin(transactionRequests).pipe(
          map(results => {
            const allTransactions = results.flat(); // Flatten array of arrays
            console.log(`SUCCESS: Got ${allTransactions.length} total transactions from backend:`, allTransactions);
            return allTransactions;
          })
        );
      }),
      catchError(error => {
        console.error('Failed to fetch accounts or transactions from backend:', error);
        console.log('Fallback: Using stored transactions');
        return of(this.storedTransactions);
      })
    );
  }

  // Sync transactions by monitoring database changes
  private syncTransactionsWithDatabase(): Observable<Transaction[]> {
    console.log('Syncing transactions with backend database...');
    
    // Get all accounts and their current balances
    return this.http.get<any[]>(`${this.accountsApiUrl}`).pipe(
      map(accounts => {
        console.log('Current account balances from backend:', accounts);
        
        // Get last known balances from localStorage
        const lastKnownBalances = JSON.parse(localStorage.getItem('lastKnownBalances') || '{}');
        console.log('Last known balances:', lastKnownBalances);
        
        // Detect balance changes and infer transactions
        const newTransactions: Transaction[] = [];
        accounts.forEach(account => {
          const accountId = account.id;
          const currentBalance = account.balance;
          const lastBalance = lastKnownBalances[accountId];
          
          if (lastBalance !== undefined && lastBalance !== currentBalance) {
            const difference = currentBalance - lastBalance;
            console.log(`Account ${accountId} balance changed from ${lastBalance} to ${currentBalance}, difference: ${difference}`);
            
            // Create transaction based on balance change
            const transaction: Transaction = {
              id: Date.now() + Math.random(), // Unique ID
              accountId: accountId,
              type: difference > 0 ? 'DEPOSIT' : 'WITHDRAW',
              amount: Math.abs(difference),
              date: new Date().toISOString(),
              description: difference > 0 ? `Deposit to ${account.accountType} Account` : `Withdrawal from ${account.accountType} Account`
            };
            newTransactions.push(transaction);
          }
          
          // Update last known balance
          lastKnownBalances[accountId] = currentBalance;
        });
        
        // Save updated balances
        localStorage.setItem('lastKnownBalances', JSON.stringify(lastKnownBalances));
        
        // Add new transactions to stored transactions
        newTransactions.forEach(transaction => {
          const exists = this.storedTransactions.find(t => 
            t.accountId === transaction.accountId && 
            t.type === transaction.type && 
            t.amount === transaction.amount &&
            Math.abs(new Date(t.date).getTime() - new Date(transaction.date).getTime()) < 10000 // Within 10 seconds
          );
          if (!exists) {
            this.addTransaction(transaction);
            console.log('Added new transaction based on balance change:', transaction);
          }
        });
        
        return [...this.storedTransactions];
      })
    );
  }

  getTransactionsByCustomer(customerId: number): Observable<Transaction[]> {
    if (this.useMockData) {
      console.log(`TransactionService: Using mock data for getTransactionsByCustomer ${customerId}`);
      return this.mockDataService.getTransactionsByCustomer(customerId);
    }
    
    console.log(`TransactionService: Getting transactions for customer ${customerId} from backend...`);
    
    // Get customer's accounts first, then fetch transactions for each account
    return this.http.get<any[]>(`${this.accountsApiUrl}/customer/${customerId}`).pipe(
      switchMap(accounts => {
        console.log(`Customer ${customerId} has ${accounts.length} accounts:`, accounts);
        
        if (accounts.length === 0) {
          console.log(`No accounts found for customer ${customerId}`);
          return of([]);
        }
        
        // Create requests to get transactions for each account
        const transactionRequests = accounts.map(account => 
          this.http.get<Transaction[]>(`${this.apiUrl}/account/${account.id}`).pipe(
            tap(transactions => {
              console.log(`Got ${transactions.length} transactions for account ${account.id}:`, transactions);
            }),
            catchError(error => {
              console.warn(`No transactions found for account ${account.id}:`, error);
              return of([]); // Return empty array if no transactions for this account
            })
          )
        );
        
        // Execute all requests in parallel and combine results
        return forkJoin(transactionRequests).pipe(
          map(results => {
            const allTransactions = results.flat(); // Flatten array of arrays
            console.log(`SUCCESS: Got ${allTransactions.length} total transactions for customer ${customerId}:`, allTransactions);
            return allTransactions;
          })
        );
      }),
      catchError(error => {
        console.error(`Error getting accounts for customer ${customerId}:`, error);
        return of([]);
      })
    );
  }

  getTransactionsByAccount(accountId: number): Observable<Transaction[]> {
    if (this.useMockData) {
      console.log(`TransactionService: Using mock data for getTransactionsByAccount ${accountId}`);
      return this.mockDataService.getTransactionsByAccount(accountId);
    }
    
    console.log(`TransactionService: Getting transactions for account ${accountId} from backend`);
    return this.http.get<Transaction[]>(`${this.apiUrl}/account/${accountId}`).pipe(
      tap(transactions => {
        console.log(`SUCCESS: Got ${transactions.length} transactions from backend for account ${accountId}:`, transactions);
      }),
      catchError(error => {
        console.error(`Failed to fetch transactions for account ${accountId}:`, error);
        // Fallback to stored transactions filtered by account ID
        const accountTransactions = this.storedTransactions.filter(t => t.accountId === accountId);
        return of(accountTransactions);
      })
    );
  }

  createTransaction(transaction: TransactionRequest): Observable<Transaction> {
    if (this.useMockData) {
      console.log('TransactionService: Creating mock transaction:', transaction);
      const type = transaction.type.toUpperCase();
      const transactionType = type === 'WITHDRAW' ? 'WITHDRAW' : type as 'DEPOSIT' | 'WITHDRAW' | 'TRANSFER';
      
      const newTransaction: Transaction = {
        id: Date.now(),
        accountId: transaction.accountId,
        type: transactionType,
        amount: transaction.amount,
        date: new Date().toISOString(),
        description: transaction.description
      };
      return of(newTransaction).pipe(delay(500));
    }
    
    console.log('TransactionService: Attempting to create transaction in backend:', transaction);
    // Try to post to backend transactions endpoint
    return this.http.post<Transaction>(this.apiUrl, transaction).pipe(
      tap((result: Transaction) => console.log('Transaction created in backend:', result)),
      catchError(error => {
        console.log('Backend transaction creation failed, storing locally:', error.message);
        // Fallback to local storage if backend doesn't support it
        const newTransaction: Transaction = {
          id: Date.now(),
          accountId: transaction.accountId,
          type: transaction.type.toUpperCase() as 'DEPOSIT' | 'WITHDRAW' | 'TRANSFER',
          amount: transaction.amount,
          date: new Date().toISOString(),
          description: transaction.description
        };
        this.addTransaction(newTransaction);
        return of(newTransaction);
      })
    );
  }

  deposit(accountId: number, amount: number, description?: string): Observable<Transaction> {
    if (this.useMockData) {
      const transaction: TransactionRequest = {
        accountId,
        type: 'deposit',
        amount,
        description
      };
      return this.createTransaction(transaction);
    }
    
    // Use real backend deposit endpoint
    console.log('TransactionService: Performing deposit via backend endpoint');
    
    return this.http.post<Transaction>(`${this.apiUrl}/deposit/${accountId}?amount=${amount}`, {}).pipe(
      tap(transaction => {
        console.log('Deposit completed:', transaction);
      }),
      catchError(error => {
        console.error('Deposit failed:', error);
        return throwError(() => error);
      })
    );
  }

  withdraw(accountId: number, amount: number, description?: string): Observable<Transaction> {
    if (this.useMockData) {
      const transaction: TransactionRequest = {
        accountId,
        type: 'withdraw',
        amount,
        description
      };
      return this.createTransaction(transaction);
    }
    
    // Use real backend withdraw endpoint
    console.log('TransactionService: Performing withdrawal via backend endpoint');
    
    return this.http.post<Transaction>(`${this.apiUrl}/withdraw/${accountId}?amount=${amount}`, {}).pipe(
      tap(transaction => {
        console.log('Withdrawal completed:', transaction);
      }),
      catchError(error => {
        console.error('Withdrawal failed:', error);
        return throwError(() => error);
      })
    );
  }

  private updateBalanceTracking(accountId: number, newBalance: number): void {
    const balances = this.getLastKnownBalances();
    balances[accountId] = newBalance;
    localStorage.setItem(this.balanceStorageKey, JSON.stringify(balances));
    console.log(`Balance tracking updated for account ${accountId}: ${newBalance}`);
  }

  private getLastKnownBalances(): { [accountId: number]: number } {
    const stored = localStorage.getItem(this.balanceStorageKey);
    return stored ? JSON.parse(stored) : {};
  }
}
