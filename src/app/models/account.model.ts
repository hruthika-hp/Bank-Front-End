export interface Account {
  id: number;
  customerId: number;
  customerName?: string; // Backend doesn't provide this
  accountType: 'SAVINGS' | 'CHECKING' | 'CURRENT' | 'BUSINESS';
  balance: number;
  createdAt?: Date;
}

export interface AccountRequest {
  customerId: number;
  accountType: 'SAVINGS' | 'CHECKING' | 'CURRENT' | 'BUSINESS';
  initialBalance: number;
}