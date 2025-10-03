import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CustomerService } from '../../services/customer';
import { AccountService } from '../../services/account';
import { Customer, CustomerRequest } from '../../models/customer.model';
import { AuthService } from '../../services/auth';


@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './customers.html',
  styleUrl: './customers.css'
})
export class CustomersComponent implements OnInit {
  customers: Customer[] = [];
  loading = false;
  showAddModal = false;
  showEditModal = false;
  showViewModal = false;
  selectedCustomer: Customer | null = null;
  customerForm!: FormGroup;
  error = '';
  success = '';

  constructor(
    private customerService: CustomerService,
    private accountService: AccountService,
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log('CustomersComponent initialized');
    this.initForm();
    
    // Check if user has admin access
    if (this.authService.isAdmin()) {
      console.log('User has admin access, loading customers');
      this.loadCustomers();
    } else {
      console.log('User does not have admin access');
    }
  }

  hasAdminAccess(): boolean {
    const user = this.authService.currentUserValue;
    console.log('Current user:', user);
    console.log('User role:', user?.role);
    const isAdmin = this.authService.isAdmin();
    console.log('hasAdminAccess:', isAdmin);
    return isAdmin;
  }

  navigateHome(): void {
    this.router.navigate(['/']);
  }

  initForm(): void {
    this.customerForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]]
    });
  }

  loadCustomers(): void {
    console.log('Loading customers...');
    this.loading = true;
    this.customerService.getAllCustomers().subscribe({
      next: (customers) => {
        console.log('Customers loaded:', customers);
        this.customers = customers;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading customers:', error);
        this.error = 'Failed to load customers';
        this.loading = false;
      }
    });
  }

  // Add Customer
  openAddModal(): void {
    console.log('openAddModal called');
    this.customerForm.reset();
    this.showAddModal = true;
    this.error = '';
    this.success = '';
    console.log('showAddModal set to:', this.showAddModal);
  }

  closeAddModal(): void {
    this.showAddModal = false;
    this.customerForm.reset();
  }

  onAddCustomer(): void {
    if (this.customerForm.valid) {
      const customerData: CustomerRequest = this.customerForm.value;
      
      this.customerService.createCustomer(customerData).subscribe({
        next: () => {
          this.success = 'Customer added successfully!';
          this.closeAddModal();
          this.loadCustomers();
          setTimeout(() => this.success = '', 3000);
        },
        error: (error) => {
          this.error = error.error?.message || 'Failed to add customer';
        }
      });
    }
  }

  // Edit Customer
  openEditModal(customer: Customer): void {
    this.selectedCustomer = customer;
    this.customerForm.patchValue({
      name: customer.name,
      email: customer.email,
      phone: customer.phone
    });
    this.showEditModal = true;
    this.error = '';
    this.success = '';
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.selectedCustomer = null;
    this.customerForm.reset();
  }

  onEditCustomer(): void {
    if (this.customerForm.valid && this.selectedCustomer) {
      const customerData: CustomerRequest = this.customerForm.value;
      
      this.customerService.updateCustomer(this.selectedCustomer.id, customerData).subscribe({
        next: () => {
          this.success = 'Customer updated successfully!';
          this.closeEditModal();
          this.loadCustomers();
          setTimeout(() => this.success = '', 3000);
        },
        error: (error) => {
          this.error = error.error?.message || 'Failed to update customer';
        }
      });
    }
  }

  // Delete Customer
  onDeleteCustomer(customer: Customer): void {
    // First check if customer has accounts
    this.accountService.getAccountsByCustomer(customer.id).subscribe({
      next: (accounts) => {
        if (accounts && accounts.length > 0) {
          // Customer has accounts - show detailed warning
          const accountTypes = accounts.map(acc => acc.accountType).join(', ');
          const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
          
          const message = `Cannot delete customer "${customer.name}" because they have ${accounts.length} active account(s):\n\n` +
                         `Account Types: ${accountTypes}\n` +
                         `Total Balance: $${totalBalance.toFixed(2)}\n\n` +
                         `Please delete all accounts first, or transfer the balances to other accounts.`;
          
          alert(message);
          this.error = `Customer "${customer.name}" has ${accounts.length} active account(s). Please delete accounts first.`;
          setTimeout(() => this.error = '', 5000);
          return;
        }
        
        // No accounts - safe to delete
        const confirmed = confirm(`Are you sure you want to delete customer "${customer.name}"?\n\nThis action cannot be undone.`);
        
        if (confirmed) {
          this.performDelete(customer);
        }
      },
      error: (error) => {
        console.error('Error checking accounts:', error);
        // If we can't check accounts, still allow deletion attempt with warning
        const confirmed = confirm(`Are you sure you want to delete customer "${customer.name}"?\n\nWarning: Unable to verify if customer has accounts. This action cannot be undone.`);
        
        if (confirmed) {
          this.performDelete(customer);
        }
      }
    });
  }

  private performDelete(customer: Customer): void {
    this.loading = true;
    this.customerService.deleteCustomer(customer.id).subscribe({
      next: () => {
        this.success = `Customer "${customer.name}" deleted successfully!`;
        this.loadCustomers();
        this.loading = false;
        setTimeout(() => this.success = '', 3000);
      },
      error: (error) => {
        this.loading = false;
        console.error('Delete error:', error);
        
        // Handle different types of errors
        if (error.status === 409 || error.error?.includes('constraint') || error.error?.includes('foreign key') || error.error?.includes('Referential integrity')) {
          this.error = `Cannot delete customer "${customer.name}" - they have existing accounts or transactions. Please delete all associated accounts first.`;
        } else if (error.status === 404) {
          this.error = 'Customer not found. It may have been already deleted.';
          // Reload customers to reflect current state
          this.loadCustomers();
        } else {
          this.error = error.error?.message || error.message || `Failed to delete customer "${customer.name}". Please try again.`;
        }
        
        setTimeout(() => this.error = '', 5000);
      }
    });
  }

  // View Customer
  openViewModal(customer: Customer): void {
    this.selectedCustomer = customer;
    this.showViewModal = true;
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.selectedCustomer = null;
  }

  get f() {
    return this.customerForm.controls;
  }

  // Statistical methods for dashboard
  getActiveCustomersCount(): number {
    // Assuming all loaded customers are active for this demo
    return this.customers.length;
  }

  getVerifiedEmailsCount(): number {
    // For demo purposes, assume all customers with valid emails are verified
    return this.customers.filter(customer => customer.email && customer.email.includes('@')).length;
  }

  getRecentCustomersCount(): number {
    // For demo purposes, assume customers added this month
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    
    return this.customers.filter(customer => {
      if (customer.createdAt) {
        const customerDate = new Date(customer.createdAt);
        return customerDate.getMonth() === currentMonth && customerDate.getFullYear() === currentYear;
      }
      // If no createdAt, assume recent for demo
      return true;
    }).length;
  }
}