// For testing purposes, you can temporarily modify the AuthService 
// to use mock data instead of HTTP calls until your backend is ready

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { User, LoginRequest } from '../models/user.model';
import { MockDataService } from './mock-data.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject: BehaviorSubject<User | null>;
  public currentUser: Observable<User | null>;

  constructor(private mockDataService: MockDataService) {
    const storedUser = localStorage.getItem('currentUser');
    this.currentUserSubject = new BehaviorSubject<User | null>(
      storedUser ? JSON.parse(storedUser) : null
    );
    this.currentUser = this.currentUserSubject.asObservable();
  }

  public get currentUserValue(): User | null {
    return this.currentUserSubject.value;
  }

  login(loginRequest: LoginRequest): Observable<User> {
    // For demo purposes, use mock data service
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