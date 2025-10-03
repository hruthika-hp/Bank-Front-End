import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { TransactionService } from '../../services/transaction';
import { AccountService } from '../../services/account';
import { CustomerService } from '../../services/customer';
import { AuthService } from '../../services/auth';
import { Transaction, TransactionRequest } from '../../models/transaction.model';
import { Account } from '../../models/account.model';
import { Customer } from '../../models/customer.model';

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './transactions.html',
  styleUrl: './transactions.css'
})
export class TransactionsComponent implements OnInit {
  transactions: Transaction[] = [];
  accounts: Account[] = [];
  customers: Customer[] = [];
  loading = false;
  showModal = false;
  transactionForm!: FormGroup;
  filterForm!: FormGroup;
  error = '';
  success = '';

  constructor(
    private transactionService: TransactionService,
    private accountService: AccountService,
    private customerService: CustomerService,
    private authService: AuthService,
    private formBuilder: FormBuilder
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.initFilterForm();
    this.loadTransactions();
    this.loadAccounts();
    this.loadCustomers();
  }

  isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  get currentUser() {
    return this.authService.currentUserValue;
  }

  initForm(): void {
    this.transactionForm = this.formBuilder.group({
      accountId: ['', Validators.required],
      type: ['', Validators.required],
      amount: ['', [Validators.required, Validators.min(0.01)]],
      description: ['']
    });
  }

  initFilterForm(): void {
    this.filterForm = this.formBuilder.group({
      customerId: [''],
      accountId: [''],
      type: [''],
      dateFrom: [''],
      dateTo: ['']
    });

    // Subscribe to filter changes and apply filtering
    this.filterForm.valueChanges.subscribe(() => {
      this.applyFilters();
    });
  }

  private allTransactions: Transaction[] = []; // Store unfiltered transactions

