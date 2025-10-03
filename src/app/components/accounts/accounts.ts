import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AccountService } from '../../services/account';
import { CustomerService } from '../../services/customer';
import { TransactionService } from '../../services/transaction';
import { AuthService } from '../../services/auth';
import { Account, AccountRequest } from '../../models/account.model';
import { Customer } from '../../models/customer.model';
import { Transaction } from '../../models/transaction.model';

@Component({
  selector: 'app-accounts',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './accounts.html',
  styleUrl: './accounts.css'
})
export class AccountsComponent implements OnInit {
  accounts: Account[] = [];
  customers: Customer[] = [];
  transactions: Transaction[] = [];
  loading = false;
  
  // Modal states
  showAddModal = false;
  showEditModal = false;
  showViewModal = false;
  showDepositModal = false;
  showWithdrawModal = false;
  showTransactionsModal = false;
  
  selectedAccount: Account | null = null;
  accountForm!: FormGroup;
  transactionForm!: FormGroup;
  error = '';
  success = '';

  constructor(
    private accountService: AccountService,
    private customerService: CustomerService,
    private transactionService: TransactionService,
    private authService: AuthService,
    private formBuilder: FormBuilder
  ) {}

  ngOnInit(): void {
    console.log('AccountsComponent initialized');
    this.initForms();
    
    // Always load accounts (the loadAccounts method handles admin vs user logic)
    this.loadAccounts();
    
    // Only admins need to load customers for the dropdown
    if (this.authService.isAdmin()) {
      this.loadCustomers();
    }
  }

  // Clean and filter account data
  private cleanAccountData(accounts: Account[]): Account[] {
    return accounts
      .filter(account => {
        // Filter out accounts with null balance or invalid data
        return account.balance !== null && account.balance !== undefined;
      })
      .map(account => ({
        ...account,
        // Normalize account type to uppercase
        accountType: account.accountType.toUpperCase() as any
      }));
  }

  isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  get currentUser() {
    return this.authService.currentUserValue;
  }

  initForms(): void {
    // Account form for add/edit
    this.accountForm = this.formBuilder.group({
      customerId: ['', [Validators.required]],
      accountType: ['', [Validators.required]],
      initialBalance: [0, [Validators.required, Validators.min(0)]]
    });

    // Transaction form for deposit/withdraw
    this.transactionForm = this.formBuilder.group({
      amount: ['', [Validators.required, Validators.min(0.01)]],
      description: ['', [Validators.required]]
    });
  }

  loadAccounts(): void {
    this.loading = true;
    console.log('Loading accounts...');
    console.log('Is admin:', this.isAdmin());
    console.log('Current user:', this.currentUser);
    
    if (this.isAdmin()) {
      // Admin sees all accounts
      console.log('Loading all accounts for admin');
      this.accountService.getAllAccounts().subscribe({
        next: (accounts) => {
          console.log('All accounts loaded:', accounts);
          this.accounts = this.cleanAccountData(accounts);
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading accounts:', error);
          this.error = 'Failed to load accounts';
          this.loading = false;
        }
      });
    } else {
      // User sees only their own accounts
      const user = this.currentUser;
      console.log('User object for account loading:', user);
      console.log('User customerId:', user?.customerId);
      
      if (user?.customerId) {
        console.log('Loading accounts for customerId:', user.customerId);
        this.accountService.getAccountsByCustomer(user.customerId).subscribe({
          next: (accounts) => {
            console.log('User accounts loaded:', accounts);
            this.accounts = this.cleanAccountData(accounts);
            console.log('Cleaned user accounts:', this.accounts);
            this.loading = false;
          },
          error: (error) => {
            console.error('Error loading user accounts:', error);
            this.error = 'Failed to load your accounts';
            this.loading = false;
          }
        });
      } else {
        // No customerId - try to fetch and match user with customer
        console.log('No customerId found, attempting to fetch and match...');
        if (user?.username) {
          this.customerService.getAllCustomers().subscribe({
            next: (customers) => {
              console.log('Fetched customers for matching:', customers);
              const matchingCustomer = customers.find(c => c.name === user.username);
              console.log('Found matching customer:', matchingCustomer);
              
              if (matchingCustomer) {
                // Update user object with customerId
                const updatedUser = { ...user, customerId: matchingCustomer.id };
                console.log('Updating user with customerId:', updatedUser);
                
                // Update stored user and current user
                this.authService.updateCurrentUser(updatedUser);
                
                // Now load accounts with the found customerId
                this.accountService.getAccountsByCustomer(matchingCustomer.id).subscribe({
                  next: (accounts) => {
                    console.log('User accounts loaded after customer matching:', accounts);
                    this.accounts = this.cleanAccountData(accounts);
                    this.loading = false;
                  },
                  error: (error) => {
                    console.error('Error loading user accounts after matching:', error);
                    this.error = 'Failed to load your accounts';
                    this.loading = false;
                  }
                });
              } else {
                this.loading = false;
                console.error('No matching customer found for username:', user.username);
                this.error = `No customer profile found for user "${user.username}". Please contact administrator.`;
              }
            },
            error: (error) => {
              this.loading = false;
              console.error('Error fetching customers for user matching:', error);
              this.error = 'Unable to load accounts: Failed to verify user profile';
            }
          });
        } else {
          this.loading = false;
          console.error('CRITICAL: No customerId found for user:', user);
          console.log('User object details:', JSON.stringify(user, null, 2));
          
          // Try to help user by showing what we have
          if (user?.username) {
            this.error = `Unable to load accounts for user "${user.username}". Customer ID missing. Please logout and login again, or contact administrator.`;
          } else {
            this.error = 'Unable to load accounts: User authentication data is incomplete.';
          }
        }
      }
    }
  }

