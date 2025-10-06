import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pollService } from '../services/poll.service';
import type { CreatePollRequest } from '../services/poll.service';
import { authService } from '../services/auth.service';
import { invalidateAllPollQueries } from '../utils/queryHelpers';

interface CreatePollModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreatePollModal: React.FC<CreatePollModalProps> = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    isPublic: true,
    expiresInMinutes: 60,
    options: ['', ''],
    invitedUserIds: [] as string[],
  });
  const [error, setError] = useState('');

  // Fetch users for private poll invitations
  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: authService.getAllUsers,
    enabled: !formData.isPublic,
  });

  const createPollMutation = useMutation({
    mutationFn: (data: CreatePollRequest) => pollService.createPoll(data),
    onSuccess: async () => {
      console.log('Poll created successfully, refreshing all queries...');
      
      // Use utility function for comprehensive query invalidation
      // This will fetch fresh data from server including the new poll
      await invalidateAllPollQueries(queryClient);
      
      console.log('All poll queries invalidated and refreshed');
      
      onClose();
      resetForm();
    },
    onError: (err: any) => {
      console.error('Failed to create poll:', err);
      setError(err.response?.data?.message || 'Failed to create poll');
    },
  });

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      isPublic: true,
      expiresInMinutes: 60,
      options: ['', ''],
      invitedUserIds: [],
    });
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.title.trim()) {
      setError('Poll title is required');
      return;
    }

    const validOptions = formData.options.filter(opt => opt.trim());
    if (validOptions.length < 2) {
      setError('At least 2 options are required');
      return;
    }

    if (formData.expiresInMinutes < 30 || formData.expiresInMinutes > 120) {
      setError('Duration must be between 30 minutes and 2 hours');
      return;
    }

    if (!formData.isPublic && formData.invitedUserIds.length === 0) {
      setError('Please select at least one user for private poll');
      return;
    }

    const pollData: CreatePollRequest = {
      title: formData.title,
      description: formData.description || undefined,
      isPublic: formData.isPublic,
      expiresInMinutes: formData.expiresInMinutes,
      options: validOptions.map(text => ({ text })),
      invitedUserIds: formData.isPublic ? undefined : formData.invitedUserIds,
    };

    createPollMutation.mutate(pollData);
  };

  const addOption = () => {
    setFormData({ ...formData, options: [...formData.options, ''] });
  };

  const removeOption = (index: number) => {
    if (formData.options.length > 2) {
      const newOptions = formData.options.filter((_, i) => i !== index);
      setFormData({ ...formData, options: newOptions });
    }
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData({ ...formData, options: newOptions });
  };

  const toggleUserInvite = (userId: string) => {
    const isSelected = formData.invitedUserIds.includes(userId);
    const newInvitedUserIds = isSelected
      ? formData.invitedUserIds.filter(id => id !== userId)
      : [...formData.invitedUserIds, userId];
    setFormData({ ...formData, invitedUserIds: newInvitedUserIds });
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-primary">Create New Poll</h2>
              <p className="text-gray-400 text-sm mt-1">Fill in the details to create a new poll</p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">Poll Title</label>
            <input
              type="text"
              className="input-field"
              placeholder="What's your question?"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Options</label>
            <div className="space-y-3">
              {formData.options.map((option, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    className="input-field flex-1"
                    placeholder={`Option ${index + 1}`}
                    value={option}
                    onChange={(e) => updateOption(index, e.target.value)}
                  />
                  {formData.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(index)}
                      className="px-3 py-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addOption}
                className="w-full py-2.5 border-2 border-dashed border-gray-700 rounded-lg text-gray-400 hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Option
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Duration</label>
            <select
              className="input-field"
              value={formData.expiresInMinutes}
              onChange={(e) => setFormData({ ...formData, expiresInMinutes: Number(e.target.value) })}
            >
              <option value={30}>30 minutes</option>
              <option value={60}>1 hour</option>
              <option value={90}>1.5 hours</option>
              <option value={120}>2 hours</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between p-4 bg-dark-lighter rounded-lg">
              <div>
                <p className="font-medium">Public Poll</p>
                <p className="text-sm text-gray-400">Anyone can view and vote on this poll</p>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, isPublic: !formData.isPublic, invitedUserIds: [] })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  formData.isPublic ? 'bg-primary' : 'bg-gray-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    formData.isPublic ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {!formData.isPublic && (
            <div>
              <label className="block text-sm font-medium mb-2">
                Invite Users (comma-separated emails)
              </label>
              <div className="max-h-48 overflow-y-auto space-y-2 p-4 bg-dark-lighter rounded-lg">
                {users.length === 0 ? (
                  <p className="text-gray-400 text-sm">No users available</p>
                ) : (
                  users.map((user) => (
                    <label key={user.id} className="flex items-center gap-3 cursor-pointer hover:bg-dark p-2 rounded">
                      <input
                        type="checkbox"
                        checked={formData.invitedUserIds.includes(user.id)}
                        onChange={() => toggleUserInvite(user.id)}
                        className="w-4 h-4 text-primary bg-dark-lighter border-gray-700 rounded focus:ring-primary"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{user.name}</p>
                        <p className="text-xs text-gray-400">{user.email}</p>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={createPollMutation.isPending}
            className="btn-primary w-full"
          >
            {createPollMutation.isPending ? 'Creating Poll...' : 'Create Poll'}
          </button>
        </form>
      </div>
    </div>
  );
};
