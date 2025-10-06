import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pollService } from '../services/poll.service';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

const CHART_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];

export const PollDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [showResults, setShowResults] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);

  const { data: poll, isLoading, error } = useQuery({
    queryKey: ['poll', id],
    queryFn: () => pollService.getPollDetails(id!),
    enabled: !!id,
  });

  const { data: results, refetch: refetchResults } = useQuery({
    queryKey: ['pollResults', id],
    queryFn: () => pollService.getPollResults(id!),
    enabled: false, // Manually controlled
  });

  const isExpired = poll ? new Date(poll.expiresAt) < new Date() : false;

  // Auto-fetch results if poll expired or already voted
  useEffect(() => {
    if (poll && (isExpired || results?.userVoted)) {
      setShowResults(true);
      setHasVoted(!!results?.userVoted);
      if (!results) {
        refetchResults();
      }
    }
  }, [poll, isExpired, results, refetchResults]);

  const voteMutation = useMutation({
    mutationFn: (optionId: string) => pollService.vote(id!, { optionId }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['poll', id] });
      await refetchResults();
      setShowResults(true);
      setHasVoted(true);
    },
    onError: async (error: any) => {
      // If already voted, just show results
      if (error?.response?.data?.message?.includes('already voted')) {
        await refetchResults();
        setShowResults(true);
        setHasVoted(true);
      }
    },
  });

  const handleVote = () => {
    if (selectedOption && !hasVoted && !isExpired) {
      voteMutation.mutate(selectedOption);
    }
  };

  const handleViewResults = async () => {
    await refetchResults();
    setShowResults(true);
  };

  const formatTimeRemaining = () => {
    if (!poll) return '';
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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error || !poll) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Poll not found</h2>
          <button onClick={() => navigate('/polls')} className="btn-primary">
            Back to Polls
          </button>
        </div>
      </div>
    );
  }

  const displayData = showResults && results ? results : poll;

  return (
    <div className="min-h-screen bg-dark">
      {/* Header */}
      <header className="border-b border-gray-800 bg-dark-card">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate('/polls')}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-4"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Polls
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="card">
          {/* Poll Header */}
          <div className="mb-6">
            <div className="flex items-start justify-between mb-4">
              <h1 className="text-3xl font-bold">{poll.title}</h1>
              {poll.isPublic ? (
                <span className="px-3 py-1 bg-primary/10 text-primary text-sm font-medium rounded-full">
                  Public
                </span>
              ) : (
                <span className="px-3 py-1 bg-secondary/10 text-secondary text-sm font-medium rounded-full">
                  Private
                </span>
              )}
            </div>
            {poll.description && (
              <p className="text-gray-400 mb-4">{poll.description}</p>
            )}
            <div className="flex items-center gap-6 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>{poll.createdBy.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className={isExpired ? 'text-red-400' : ''}>{formatTimeRemaining()}</span>
              </div>
              {showResults && results && (
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <span>{results.totalVotes} total votes</span>
                </div>
              )}
            </div>
          </div>

          {/* Options */}
          <div className="space-y-4">
            {!showResults && !isExpired && !hasVoted ? (
              // Voting Mode
              <>
                <h3 className="text-lg font-semibold mb-4">Cast Your Vote</h3>
                {displayData.options.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setSelectedOption(option.id!)}
                    disabled={voteMutation.isPending}
                    className={`w-full p-4 rounded-lg border-2 transition-all text-left disabled:opacity-50 ${
                      selectedOption === option.id
                        ? 'border-primary bg-primary/10'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedOption === option.id
                            ? 'border-primary bg-primary'
                            : 'border-gray-600'
                        }`}
                      >
                        {selectedOption === option.id && (
                          <div className="w-2 h-2 rounded-full bg-white"></div>
                        )}
                      </div>
                      <span className="font-medium">{option.text}</span>
                    </div>
                  </button>
                ))}
                <button
                  onClick={handleVote}
                  disabled={!selectedOption || voteMutation.isPending}
                  className="btn-primary w-full mt-6"
                >
                  {voteMutation.isPending ? 'Submitting Vote...' : 'Submit Vote'}
                </button>
              </>
            ) : (
              // Results Mode
              <>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold">Poll Results</h3>
                  {!isExpired && !showResults && (
                    <button
                      onClick={handleViewResults}
                      className="text-sm text-primary hover:underline"
                    >
                      View Results
                    </button>
                  )}
                </div>

                {/* Bar Chart Visualization */}
                {results && results.options.length > 0 && (
                  <div className="mb-8 bg-dark-lighter p-6 rounded-lg">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={results.options}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis 
                          dataKey="text" 
                          stroke="#9ca3af"
                          tick={{ fill: '#9ca3af', fontSize: 12 }}
                          angle={-15}
                          textAnchor="end"
                          height={80}
                        />
                        <YAxis 
                          stroke="#9ca3af"
                          tick={{ fill: '#9ca3af' }}
                          label={{ value: 'Votes', angle: -90, position: 'insideLeft', fill: '#9ca3af' }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#1f2937', 
                            border: '1px solid #374151',
                            borderRadius: '0.5rem',
                            color: '#fff'
                          }}
                          formatter={(value: any, name: string) => {
                            if (name === 'voteCount') {
                              return [value, 'Votes'];
                            }
                            return [value + '%', 'Percentage'];
                          }}
                        />
                        <Legend 
                          wrapperStyle={{ paddingTop: '20px' }}
                          iconType="circle"
                        />
                        <Bar dataKey="voteCount" fill="#6366f1" name="Votes" radius={[8, 8, 0, 0]}>
                          {results.options.map((_option, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                    <div className="mt-4 text-center text-sm text-gray-400">
                      {results.isPublic ? (
                        <span>Percentage based on total votes cast</span>
                      ) : (
                        <span>Percentage based on assigned users ({results.baseCount} users)</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Detailed Results List */}
                {(results?.options || displayData.options).map((option, index) => {
                  const percentage = option.percentage || 0;
                  const voteCount = option.voteCount || 0;
                  const isUserChoice = results?.userVotedOptionId === option.id;
                  return (
                    <div 
                      key={option.id} 
                      className={`p-4 rounded-lg mb-3 ${
                        isUserChoice ? 'bg-primary/20 border-2 border-primary' : 'bg-dark-lighter'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{option.text}</span>
                          {isUserChoice && (
                            <span className="text-xs bg-primary text-white px-2 py-0.5 rounded-full">
                              Your Vote
                            </span>
                          )}
                        </div>
                        <span className="text-sm text-gray-400">
                          {voteCount} {voteCount === 1 ? 'vote' : 'votes'} ({percentage.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="w-full bg-dark rounded-full h-3 overflow-hidden">
                        <div
                          className="h-full transition-all duration-500"
                          style={{ 
                            width: `${percentage}%`,
                            background: CHART_COLORS[index % CHART_COLORS.length]
                          }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>

          {/* Error Message */}
          {voteMutation.isError && (
            <div className="mt-4 bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg">
              {(voteMutation.error as any)?.response?.data?.message || 'Failed to submit vote'}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