  loadCustomers(): void {
    this.customerService.getAllCustomers().subscribe({
      next: (customers) => {
        console.log('Customers loaded:', customers);
        this.customers = customers;
      },
      error: (error) => {
        console.error('Error loading customers:', error);
      }
    });
  }

  getCustomerName(customerId: number): string {
    const accountWithName = this.accounts.find(a => a.customerId === customerId && a.customerName);
    if (accountWithName && accountWithName.customerName) {
      return accountWithName.customerName;
    }
    
    const customer = this.customers.find(c => c.id === customerId);
    if (customer) {
      return customer.name;
    }
    
    return `Customer ${customerId}`;
  }

  // Add Account (Admin only)
  openAddModal(): void {
    this.accountForm.reset();
    this.accountForm.patchValue({ initialBalance: 0 });
    this.showAddModal = true;
    this.error = '';
    this.success = '';
  }

  closeAddModal(): void {
    this.showAddModal = false;
    this.accountForm.reset();
  }

  onAddAccount(): void {
    if (this.accountForm.valid) {
      const formData = this.accountForm.value;
      const accountData: any = {
        customerId: formData.customerId,
        accountType: formData.accountType,
        balance: formData.initialBalance  // Frontend form uses initialBalance, backend expects balance
      };
      
      this.loading = true;
      this.accountService.createAccount(accountData).subscribe({
        next: () => {
          this.success = 'Account created successfully!';
          this.closeAddModal();
          this.loadAccounts();
          this.loading = false;
          setTimeout(() => this.success = '', 3000);
        },
        error: (error) => {
          this.loading = false;
          console.error('Create account error:', error);
          this.error = error.error?.message || error.message || 'Failed to create account';
          setTimeout(() => this.error = '', 5000);
        }
      });
    }
  }

  // Edit Account (Admin only)
  openEditModal(account: Account): void {
    this.selectedAccount = account;
    this.accountForm.patchValue({
      customerId: account.customerId,
      accountType: account.accountType,
      initialBalance: account.balance
    });
    this.showEditModal = true;
    this.error = '';
    this.success = '';
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.selectedAccount = null;
    this.accountForm.reset();
  }

  onEditAccount(): void {
    if (this.accountForm.valid && this.selectedAccount) {
      const formData = this.accountForm.value;
      const accountData: any = {
        customerId: formData.customerId,
        accountType: formData.accountType,
        balance: formData.initialBalance  // Frontend form uses initialBalance, backend expects balance
      };
      
      this.loading = true;
      this.accountService.updateAccount(this.selectedAccount.id, accountData).subscribe({
        next: () => {
          this.success = 'Account updated successfully!';
          this.closeEditModal();
          this.loadAccounts();
          this.loading = false;
          setTimeout(() => this.success = '', 3000);
        },
        error: (error) => {
          this.loading = false;
          console.error('Update account error:', error);
          this.error = error.error?.message || error.message || 'Failed to update account';
          setTimeout(() => this.error = '', 5000);
        }
      });
    }
  }

