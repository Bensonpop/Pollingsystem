import axiosInstance from '../lib/axios';
import { API_ENDPOINTS } from '../config/api.config';

export interface PollOption {
  id?: string;
  text: string;
  voteCount?: number;
  percentage?: number;
}

export interface Poll {
  id: string;
  title: string;
  description?: string;
  isPublic: boolean;
  expiresAt: string;
  createdAt: string;
  updatedAt?: string;
  createdBy: {
    id: string;
    name: string;
    email?: string;
  };
  options: PollOption[];
  isExpired?: boolean;
  totalVotes?: number;
  baseCount?: number;
  userVoted?: boolean;
  userVotedOptionId?: string;
}

export interface CreatePollRequest {
  title: string;
  description?: string;
  isPublic: boolean;
  expiresInMinutes: number;
  options: { text: string }[];
  invitedUserIds?: string[];
}

export interface UpdatePollRequest {
  title?: string;
  description?: string;
  isPublic?: boolean;
  options?: { text: string }[];
}

export interface VoteRequest {
  optionId: string;
}

export const pollService = {
  async getAllPolls(): Promise<Poll[]> {
    const response = await axiosInstance.get<Poll[]>(API_ENDPOINTS.GET_POLLS);
    return response.data;
  },

  async getMyPolls(): Promise<Poll[]> {
    const response = await axiosInstance.get<Poll[]>(API_ENDPOINTS.GET_MY_POLLS);
    return response.data;
  },

  async getPollDetails(id: string): Promise<Poll> {
    const response = await axiosInstance.get<Poll>(API_ENDPOINTS.GET_POLL_DETAILS(id));
    return response.data;
  },

  async createPoll(data: CreatePollRequest): Promise<Poll> {
    const response = await axiosInstance.post<Poll>(API_ENDPOINTS.CREATE_POLL, data);
    return response.data;
  },

  async updatePoll(id: string, data: UpdatePollRequest): Promise<Poll> {
    const response = await axiosInstance.put<Poll>(API_ENDPOINTS.UPDATE_POLL(id), data);
    return response.data;
  },

  async deletePoll(id: string): Promise<void> {
    await axiosInstance.delete(API_ENDPOINTS.DELETE_POLL(id));
  },

  async vote(pollId: string, data: VoteRequest): Promise<void> {
    await axiosInstance.post(API_ENDPOINTS.VOTE(pollId), data);
  },

  async getPollResults(pollId: string): Promise<Poll> {
    const response = await axiosInstance.get<Poll>(API_ENDPOINTS.GET_RESULTS(pollId));
    return response.data;
  },

  async getExpiredPolls(): Promise<Poll[]> {
    const response = await axiosInstance.get<Poll[]>(`${API_ENDPOINTS.GET_POLLS}/expired`);
    return response.data;
  },

  async debugGetAllPolls(): Promise<any[]> {
    const response = await axiosInstance.get<any[]>(`${API_ENDPOINTS.GET_POLLS}/debug/all`);
    return response.data;
  },

  async testSimple(): Promise<any> {
    const response = await axiosInstance.get<any>(`${API_ENDPOINTS.GET_POLLS}/test/simple`);
    return response.data;
  },

  async togglePollVisibility(pollId: string): Promise<Poll> {
    const response = await axiosInstance.put<Poll>(`${API_ENDPOINTS.GET_POLLS}/${pollId}/visibility`);
    return response.data;
  },

  async setPollPublic(pollId: string, isPublic: boolean): Promise<Poll> {
    const response = await axiosInstance.put<Poll>(`${API_ENDPOINTS.GET_POLLS}/${pollId}/public`, { isPublic });
    return response.data;
  },
};
