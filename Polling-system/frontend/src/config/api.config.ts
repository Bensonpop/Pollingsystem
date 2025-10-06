export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  GET_USERS: '/auth/users',
  
  // Polls
  GET_POLLS: '/polls',
  GET_MY_POLLS: '/polls/my',
  CREATE_POLL: '/polls',
  UPDATE_POLL: (id: string) => `/polls/${id}`,
  DELETE_POLL: (id: string) => `/polls/${id}`,
  GET_POLL_DETAILS: (id: string) => `/polls/${id}`,
  VOTE: (id: string) => `/polls/${id}/vote`,
  GET_RESULTS: (id: string) => `/polls/${id}/results`,
};
