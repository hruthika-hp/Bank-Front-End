import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth';
import { CustomerService } from '../../services/customer';
import { AccountService } from '../../services/account';
import { TransactionService } from '../../services/transaction';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class HomeComponent implements OnInit {
  user: any = null;
  loading = true;
  
  // Dashboard statistics
  totalCustomers = 0;
  totalAccounts = 0;
  totalTransactions = 0;
  userAccountsCount = 0;
  userTransactionsCount = 0;
  totalBalance = 0;

  // Recent activities
  recentTransactions: any[] = [];
  userAccounts: any[] = [];

  constructor(
    private authService: AuthService,
    private customerService: CustomerService,
    private accountService: AccountService,
    private transactionService: TransactionService
  ) {}

  ngOnInit(): void {
    this.user = this.authService.currentUserValue;
    this.loadDashboardData();
  }

  isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  loadDashboardData(): void {
    if (this.isAdmin()) {
      this.loadAdminDashboard();
    } else {
      this.loadUserDashboard();
    }
  }

  loadAdminDashboard(): void {
    Promise.all([
      this.customerService.getAllCustomers().toPromise(),
      this.accountService.getAllAccounts().toPromise(),
      this.transactionService.getAllTransactions().toPromise()
    ]).then(([customers, accounts, transactions]) => {
      this.totalCustomers = customers?.length || 0;
      this.totalAccounts = accounts?.length || 0;
      this.totalTransactions = transactions?.length || 0;
      
      // Calculate total balance across all accounts
      this.totalBalance = accounts?.reduce((sum, account) => sum + (Number(account.balance) || 0), 0) || 0;
      
      // Get recent transactions (last 5)
      this.recentTransactions = transactions?.slice(-5).reverse() || [];
      
      this.loading = false;
    }).catch(error => {
      console.error('Error loading admin dashboard:', error);
      this.loading = false;
    });
  }

  loadUserDashboard(): void {
    if (!this.user?.customerId) {
      this.loading = false;
      return;
    }

    Promise.all([
      this.accountService.getAccountsByCustomer(this.user.customerId).toPromise(),
      this.transactionService.getTransactionsByCustomer(this.user.customerId).toPromise()
    ]).then(([accounts, transactions]) => {
      this.userAccounts = accounts || [];
      this.userAccountsCount = accounts?.length || 0;
      this.userTransactionsCount = transactions?.length || 0;
      
      // Calculate user's total balance
      this.totalBalance = accounts?.reduce((sum, account) => sum + (Number(account.balance) || 0), 0) || 0;
      
      // Get recent transactions (last 5)
      this.recentTransactions = transactions?.slice(-5).reverse() || [];
      
      this.loading = false;
    }).catch(error => {
      console.error('Error loading user dashboard:', error);
      this.loading = false;
    });
  }

  getCustomerName(customerId: number): string {
    // For now, return a simple format. In real app, you'd fetch customer data
    return `Customer ${customerId}`;
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  }
}