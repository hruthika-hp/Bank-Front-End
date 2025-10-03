export interface Transaction {
  id: number;
  accountId: number;
  type: 'DEPOSIT' | 'WITHDRAW' | 'TRANSFER';
  amount: number;
  description?: string;
  date: string; // Backend uses 'date' field
  createdAt?: Date; // Keep for compatibility
  balance?: number;
}

export interface TransactionRequest {
  accountId: number;
  type: 'deposit' | 'withdraw'; // Backend expects lowercase for requests
  amount: number;
  description?: string;
}