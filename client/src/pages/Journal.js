import React, { useState, useEffect } from 'react';
import { journalAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  CalendarIcon,
  ExclamationTriangleIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  MinusIcon,
  BookOpenIcon,
  StarIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';

const Journal = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [formData, setFormData] = useState({
    entry: '',
    mood_before: '',
    mood_after: '',
    tags: [],
    is_private: true
  });

  useEffect(() => {
    fetchEntries();
  }, [currentPage]);

  const fetchEntries = async () => {
    try {
      setLoading(true);
      const response = await journalAPI.getEntries({
        page: currentPage,
        limit: 10,
        sort: 'desc'
      });
      setEntries(response.data.entries);
      setTotalPages(response.data.pagination.totalPages);
    } catch (error) {
      console.error('Fetch entries error:', error);
      toast.error('Failed to load journal entries');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchEntries();
      return;
    }

    try {
      setLoading(true);
      const response = await journalAPI.searchEntries({
        q: searchQuery,
        page: 1,
        limit: 10
      });
      setEntries(response.data.entries);
      setTotalPages(response.data.pagination.totalPages);
    } catch (error) {
      console.error('Search error:', error);
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.entry.trim()) {
      toast.error('Please write something in your journal entry');
      return;
    }

    try {
      // Build payload without empty numeric fields so server validation passes
      const payload = {
        entry: formData.entry.trim(),
        tags: Array.isArray(formData.tags) ? formData.tags : [],
        is_private: !!formData.is_private,
      };
      if (formData.mood_before !== '' && formData.mood_before !== null && formData.mood_before !== undefined) {
        payload.mood_before = Number(formData.mood_before);
      }
      if (formData.mood_after !== '' && formData.mood_after !== null && formData.mood_after !== undefined) {
        payload.mood_after = Number(formData.mood_after);
      }

      if (editingEntry) {
        await journalAPI.updateEntry(editingEntry.id, payload);
        toast.success('Journal entry updated successfully');
      } else {
        await journalAPI.createEntry(payload);
        toast.success('Journal entry created successfully');
      }
      
      setShowModal(false);
      setEditingEntry(null);
      setFormData({
        entry: '',
        mood_before: '',
        mood_after: '',
        tags: [],
        is_private: true
      });
      fetchEntries();
    } catch (error) {
      console.error('Submit error:', error);
      toast.error('Failed to save journal entry');
    }
  };

  const handleEdit = (entry) => {
    setEditingEntry(entry);
    setFormData({
      entry: entry.entry,
      mood_before: entry.mood_before || '',
      mood_after: entry.mood_after || '',
      tags: entry.tags || [],
      is_private: entry.is_private
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this journal entry?')) {
      return;
    }

    try {
      await journalAPI.deleteEntry(id);
      toast.success('Journal entry deleted successfully');
      fetchEntries();
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete journal entry');
    }
  };

  const toggleHighlight = async (id, currentHighlightStatus) => {
    try {
      await journalAPI.toggleHighlight(id);
      // Update the entry in local state
      setEntries(prevEntries =>
        prevEntries.map(entry =>
          entry.id === id
            ? { ...entry, is_highlighted: !currentHighlightStatus }
            : entry
        )
      );
      toast.success(currentHighlightStatus ? 'Removed from highlights' : 'Added to highlights');
    } catch (error) {
      console.error('Toggle highlight error:', error);
      toast.error('Failed to update highlight status');
    }
  };

  const getMoodIcon = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return <ArrowTrendingUpIcon className="h-5 w-5 text-success-500" />;
      case 'negative':
        return <ArrowTrendingDownIcon className="h-5 w-5 text-danger-500" />;
      case 'crisis':
        return <ExclamationTriangleIcon className="h-5 w-5 text-danger-600" />;
      default:
        return <MinusIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  const getMoodColor = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return 'text-success-600 bg-success-50 border-success-200';
      case 'negative':
        return 'text-danger-600 bg-danger-50 border-danger-200';
      case 'crisis':
        return 'text-danger-700 bg-danger-100 border-danger-300';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading && entries.length === 0) {
    return <LoadingSpinner text="Loading journal entries..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Journal</h1>
          <p className="mt-1 text-sm text-gray-500">
            Express your thoughts and track your emotional journey
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="mt-4 sm:mt-0 btn-primary inline-flex items-center"
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          New Entry
        </button>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search your journal entries..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            className="form-input pl-10"
          />
        </div>
        <button
          onClick={handleSearch}
          className="btn-secondary"
        >
          Search
        </button>
      </div>

      {/* Entries List */}
      <div className="space-y-4">
        {entries.length === 0 ? (
          <div className="text-center py-12">
            <BookOpenIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No journal entries yet</h3>
            <p className="text-gray-500 mb-4">Start your mental wellness journey by writing your first entry.</p>
            <button
              onClick={() => setShowModal(true)}
              className="btn-primary inline-flex items-center"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Write your first entry
            </button>
          </div>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className="card relative">
              <div className="absolute top-4 right-4">
                <button
                  onClick={() => toggleHighlight(entry.id, entry.is_highlighted)}
                  className={`transition-colors ${
                    entry.is_highlighted
                      ? 'text-yellow-500 hover:text-yellow-600'
                      : 'text-gray-300 hover:text-yellow-500'
                  }`}
                  title={entry.is_highlighted ? 'Remove from highlights' : 'Add to highlights'}
                >
                  {entry.is_highlighted ? (
                    <StarIconSolid className="h-6 w-6" />
                  ) : (
                    <StarIcon className="h-6 w-6" />
                  )}
                </button>
              </div>
              <div className="flex items-start justify-between pr-10">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-500 flex items-center">
                      <CalendarIcon className="h-4 w-4 mr-1" />
                      {formatDate(entry.date)}
                    </span>
                    {entry.moodAnalysis && (
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getMoodColor(entry.moodAnalysis.sentiment)}`}>
                        {getMoodIcon(entry.moodAnalysis.sentiment)}
                        <span className="ml-1 capitalize">{entry.moodAnalysis.sentiment}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-gray-700 whitespace-pre-wrap">{entry.entry}</p>
                  {entry.tags && entry.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {entry.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                  {/* Intentionally hide numeric mood scores; sentiment is determined via NLP on text */}
                </div>
                <div className="ml-4 flex space-x-2">
                  <button
                    onClick={() => handleEdit(entry)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <PencilIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {entry.moodAnalysis && (
                <div className="mt-3 border-t pt-3">
                  <details>
                    <summary className="text-sm text-gray-700 cursor-pointer">Analysis details</summary>
                    <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div>
                        <div className="text-gray-600">Sentiment score:</div>
                        <div className="font-medium">{typeof entry.moodAnalysis.sentiment_score === 'number' ? entry.moodAnalysis.sentiment_score.toFixed(2) : 'N/A'}</div>
                      </div>
                      <div>
                        <div className="text-gray-600">Method:</div>
                        <div className="font-medium capitalize">{entry.moodAnalysis.analysis_method || 'naive_bayes'}</div>
                      </div>
                      {entry.moodAnalysis.confidence_score !== undefined && (
                        <div>
                          <div className="text-gray-600">Confidence:</div>
                          <div className="font-medium">{(entry.moodAnalysis.confidence_score * 100).toFixed(0)}%</div>
                        </div>
                      )}
                      {Array.isArray(entry.moodAnalysis.emotions) && entry.moodAnalysis.emotions.length > 0 && (
                        <div className="md:col-span-2">
                          <div className="text-gray-600">Emotions:</div>
                          <div className="mt-1 flex flex-wrap gap-2">
                            {entry.moodAnalysis.emotions.map((e, idx) => {
                              const emotion = typeof e === 'string' ? e : (e?.emotion ?? String(e));
                              const confidence = typeof e === 'object' && e?.confidence ? `(${Math.round(e.confidence * 100)}%)` : '';
                              return (
                                <span key={idx} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                  {emotion} {confidence}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      {Array.isArray(entry.moodAnalysis.keywords) && entry.moodAnalysis.keywords.length > 0 && (
                        <div className="md:col-span-2">
                          <div className="text-gray-600">Keywords:</div>
                          <div className="mt-1 flex flex-wrap gap-2">
                            {entry.moodAnalysis.keywords.map((k, idx) => (
                              <span key={idx} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                {typeof k === 'string' ? k : k.word}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {Array.isArray(entry.moodAnalysis.crisis_indicators) && entry.moodAnalysis.crisis_indicators.length > 0 && (
                        <div className="md:col-span-2">
                          <div className="text-gray-600">Crisis indicators:</div>
                          <ul className="mt-1 list-disc list-inside text-red-700">
                            {entry.moodAnalysis.crisis_indicators.map((c, idx) => {
                              const keyword = typeof c === 'string' ? c : (c?.keyword ?? String(c));
                              const severity = typeof c === 'object' && c?.severity ? ` (${c.severity})` : '';
                              return (
                                <li key={idx}>
                                  <span className="font-medium">{keyword}</span>{severity}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                      {entry.moodAnalysis.ai_insights && (
                        <div className="md:col-span-2 bg-yellow-50 border border-yellow-100 rounded p-3">
                          <div className="text-yellow-900 font-medium">AI insights</div>
                          <pre className="mt-1 text-xs text-yellow-900 whitespace-pre-wrap">
{JSON.stringify(entry.moodAnalysis.ai_insights, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </details>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-gray-700">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowModal(false)} />
            
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleSubmit}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    {editingEntry ? 'Edit Journal Entry' : 'New Journal Entry'}
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="form-label">How are you feeling today?</label>
                      <textarea
                        value={formData.entry}
                        onChange={(e) => setFormData({ ...formData, entry: e.target.value })}
                        placeholder="Write about your thoughts, feelings, experiences, or anything on your mind..."
                        className="form-textarea h-32"
                        required
                      />
                    </div>

                    {/* Removed mood score inputs; analysis uses journal text only */}

                    <div>
                      <label className="form-label">Tags (comma-separated)</label>
                      <input
                        type="text"
                        value={formData.tags.join(', ')}
                        onChange={(e) => setFormData({ ...formData, tags: e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag) })}
                        placeholder="work, family, health, etc."
                        className="form-input"
                      />
                    </div>

                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="is_private"
                        checked={formData.is_private}
                        onChange={(e) => setFormData({ ...formData, is_private: e.target.checked })}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <label htmlFor="is_private" className="ml-2 block text-sm text-gray-900">
                        Keep this entry private
                      </label>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="submit"
                    className="btn-primary w-full sm:w-auto sm:ml-3"
                  >
                    {editingEntry ? 'Update Entry' : 'Save Entry'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingEntry(null);
                      setFormData({
                        entry: '',
                        mood_before: '',
                        mood_after: '',
                        tags: [],
                        is_private: true
                      });
                    }}
                    className="btn-secondary w-full sm:w-auto mt-3 sm:mt-0"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Journal;

