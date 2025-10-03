export interface User {
  id: number;
  username: string;
  role: 'ADMIN' | 'USER' | 'admin' | 'user'; // Support both backend formats
  customerId?: number;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}