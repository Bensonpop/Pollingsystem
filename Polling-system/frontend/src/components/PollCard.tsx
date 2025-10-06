import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pollService } from '../services/poll.service';
import type { Poll } from '../services/poll.service';
import { useAuth } from '../context/AuthContext';
import { EditPollModal } from './EditPollModal';
import { invalidateAllPollQueries, updatePollInCache, removePollFromCache } from '../utils/queryHelpers';

interface PollCardProps {
  poll: Poll;
}

export const PollCard: React.FC<PollCardProps> = ({ poll }) => {
  const { isAdmin, user } = useAuth();
  const queryClient = useQueryClient();
  const [showResults, setShowResults] = React.useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);

  const isExpired = new Date(poll.expiresAt) < new Date();
  const isOwner = user ? user.id === poll.createdBy?.id : false;
  const canEdit = isAdmin && isOwner && !isExpired;
  const canAdminEdit = isAdmin && !isExpired; // All admins can edit active polls
  const canAdminDelete = isAdmin && !isExpired; // All admins can delete active polls

  // Auto-show results for expired polls
  React.useEffect(() => {
    if (isExpired) {
      setShowResults(true);
    }
  }, [isExpired]);

  // Fetch poll results when showing results
  const { data: pollResults, isLoading: loadingResults, error: resultsError, refetch: refetchResults } = useQuery({
    queryKey: ['pollResults', poll.id],
    queryFn: async () => {
      console.log('Fetching poll results for:', poll.id);
      const result = await pollService.getPollResults(poll.id);
      console.log('Poll results received:', result);
      return result;
    },
    enabled: showResults,
    retry: 2,
    staleTime: 0, // Always fetch fresh data
  });

  const voteMutation = useMutation({
    mutationFn: (optionId: string) => pollService.vote(poll.id, { optionId }),
    onSuccess: async () => {
      console.log('Vote successful, fetching results...');
      // Use utility function for comprehensive query invalidation
      await invalidateAllPollQueries(queryClient);
      
      setShowResults(true);
      // Give a small delay to ensure state update, then refetch
      setTimeout(() => {
        refetchResults();
      }, 100);
    },
    onError: async (error: any) => {
      // If user already voted or poll expired, just show results
      console.error('Vote error:', error);
      setShowResults(true);
      // Try to fetch results anyway
      setTimeout(() => {
        refetchResults();
      }, 100);
    },
  });

  const handleOptionClick = (optionId: string | undefined) => {
    console.log('Option clicked:', optionId, 'Poll ID:', poll.id);
    
    if (!optionId) {
      console.log('No option ID, just showing results');
      setShowResults(true);
      setTimeout(() => refetchResults(), 100);
      return;
    }

    if (isExpired) {
      // Just show results for expired polls
      console.log('Poll expired, showing results');
      setShowResults(true);
      setTimeout(() => refetchResults(), 100);
    } else {
      // Submit vote for active polls
      console.log('Submitting vote for option:', optionId);
      voteMutation.mutate(optionId);
    }
  };

  const deletePollMutation = useMutation({
    mutationFn: () => pollService.deletePoll(poll.id),
    onSuccess: async () => {
      console.log('Poll deleted successfully, refreshing all queries...');
      
      // Immediately remove from cache for instant UI update
      removePollFromCache(queryClient, poll.id);
      
      // Use utility function for comprehensive query invalidation
      await invalidateAllPollQueries(queryClient);
      
      console.log('All poll queries invalidated and cache updated');
      
      // Show success feedback
      const message = isOwner 
        ? 'Poll deleted successfully!' 
        : `Poll "${poll.title}" deleted successfully!`;
      
      // Use a temporary success indicator (could be replaced with toast later)
      const successDiv = document.createElement('div');
      successDiv.className = 'fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50';
      successDiv.textContent = message;
      document.body.appendChild(successDiv);
      
      // Remove after 3 seconds
      setTimeout(() => {
        if (document.body.contains(successDiv)) {
          document.body.removeChild(successDiv);
        }
      }, 3000);
    },
    onError: (error: any) => {
      console.error('Failed to delete poll:', error);
      alert(`Failed to delete poll: ${error.message || 'Unknown error'}`);
    },
  });

  const toggleVisibilityMutation = useMutation({
    mutationFn: () => pollService.togglePollVisibility(poll.id),
    onSuccess: async (updatedPoll) => {
      // Use utility functions for comprehensive query invalidation and cache update
      await invalidateAllPollQueries(queryClient);
      
      // Update cache immediately for better UX
      if (updatedPoll) {
        updatePollInCache(queryClient, poll.id, updatedPoll);
      }
    },
  });

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmMessage = isOwner 
      ? 'Are you sure you want to delete this poll?' 
      : `Are you sure you want to delete this poll created by ${poll.createdBy?.name || 'Unknown'}? This action cannot be undone.`;
    
    if (window.confirm(confirmMessage)) {
      deletePollMutation.mutate();
    }
  };

  const handleToggleVisibility = (e: React.MouseEvent) => {
    e.stopPropagation();
    const action = poll.isPublic ? 'make private' : 'make public';
    if (window.confirm(`Are you sure you want to ${action} this poll?`)) {
      toggleVisibilityMutation.mutate();
    }
  };

  const formatTimeRemaining = () => {
    const now = new Date();
    const expiry = new Date(poll.expiresAt);
    const diff = expiry.getTime() - now.getTime();

    if (diff <= 0) return 'Expired';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) {
      return `${hours}h ${minutes}m remaining`;
    }
    return `${minutes}m remaining`;
  };

  return (
    <div
      className="card hover:border-primary/50 transition-all group"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">
            {poll.title}
          </h3>
          {poll.description && (
            <p className="text-gray-400 text-sm mb-3">{poll.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!isExpired && (
            <span className="px-3 py-1.5 bg-cyan-500 text-white text-xs font-semibold rounded-full">
              Active
            </span>
          )}
          {poll.isPublic ? (
            <span className="px-3 py-1.5 bg-gray-700 text-gray-200 text-xs font-medium rounded-full flex items-center gap-1">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM4.332 8.027a6.012 6.012 0 011.912-2.706C6.512 5.73 6.974 6 7.5 6A1.5 1.5 0 019 7.5V8a2 2 0 004 0 2 2 0 011.523-1.943A5.977 5.977 0 0116 10c0 .34-.028.675-.083 1H15a2 2 0 00-2 2v2.197A5.973 5.973 0 0110 16v-2a2 2 0 00-2-2 2 2 0 01-2-2 2 2 0 00-1.668-1.973z" clipRule="evenodd" />
              </svg>
              Public
            </span>
          ) : (
            <span className="px-3 py-1.5 bg-purple-500/20 text-purple-300 text-xs font-medium rounded-full">
              Private
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2 mb-4">
        {!showResults ? (
          // Show as clickable buttons
          <>
            {poll.options.slice(0, 6).map((option, index) => (
              <button
                key={option.id || index}
                onClick={(e) => {
                  e.stopPropagation();
                  handleOptionClick(option.id);
                }}
                disabled={voteMutation.isPending}
                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-dark-lighter transition-colors text-left disabled:opacity-50"
              >
                <div className="w-2 h-2 rounded-full bg-gray-700"></div>
                <span className="text-gray-300 text-sm">{option.text}</span>
              </button>
            ))}
            {/* {poll.options.length > 3 && (
              <p className="text-gray-500 text-xs ml-5">+{poll.options.length - 3} more options</p>
            )} */}
          </>
        ) : (
          // Show as progress bars with percentages
          <>
            {loadingResults || voteMutation.isPending ? (
              <div className="flex flex-col items-center justify-center py-8 gap-2">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
                <span className="text-sm text-gray-400">Loading results...</span>
              </div>
            ) : resultsError ? (
              <div className="text-center py-4">
                <p className="text-red-400 text-sm mb-2">Failed to load results</p>
                <p className="text-xs text-gray-400 mb-3">{(resultsError as any)?.message || 'Unknown error'}</p>
                <div className="flex gap-2 justify-center">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      refetchResults();
                    }}
                    className="text-xs text-primary hover:underline"
                  >
                    Retry
                  </button>
                  <span className="text-gray-600">|</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowResults(false);
                    }}
                    className="text-xs text-gray-400 hover:underline"
                  >
                    Back to options
                  </button>
                </div>
              </div>
            ) : pollResults && pollResults.options ? (
              <>
                <div className="space-y-4">
                  {pollResults.options.map((option, index) => {
                    const voteCount = option.voteCount || 0;
                    const percentage = option.percentage || 0;
                    const isUserChoice = pollResults.userVotedOptionId === option.id;
                    
                    return (
                      <div key={option.id || index} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`text-base font-medium ${
                            isUserChoice ? 'text-cyan-400' : 'text-gray-200'
                          }`}>
                            {option.text}
                          </span>
                          <span className="text-gray-400 text-sm">
                            {voteCount} {voteCount === 1 ? 'vote' : 'votes'} ({percentage.toFixed(0)}%)
                          </span>
                        </div>
                        <div className="w-full bg-gray-700/50 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 rounded-full ${
                              isUserChoice 
                                ? 'bg-gradient-to-r from-cyan-400 to-purple-500' 
                                : 'bg-gray-600'
                            }`}
                            style={{ width: `${Math.max(percentage, 2)}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 pt-4 border-t border-gray-700">
                  <div className="text-gray-400 text-sm">
                    Total votes: {pollResults.totalVotes || 0}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-4 text-gray-400 text-sm">
                No results available
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-gray-800">
        <div className="flex items-center gap-4 text-sm text-gray-400">
          <div className="flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className={isExpired ? 'text-red-400' : ''}>{formatTimeRemaining()}</span>
          </div>
          <div className="flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span>{poll.createdBy?.name || 'Unknown'}</span>
          </div>
        </div>

        {canAdminEdit && (
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsEditModalOpen(true);
              }}
              className="p-2 text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
              title="Edit poll"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
            
            {/* Owner-only controls */}
            {canEdit && (
              <button
                onClick={handleToggleVisibility}
                disabled={toggleVisibilityMutation.isPending}
                className={`p-2 rounded-lg transition-colors ${
                  poll.isPublic 
                    ? 'text-purple-400 hover:bg-purple-500/10' 
                    : 'text-green-400 hover:bg-green-500/10'
                }`}
                title={poll.isPublic ? 'Make private' : 'Make public'}
              >
                {poll.isPublic ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                  </svg>
                )}
              </button>
            )}
            
            {/* Admin delete button - available to all admins for active polls */}
            {canAdminDelete && (
              <button
                onClick={handleDelete}
                disabled={deletePollMutation.isPending}
                className={`p-2 rounded-lg transition-colors ${
                  deletePollMutation.isPending 
                    ? 'text-gray-500 cursor-not-allowed' 
                    : 'text-red-400 hover:bg-red-500/10'
                }`}
                title={`Delete poll${!isOwner ? ' (Admin)' : ''}`}
              >
                {deletePollMutation.isPending ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-gray-500"></div>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Edit Poll Modal */}
      <EditPollModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        poll={poll}
      />
    </div>
  );
};
