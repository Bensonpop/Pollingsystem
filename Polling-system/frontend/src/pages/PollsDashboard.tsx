import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { pollService } from '../services/poll.service';
import { useAuth } from '../context/AuthContext';
import { PollCard } from '../components/PollCard';
import { CreatePollModal } from '../components/CreatePollModal';

export const PollsDashboard: React.FC = () => {
  const { isAdmin, logout } = useAuth();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'expired' | 'my'>('active');

  const { data: activePolls = [], isLoading: loadingActive } = useQuery({
    queryKey: ['polls'],
    queryFn: pollService.getAllPolls,
    enabled: activeTab === 'active',
    refetchInterval: 30 * 1000, // Refetch every 30 seconds for active polls
    staleTime: 10 * 1000, // Consider data stale after 10 seconds
  });

  const { data: expiredPolls = [], isLoading: loadingExpired, error: expiredError } = useQuery({
    queryKey: ['expiredPolls'],
    queryFn: pollService.getExpiredPolls,
    enabled: activeTab === 'expired',
    retry: 1,
    refetchInterval: 60 * 1000, // Refetch every minute for expired polls
    staleTime: 30 * 1000, // Consider data stale after 30 seconds
  });


  const { data: myPolls = [], isLoading: loadingMy } = useQuery({
    queryKey: ['myPolls'],
    queryFn: pollService.getMyPolls,
    enabled: activeTab === 'my' && isAdmin,
    refetchInterval: 45 * 1000, // Refetch every 45 seconds for my polls
    staleTime: 20 * 1000, // Consider data stale after 20 seconds
  });

  const getCurrentPolls = () => {
    switch (activeTab) {
      case 'active':
        return activePolls;
      case 'expired':
        return expiredPolls;
      case 'my':
        return myPolls;
      default:
        return [];
    }
  };

  const getCurrentLoading = () => {
    switch (activeTab) {
      case 'active':
        return loadingActive;
      case 'expired':
        return loadingExpired;
      case 'my':
        return loadingMy;
      default:
        return false;
    }
  };

  const polls = getCurrentPolls();
  const isLoading = getCurrentLoading();

  return (
    <div className="min-h-screen bg-dark">
      {/* Header */}
      <header className="border-b border-gray-800 bg-dark-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">
                <span className="bg-gradient-primary bg-clip-text text-transparent">
                  PollingApp
                </span>
              </h1>
              <p className="text-sm text-gray-400 mt-1">
                {isAdmin ? 'Admin Dashboard' : 'User Dashboard'}
              </p>
            </div>
            <div className="flex items-center gap-4">
              {isAdmin && (
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="btn-primary flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Create Poll
                </button>
              )}
              <button
                onClick={logout}
                className="btn-secondary flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">
            {activeTab === 'active' && 'Active Polls'}
            {activeTab === 'expired' && 'Expired Polls'}
            {activeTab === 'my' && 'My Polls'}
          </h2>
          <p className="text-gray-400">
            {activeTab === 'active' && (isAdmin 
              ? 'Manage active polls and control visibility'
              : 'Vote on active polls available to you')}
            {activeTab === 'expired' && (isAdmin 
              ? 'View results from all expired polls'
              : 'View results from expired polls you can access')}
            {activeTab === 'my' && 'View and manage polls you created'}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-gray-800">
          <button
            onClick={() => setActiveTab('active')}
            className={`pb-3 px-1 font-medium transition-colors relative ${
              activeTab === 'active' ? 'text-primary' : 'text-gray-400 hover:text-white'
            }`}
          >
            Active Polls
            {activeTab === 'active' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-primary"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('expired')}
            className={`pb-3 px-1 font-medium transition-colors relative ${
              activeTab === 'expired' ? 'text-primary' : 'text-gray-400 hover:text-white'
            }`}
          >
            Expired Polls
            {activeTab === 'expired' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-primary"></div>
            )}
          </button>
          {isAdmin && (
            <button
              onClick={() => setActiveTab('my')}
              className={`pb-3 px-1 font-medium transition-colors relative ${
                activeTab === 'my' ? 'text-primary' : 'text-gray-400 hover:text-white'
              }`}
            >
              My Polls
              {activeTab === 'my' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-primary"></div>
              )}
            </button>
          )}
        </div>

       
            
           
        {/* Error State */}
        {expiredError && activeTab === 'expired' && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-500/30 rounded-lg">
            <h4 className="text-sm font-semibold mb-2 text-red-400">Error loading expired polls:</h4>
            <p className="text-xs text-red-300">{(expiredError as any)?.message || 'Unknown error'}</p>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
          </div>
        )}

        {/* Polls List */}
        {!isLoading && (
          <>
            {/* Polls Grid */}
            {polls.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {polls.map((poll) => (
                  <PollCard key={poll.id} poll={poll} />
                ))}
              </div>
            )}

            {/* Empty State */}
            {polls.length === 0 && (
              <div className="text-center py-12">
                <svg className="w-16 h-16 mx-auto text-gray-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <h3 className="text-xl font-semibold mb-2">
                  {activeTab === 'active' && 'No active polls'}
                  {activeTab === 'expired' && 'No expired polls'}
                  {activeTab === 'my' && 'No polls created'}
                </h3>
                <p className="text-gray-400 mb-6">
                  {activeTab === 'active' && (isAdmin 
                    ? 'Create your first poll to get started'
                    : 'Check back later for new polls')}
                  {activeTab === 'expired' && (isAdmin 
                    ? 'No expired polls to display'
                    : 'No expired polls you can access')}
                  {activeTab === 'my' && 'Create your first poll to get started'}
                </p>
                {isAdmin && activeTab !== 'expired' && (
                  <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="btn-primary"
                  >
                    Create Your First Poll
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Create Poll Modal */}
      <CreatePollModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
};
