import axiosInstance from '../lib/axios';
import { API_ENDPOINTS } from '../config/api.config';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'user';
}

export interface LoginResponse {
  access_token: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
}

export const authService = {
  async login(data: LoginRequest): Promise<LoginResponse> {
    const response = await axiosInstance.post<LoginResponse>(API_ENDPOINTS.LOGIN, data);
    return response.data;
  },

  async register(data: RegisterRequest): Promise<User> {
    const response = await axiosInstance.post<User>(API_ENDPOINTS.REGISTER, data);
    return response.data;
  },

  async getAllUsers(): Promise<User[]> {
    const response = await axiosInstance.get<User[]>(API_ENDPOINTS.GET_USERS);
    return response.data;
  },

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getStoredUser(): User | null {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  getToken(): string | null {
    return localStorage.getItem('token');
  },

  isAuthenticated(): boolean {
    return !!this.getToken();
  },
};
