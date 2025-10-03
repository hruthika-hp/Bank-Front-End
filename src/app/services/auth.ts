import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map, switchMap, catchError } from 'rxjs/operators';
import { User, LoginRequest, LoginResponse } from '../models/user.model';
import { MockDataService } from './mock-data.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;
  private currentUserSubject: BehaviorSubject<User | null>;
  public currentUser: Observable<User | null>;
  
  // Toggle this flag to switch between mock and real API
  private useMockData = false; // Set to false to use real backend API

  constructor(
    private http: HttpClient, 
    private mockDataService: MockDataService
  ) {
    const storedUser = localStorage.getItem('currentUser');
    this.currentUserSubject = new BehaviorSubject<User | null>(
      storedUser ? JSON.parse(storedUser) : null
    );
    this.currentUser = this.currentUserSubject.asObservable();
  }

  public get currentUserValue(): User | null {
    return this.currentUserSubject.value;
  }

  // Method to update current user (for customer ID enrichment)
  public updateCurrentUser(user: User): void {
    localStorage.setItem('currentUser', JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  login(loginRequest: LoginRequest): Observable<User> {
    if (this.useMockData) {
      // Use mock data for demo
      return new Observable(observer => {
        this.mockDataService.login(loginRequest.username, loginRequest.password).subscribe({
          next: (user) => {
            if (user) {
              // Store user details and mock token in local storage
              localStorage.setItem('currentUser', JSON.stringify(user));
              localStorage.setItem('token', 'mock-jwt-token-' + user.id);
              this.currentUserSubject.next(user);
              observer.next(user);
              observer.complete();
            }
          },
          error: (error) => {
            observer.error(error);
          }
        });
      });
    } else {
      // Use real HTTP API
      return this.http.post<User>(`${this.apiUrl}/login`, loginRequest)
        .pipe(
          switchMap(user => {
            console.log('Backend login successful for user:', user);
            
            // For regular users, we need to get their customerId by matching with customer records
            if (user.role === 'USER' || user.role === 'user') {
              console.log('Processing USER login, fetching customers to find customerId...');
              return this.http.get<any[]>(`${environment.apiUrl}/customers`).pipe(
                map(customers => {
                  console.log('All customers:', customers);
                  console.log('Looking for customer with name:', user.username);
                  
                  // First try exact name match
                  let customer = customers.find(c => c.name === user.username);
                  
                  // If not found, try manual mapping for known users
                  if (!customer) {
                    console.log('No exact match found, trying manual mapping...');
                    const userCustomerMap: {[key: string]: number} = {
                      'John Doe': 1,      // User John Doe maps to Customer ID 1
                      'Alice Smith': 2,   // User Alice Smith maps to Customer ID 2  
                      'Bob Johnson': 3,   // User Bob Johnson maps to Customer ID 3
                      'Asha': 4,         // User Asha maps to Customer ID 4
                      'Pavana': 5,       // User Pavana maps to Customer ID 5
                      'Hruthika': 6      // User Hruthika maps to Customer ID 6
                    };
                    
                    const customerId = userCustomerMap[user.username];
                    if (customerId) {
                      customer = customers.find(c => c.id === customerId);
                      console.log('Found via manual mapping:', customer);
                    }
                  }
                  
                  console.log('Found matching customer:', customer);
                  const enrichedUser = {
                    ...user,
                    customerId: customer?.id || undefined
                  };
                  console.log('Regular user login - enriched with customerId:', enrichedUser);
                  localStorage.setItem('currentUser', JSON.stringify(enrichedUser));
                  localStorage.setItem('token', 'backend-token-' + enrichedUser.id);
                  this.currentUserSubject.next(enrichedUser);
                  return enrichedUser;
                }),
                catchError((customerError: any) => {
                  console.warn('Failed to fetch customers for user mapping, proceeding with basic user info:', customerError);
                  // Still allow login but without customerId
                  const basicUser = { ...user, customerId: undefined };
                  localStorage.setItem('currentUser', JSON.stringify(basicUser));
                  localStorage.setItem('token', 'backend-token-' + basicUser.id);
                  this.currentUserSubject.next(basicUser);
                  return of(basicUser);
                })
              );
            } else {
              // Admin users don't need customerId
              console.log('Admin user login:', user);
              localStorage.setItem('currentUser', JSON.stringify(user));
              localStorage.setItem('token', 'backend-token-' + user.id);
              this.currentUserSubject.next(user);
              return of(user);
            }
          }),
          catchError((loginError: any) => {
            console.error('Login failed:', loginError);
            throw loginError;
          })
        );
    }
  }

  logout(): void {
    // Remove user from local storage
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
    this.currentUserSubject.next(null);
  }

  isLoggedIn(): boolean {
    return !!this.currentUserValue;
  }

  isAdmin(): boolean {
    const user = this.currentUserValue;
    return user?.role === 'ADMIN' || user?.role === 'admin';
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }
}
