import { QueryClient } from '@tanstack/react-query';
import type { Poll } from '../services/poll.service';

/**
 * Comprehensive query invalidation for poll-related operations
 * This ensures all poll data is refreshed across the application
 */
export const invalidateAllPollQueries = async (queryClient: QueryClient) => {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['polls'] }),
    queryClient.invalidateQueries({ queryKey: ['myPolls'] }),
    queryClient.invalidateQueries({ queryKey: ['expiredPolls'] }),
    queryClient.invalidateQueries({ queryKey: ['debugPolls'] }),
    // Invalidate all poll results queries
    queryClient.invalidateQueries({ queryKey: ['pollResults'] }),
  ]);
};

/**
 * Update specific poll in cache for immediate UI updates
 */
export const updatePollInCache = (queryClient: QueryClient, pollId: string, updatedPoll: Poll) => {
  // Update in active polls
  queryClient.setQueryData(['polls'], (oldData: Poll[] | undefined) => {
    if (!oldData) return oldData;
    return oldData.map(p => p.id === pollId ? updatedPoll : p);
  });
  
  // Update in my polls
  queryClient.setQueryData(['myPolls'], (oldData: Poll[] | undefined) => {
    if (!oldData) return oldData;
    return oldData.map(p => p.id === pollId ? updatedPoll : p);
  });
  
  // Update in expired polls if applicable
  queryClient.setQueryData(['expiredPolls'], (oldData: Poll[] | undefined) => {
    if (!oldData) return oldData;
    return oldData.map(p => p.id === pollId ? updatedPoll : p);
  });
};

/**
 * Add new poll to cache for immediate UI updates
 */
export const addPollToCache = (queryClient: QueryClient, newPoll: Poll) => {
  // Add to active polls
  queryClient.setQueryData(['polls'], (oldData: Poll[] | undefined) => {
    if (!oldData) return [newPoll];
    return [newPoll, ...oldData];
  });
  
  // Add to my polls
  queryClient.setQueryData(['myPolls'], (oldData: Poll[] | undefined) => {
    if (!oldData) return [newPoll];
    return [newPoll, ...oldData];
  });
};

/**
 * Remove poll from cache for immediate UI updates
 */
export const removePollFromCache = (queryClient: QueryClient, pollId: string) => {
  // Remove from active polls
  queryClient.setQueryData(['polls'], (oldData: Poll[] | undefined) => {
    if (!oldData) return oldData;
    return oldData.filter(p => p.id !== pollId);
  });
  
  // Remove from my polls
  queryClient.setQueryData(['myPolls'], (oldData: Poll[] | undefined) => {
    if (!oldData) return oldData;
    return oldData.filter(p => p.id !== pollId);
  });
  
  // Remove from expired polls
  queryClient.setQueryData(['expiredPolls'], (oldData: Poll[] | undefined) => {
    if (!oldData) return oldData;
    return oldData.filter(p => p.id !== pollId);
  });
  
  // Remove poll results
  queryClient.removeQueries({ queryKey: ['pollResults', pollId] });
};
