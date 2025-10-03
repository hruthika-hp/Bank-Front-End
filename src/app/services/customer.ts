import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { Customer, CustomerRequest } from '../models/customer.model';
import { MockDataService } from './mock-data.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private apiUrl = `${environment.apiUrl}/customers`;
  
  // Toggle this flag to switch between mock and real API
  private useMockData = false; // Set to false to use real backend API

  constructor(
    private http: HttpClient,
    private mockDataService: MockDataService
  ) { }

  getAllCustomers(): Observable<Customer[]> {
    if (this.useMockData) {
      return this.mockDataService.getCustomers();
    }
    return this.http.get<Customer[]>(this.apiUrl);
  }

  getCustomer(id: number): Observable<Customer> {
    if (this.useMockData) {
      return this.mockDataService.getCustomers().pipe(
        map(customers => customers.find(c => c.id === id) || customers[0])
      );
    }
    return this.http.get<Customer>(`${this.apiUrl}/${id}`);
  }

  createCustomer(customer: CustomerRequest): Observable<Customer> {
    if (this.useMockData) {
      const newCustomer: Customer = {
        id: Math.floor(Math.random() * 1000) + 100,
        name: customer.name,
        email: customer.email,
        phone: customer.phone
      };
      return of(newCustomer);
    }
    return this.http.post<Customer>(this.apiUrl, customer);
  }

  updateCustomer(id: number, customer: CustomerRequest): Observable<Customer> {
    if (this.useMockData) {
      const updatedCustomer: Customer = {
        id: id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone
      };
      return of(updatedCustomer);
    }
    return this.http.put<Customer>(`${this.apiUrl}/${id}`, customer);
  }

  deleteCustomer(id: number): Observable<void> {
    if (this.useMockData) {
      return of(undefined);
    }
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
