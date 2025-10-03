import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { map, switchMap, catchError } from 'rxjs/operators';
import { Account, AccountRequest } from '../models/account.model';
import { MockDataService } from './mock-data.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AccountService {
  private apiUrl = `${environment.apiUrl}/accounts`;
  private customersApiUrl = `${environment.apiUrl}/customers`;
  
  // Toggle this flag to switch between mock and real API
  private useMockData = false; // Set to false to use real backend API

  constructor(
    private http: HttpClient,
    private mockDataService: MockDataService
  ) { }

  getAllAccounts(): Observable<Account[]> {
    if (this.useMockData) {
      return this.mockDataService.getAccounts();
    }
    
    // Get all customers first, then get accounts for each customer
    return this.http.get<any[]>(this.customersApiUrl).pipe(
      switchMap(customers => {
        if (customers.length === 0) {
          return of([]);
        }
        const accountRequests = customers.map(customer => 
          this.getAccountsByCustomer(customer.id).pipe(
            catchError(() => of([])) // Handle errors gracefully
          )
        );
        return forkJoin(accountRequests).pipe(
          map(accountArrays => accountArrays.flat())
        );
      }),
      catchError(error => {
        console.error('Error loading accounts:', error);
        return of([]);
      })
    );
  }

  getAccountsByCustomer(customerId: number): Observable<Account[]> {
    if (this.useMockData) {
      return this.mockDataService.getAccountsByCustomer(customerId);
    }
    
    return this.http.get<Account[]>(`${this.apiUrl}/customer/${customerId}`);
  }

  getAccount(id: number): Observable<Account> {
    if (this.useMockData) {
      // For mock data, just return a placeholder - this method is rarely used
      return this.mockDataService.getAccounts().pipe(
        map(accounts => accounts.find(a => a.id === id) || accounts[0])
      );
    }
    return this.http.get<Account>(`${this.apiUrl}/${id}`);
  }

  createAccount(account: AccountRequest): Observable<Account> {
    if (this.useMockData) {
      // For mock data, just return a mock success response
      const newAccount: Account = {
        id: Math.floor(Math.random() * 1000) + 100,
        customerId: account.customerId,
        accountType: account.accountType,
        balance: account.initialBalance
      };
      return of(newAccount);
    }
    return this.http.post<Account>(this.apiUrl, account);
  }

  updateAccount(id: number, account: AccountRequest): Observable<Account> {
    if (this.useMockData) {
      // For mock data, just return a mock success response
      const updatedAccount: Account = {
        id: id,
        customerId: account.customerId,
        accountType: account.accountType,
        balance: account.initialBalance
      };
      return of(updatedAccount);
    }
    return this.http.put<Account>(`${this.apiUrl}/${id}`, account);
  }

  deleteAccount(id: number): Observable<void> {
    if (this.useMockData) {
      // For mock data, just return a mock success response
      return of(undefined);
    }
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