  applyFilters(): void {
    if (!this.allTransactions.length) return;

    const filters = this.filterForm.value;
    let filteredTransactions = [...this.allTransactions];

    // Filter by customer (admin only)
    if (filters.customerId) {
      // Get accounts for this customer and filter by those account IDs
      this.accountService.getAccountsByCustomer(filters.customerId).subscribe(accounts => {
        const customerAccountIds = accounts.map(acc => acc.id);
        filteredTransactions = filteredTransactions.filter(t => 
          customerAccountIds.includes(t.accountId)
        );
        this.updateFilteredTransactions(filteredTransactions, filters);
      });
      return;
    }

    // Filter by account
    if (filters.accountId) {
      filteredTransactions = filteredTransactions.filter(t => 
        t.accountId === parseInt(filters.accountId)
      );
    }

    // Filter by transaction type
    if (filters.type) {
      filteredTransactions = filteredTransactions.filter(t => 
        t.type.toLowerCase() === filters.type.toLowerCase()
      );
    }

    // Filter by date range
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      filteredTransactions = filteredTransactions.filter(t => 
        new Date(t.date) >= fromDate
      );
    }

    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59, 999); // Include the entire day
      filteredTransactions = filteredTransactions.filter(t => 
        new Date(t.date) <= toDate
      );
    }

    this.transactions = this.sortTransactionsByDate(filteredTransactions);
    console.log('Applied filters:', filters);
    console.log('Filtered transactions:', this.transactions.length);
  }

  private updateFilteredTransactions(filteredTransactions: Transaction[], filters: any): void {
    // Continue with other filters after customer filter
    if (filters.accountId) {
      filteredTransactions = filteredTransactions.filter(t => 
        t.accountId === parseInt(filters.accountId)
      );
    }

    if (filters.type) {
      filteredTransactions = filteredTransactions.filter(t => 
        t.type.toLowerCase() === filters.type.toLowerCase()
      );
    }

    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      filteredTransactions = filteredTransactions.filter(t => 
        new Date(t.date) >= fromDate
      );
    }

    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59, 999);
      filteredTransactions = filteredTransactions.filter(t => 
        new Date(t.date) <= toDate
      );
    }

    this.transactions = this.sortTransactionsByDate(filteredTransactions);
  }

  // Statistics methods
  getDepositsCount(): number {
    return this.transactions.filter(t => t.type.toLowerCase() === 'deposit').length;
  }

  getTotalDeposits(): number {
    return this.transactions
      .filter(t => t.type.toLowerCase() === 'deposit')
      .reduce((total, t) => total + t.amount, 0);
  }

  getWithdrawalsCount(): number {
    return this.transactions.filter(t => t.type.toLowerCase() === 'withdraw').length;
  }

  getTotalWithdrawals(): number {
    return this.transactions
      .filter(t => t.type.toLowerCase() === 'withdraw')
      .reduce((total, t) => total + t.amount, 0);
  }

  getNetAmount(): number {
    return this.getTotalDeposits() - this.getTotalWithdrawals();
  }

  // Filter methods
  hasActiveFilters(): boolean {
    if (!this.filterForm) return false;
    const values = this.filterForm.value;
    return !!(values.customerId || values.accountId || values.type || values.dateFrom || values.dateTo);
  }

  clearFilters(): void {
    if (this.filterForm) {
      this.filterForm.reset();
      // Reset to show all transactions
      this.transactions = this.sortTransactionsByDate(this.allTransactions);
      console.log('Filters cleared, showing all transactions');
    }
  }

  // Data loading methods
  loadData(): void {
    this.loadTransactions();
    this.loadAccounts();
    this.loadCustomers();
  }

  loadCustomers(): void {
    if (this.isAdmin()) {
      this.customerService.getAllCustomers().subscribe({
        next: (customers) => {
          this.customers = customers;
        },
        error: (error) => {
          console.error('Error loading customers:', error);
        }
      });
    }
  }

  getCustomerNameByAccountId(accountId: number): string {
    const account = this.accounts.find(a => a.id === accountId);
    if (!account) return 'Unknown Account';
    
    // For regular users, if it's their own account, show their name
    const currentUser = this.currentUser;
    if (!this.isAdmin() && currentUser?.username) {
      // Check if this account belongs to current user
      if (currentUser.customerId === account.customerId) {
        return currentUser.username;
      }
    }
    
    // For admin or when customer data is available
    const customer = this.customers.find(c => c.id === account.customerId);
    return customer?.name || 'Unknown Customer';
  }

  getAccountDisplayName(accountId: number): string {
    const account = this.accounts.find(a => a.id === accountId);
    if (!account) {
      // Fallback: determine account type based on account ID for known accounts
      const knownAccountTypes: {[key: number]: string} = {
        1: 'SAVINGS',
        2: 'CURRENT', 
        3: 'SAVINGS',
        4: 'CURRENT',
        5: 'BUSINESS'
      };
      const accountType = knownAccountTypes[accountId] || 'ACCOUNT';
      return `${accountType} Account #${accountId}`;
    }
    
    return `${account.accountType} Account #${accountId}`;
  }

  loadTransactions(): void {
    this.loading = true;
    console.log('Loading transactions...');
    console.log('Is admin:', this.isAdmin());
    console.log('Current user:', this.currentUser);
    
    if (this.isAdmin()) {
      // Admin sees all transactions
      console.log('Loading all transactions for admin');
      this.transactionService.getAllTransactions().subscribe({
        next: (transactions) => {
          console.log('All transactions loaded for admin:', transactions);
          this.allTransactions = transactions; // Store unfiltered transactions
          this.transactions = this.sortTransactionsByDate(transactions);
          this.applyFilters(); // Apply any existing filters
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading all transactions:', error);
          this.error = 'Failed to load transactions';
          this.loading = false;
        }
      });
    } else {
      // Regular user sees only their transactions
      const user = this.currentUser;
      if (user?.customerId) {
        console.log('Loading transactions for customer ID:', user.customerId);
        this.transactionService.getTransactionsByCustomer(user.customerId).subscribe({
          next: (transactions) => {
            console.log('Customer transactions loaded:', transactions);
            this.allTransactions = transactions; // Store unfiltered transactions
            this.transactions = this.sortTransactionsByDate(transactions);
            this.applyFilters(); // Apply any existing filters
            this.loading = false;
          },
          error: (error) => {
            console.error('Error loading customer transactions:', error);
            this.error = 'Failed to load your transactions';
            this.loading = false;
          }
        });
      } else {
        console.error('No customer ID found for user:', user);
        this.error = 'Unable to load transactions: Customer profile not found';
        this.loading = false;
      }
    }
  }

  private sortTransactionsByDate(transactions: any[]): any[] {
    return transactions.sort((a, b) => {
      const dateA = new Date(a.date || a.createdAt || 0);
      const dateB = new Date(b.date || b.createdAt || 0);
      return dateB.getTime() - dateA.getTime();
    });
  }

  loadAccounts(): void {
    console.log('Loading accounts for transaction form...');
    
    if (this.isAdmin()) {
      // Admin can see all accounts
      console.log('Loading all accounts for admin transaction form');
      this.accountService.getAllAccounts().subscribe({
        next: (accounts) => {
          console.log('All accounts loaded for admin:', accounts);
          this.accounts = accounts;
        },
        error: (error) => {
          console.error('Error loading accounts for admin transaction form:', error);
        }
      });
    } else {
      // Regular user can only see their own accounts
      const user = this.currentUser;
      if (user?.customerId) {
        console.log('Loading accounts for customer ID:', user.customerId);
        this.accountService.getAccountsByCustomer(user.customerId).subscribe({
          next: (accounts) => {
            console.log('Customer accounts loaded for transaction form:', accounts);
            this.accounts = accounts;
          },
          error: (error) => {
            console.error('Error loading customer accounts for transaction form:', error);
          }
        });
      } else {
        console.error('No customer ID found for user transaction form:', user);
        this.accounts = [];
      }
    }
  }

  openTransactionModal(): void {
    this.transactionForm.reset();
    this.showModal = true;
    this.error = '';
  }

  closeModal(): void {
    this.showModal = false;
    this.transactionForm.reset();
    this.error = '';
    this.success = '';
  }

  onSubmit(): void {
    if (this.transactionForm.invalid) {
      return;
    }

    const formValue = this.transactionForm.value;
    const accountId = Number(formValue.accountId);
    const amount = Number(formValue.amount);
    const type = formValue.type as 'deposit' | 'withdraw';
    const description = formValue.description;

    if (type === 'deposit') {
      this.transactionService.deposit(accountId, amount, description).subscribe({
        next: () => {
          this.success = 'Deposit successful';
          this.loadTransactions();
          this.closeModal();
        },
        error: () => {
          this.error = 'Failed to process deposit';
        }
      });
    } else if (type === 'withdraw') {
      this.transactionService.withdraw(accountId, amount, description).subscribe({
        next: () => {
          this.success = 'Withdrawal successful';
          this.loadTransactions();
          this.closeModal();
        },
        error: (error) => {
          this.error = error.error?.message || 'Failed to process withdrawal';
        }
      });
    }
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  formatDate(date: Date | string | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString();
  }

  getTransactionIcon(type: string): string {
    const lowerType = type.toLowerCase();
    switch (lowerType) {
      case 'deposit': return 'fa-arrow-down text-success';
      case 'withdraw': return 'fa-arrow-up text-danger';
      case 'transfer': return 'fa-exchange-alt text-info';
      default: return 'fa-question text-muted';
    }
  }

  get f() {
    return this.transactionForm.controls;
  }
}
