import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { pollService } from '../services/poll.service';
import type { Poll, UpdatePollRequest } from '../services/poll.service';
import { invalidateAllPollQueries, updatePollInCache } from '../utils/queryHelpers';

interface EditPollModalProps {
  isOpen: boolean;
  onClose: () => void;
  poll: Poll;
}

export const EditPollModal: React.FC<EditPollModalProps> = ({ isOpen, onClose, poll }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    isPublic: true,
    options: ['', ''],
  });
  const [error, setError] = useState('');

  // Initialize form data when poll changes
  useEffect(() => {
    if (poll) {
      setFormData({
        title: poll.title || '',
        description: poll.description || '',
        isPublic: poll.isPublic,
        options: poll.options?.map(opt => opt.text) || ['', ''],
      });
    }
  }, [poll]);

  const updatePollMutation = useMutation({
    mutationFn: (data: UpdatePollRequest) => pollService.updatePoll(poll.id, data),
    onSuccess: async (updatedPoll) => {
      // Use utility function for comprehensive query invalidation
      await invalidateAllPollQueries(queryClient);
      
      // Update specific poll in cache for immediate UI update
      updatePollInCache(queryClient, poll.id, updatedPoll);
      
      onClose();
      setError('');
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Failed to update poll');
    },
  });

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

    const pollData: UpdatePollRequest = {
      title: formData.title,
      description: formData.description || undefined,
      isPublic: formData.isPublic,
      options: validOptions.map(text => ({ text })),
    };

    updatePollMutation.mutate(pollData);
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

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-primary">Edit Poll</h2>
              <p className="text-gray-400 text-sm mt-1">Update poll details and options</p>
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
            <label className="block text-sm font-medium mb-2">Description (Optional)</label>
            <textarea
              className="input-field"
              placeholder="Add a description for your poll..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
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
            <div className="flex items-center justify-between p-4 bg-dark-lighter rounded-lg">
              <div>
                <p className="font-medium">Public Poll</p>
                <p className="text-sm text-gray-400">Anyone can view and vote on this poll</p>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, isPublic: !formData.isPublic })}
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

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updatePollMutation.isPending}
              className="btn-primary flex-1"
            >
              {updatePollMutation.isPending ? 'Updating Poll...' : 'Update Poll'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