  // Delete Account (Admin only)
  onDeleteAccount(account: Account): void {
    const confirmed = confirm(`Are you sure you want to delete account ${account.id} (${account.accountType.toUpperCase()})?\n\nThis action cannot be undone.`);
    
    if (confirmed) {
      this.loading = true;
      this.accountService.deleteAccount(account.id).subscribe({
        next: () => {
          this.success = `Account ${account.id} deleted successfully!`;
          this.loadAccounts();
          this.loading = false;
          setTimeout(() => this.success = '', 3000);
        },
        error: (error) => {
          this.loading = false;
          console.error('Delete account error:', error);
          
          if (error.status === 409 || error.error?.includes('constraint') || error.error?.includes('foreign key')) {
            this.error = `Cannot delete account ${account.id} - it has existing transactions. Please delete all transactions first.`;
          } else if (error.status === 404) {
            this.error = 'Account not found. It may have been already deleted.';
            this.loadAccounts();
          } else {
            this.error = error.error?.message || error.message || `Failed to delete account ${account.id}. Please try again.`;
          }
          
          setTimeout(() => this.error = '', 5000);
        }
      });
    }
  }

  // View Account Details
  openViewModal(account: Account): void {
    this.selectedAccount = account;
    this.showViewModal = true;
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.selectedAccount = null;
  }

  // Deposit Money (User)
  openDepositModal(account: Account): void {
    this.selectedAccount = account;
    this.transactionForm.reset();
    this.transactionForm.patchValue({ description: 'Deposit' });
    this.showDepositModal = true;
    this.error = '';
    this.success = '';
  }

  closeDepositModal(): void {
    this.showDepositModal = false;
    this.selectedAccount = null;
    this.transactionForm.reset();
  }

  onDeposit(): void {
    if (this.transactionForm.valid && this.selectedAccount) {
      const { amount, description } = this.transactionForm.value;
      
      this.transactionService.deposit(this.selectedAccount.id, amount, description).subscribe({
        next: () => {
          this.success = `Successfully deposited $${amount}`;
          this.closeDepositModal();
          this.loadAccounts();
          setTimeout(() => this.success = '', 3000);
        },
        error: (error) => {
          this.error = error.error?.message || 'Failed to deposit money';
        }
      });
    }
  }

  // Withdraw Money (User)
  openWithdrawModal(account: Account): void {
    this.selectedAccount = account;
    this.transactionForm.reset();
    this.transactionForm.patchValue({ description: 'Withdrawal' });
    this.showWithdrawModal = true;
    this.error = '';
    this.success = '';
  }

  closeWithdrawModal(): void {
    this.showWithdrawModal = false;
    this.selectedAccount = null;
    this.transactionForm.reset();
  }

  onWithdraw(): void {
    if (this.transactionForm.valid && this.selectedAccount) {
      const { amount, description } = this.transactionForm.value;
      
      if (amount > this.selectedAccount.balance) {
        this.error = 'Insufficient balance for this withdrawal';
        return;
      }
      
      this.transactionService.withdraw(this.selectedAccount.id, amount, description).subscribe({
        next: () => {
          this.success = `Successfully withdrew $${amount}`;
          this.closeWithdrawModal();
          this.loadAccounts();
          setTimeout(() => this.success = '', 3000);
        },
        error: (error) => {
          this.error = error.error?.message || 'Failed to withdraw money';
        }
      });
    }
  }

  // View Transactions
  openTransactionsModal(account: Account): void {
    this.selectedAccount = account;
    this.loadTransactions(account.id);
    this.showTransactionsModal = true;
  }

  closeTransactionsModal(): void {
    this.showTransactionsModal = false;
    this.selectedAccount = null;
    this.transactions = [];
  }

  loadTransactions(accountId: number): void {
    this.transactionService.getTransactionsByAccount(accountId).subscribe({
      next: (transactions) => {
        console.log('Transactions loaded:', transactions);
        this.transactions = transactions;
      },
      error: (error) => {
        console.error('Error loading transactions:', error);
        this.error = 'Failed to load transaction history';
      }
    });
  }

  get f() {
    return this.accountForm.controls;
  }

  get tf() {
    return this.transactionForm.controls;
  }

  // Currency formatting method
  formatCurrency(amount: number | null | undefined): string {
    const numAmount = Number(amount) || 0;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(numAmount);
  }

  // Statistical methods for dashboard
  getTotalBalance(): number {
    return this.accounts.reduce((total, account) => total + (Number(account.balance) || 0), 0);
  }

  getSavingsAccountsCount(): number {
    return this.accounts.filter(account => account.accountType.toUpperCase() === 'SAVINGS').length;
  }

  getCurrentAccountsCount(): number {
    return this.accounts.filter(account => {
      const type = account.accountType.toUpperCase();
      return type === 'CURRENT' || type === 'CHECKING' || type === 'BUSINESS';
    }).length;
  }
}