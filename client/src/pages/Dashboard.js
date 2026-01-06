import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { userAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  BookOpenIcon,
  ChatBubbleLeftRightIcon,
  ChartBarIcon,
  PlusIcon,
  HeartIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  MinusIcon
} from '@heroicons/react/24/outline';

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await userAPI.getDashboard();
      setDashboardData(response.data);
    } catch (error) {
      console.error('Dashboard fetch error:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getMoodIcon = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return <ArrowTrendingUpIcon className="h-5 w-5 text-success-500" />;
      case 'negative':
        return <ArrowTrendingDownIcon className="h-5 w-5 text-danger-500" />;
      case 'crisis':
        return <HeartIcon className="h-5 w-5 text-danger-600" />;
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

  if (loading) {
    return <LoadingSpinner text="Loading dashboard..." />;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="mt-4 btn-primary"
        >
          Try Again
        </button>
      </div>
    );
  }

  const safeText = (v) => {
    if (v == null) return '';
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (Array.isArray(v)) return v.map(safeText).join(', ');
    if (typeof v === 'object') return String(v.label ?? v.value ?? '');
    try { return JSON.stringify(v); } catch { return String(v); }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="rounded-lg p-6 text-white bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500">
        <div className="flex items-center gap-6">
          <div className="flex-1">
            <h1 className="text-2xl font-bold mb-2">
              Welcome back, {safeText(dashboardData?.user?.name)}!
            </h1>
            <p className="text-indigo-50">
              How are you feeling today? Let's check in on your mental wellness journey.
            </p>
          </div>
          <img src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?q=80&w=500&auto=format&fit=crop" alt="wellness" className="hidden md:block w-32 h-20 object-cover rounded-md ring-1 ring-white/30" />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/journal"
          className="card-hover group cursor-pointer"
        >
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center group-hover:bg-primary-200 transition-colors">
                <BookOpenIcon className="h-6 w-6 text-primary-600" />
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Write in Journal</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Express your thoughts and feelings</p>
            </div>
          </div>
        </Link>

        <Link
          to="/chat"
          className="card-hover group cursor-pointer"
        >
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-secondary-100 rounded-lg flex items-center justify-center group-hover:bg-secondary-200 transition-colors">
                <ChatBubbleLeftRightIcon className="h-6 w-6 text-secondary-600" />
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Chat with AI</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Get emotional support and guidance</p>
            </div>
          </div>
        </Link>

        <Link
          to="/mood"
          className="card-hover group cursor-pointer"
        >
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-success-100 rounded-lg flex items-center justify-center group-hover:bg-success-200 transition-colors">
                <ChartBarIcon className="h-6 w-6 text-success-600" />
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">View Mood Analysis</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Track your emotional patterns</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Highlighted Entries */}
      {dashboardData?.highlightedEntries?.length > 0 && (
        <div className="card bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
              <HeartIcon className="h-5 w-5 text-yellow-500 mr-2" />
              Highlights of the Week
            </h2>
            <Link
              to="/journal"
              className="text-sm text-primary-600 hover:text-primary-500 font-medium"
            >
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {dashboardData.highlightedEntries.map((entry, idx) => (
              <div key={entry.id || idx} className="bg-white rounded-lg border border-yellow-200 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                    <span className="text-lg">⭐</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-500">
                        {new Date(entry.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </span>
                      {entry.moodAnalysis && (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getMoodColor(entry.moodAnalysis.sentiment)}`}>
                          {getMoodIcon(entry.moodAnalysis.sentiment)}
                          <span className="ml-1 capitalize">{entry.moodAnalysis.sentiment}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-700 line-clamp-2">{safeText(entry.entry)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Journal Entries */}
        <div className="card lg:col-span-2 min-h-64">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Journal Entries</h2>
            <Link
              to="/journal"
              className="text-sm text-primary-600 hover:text-primary-500 font-medium"
            >
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {dashboardData?.recentJournals?.length > 0 ? (
              dashboardData.recentJournals.map((entry, idx) => (
                <div key={entry.id || idx} className="border-l-4 border-primary-200 pl-4 py-2">
                  <div className="flex items-start gap-2">
                    <span className="inline-flex items-center justify-center h-5 min-w-[1.25rem] px-1 rounded-full text-[11px] font-semibold bg-primary-100 text-primary-700 select-none">{idx + 1}</span>
                    <p className="text-sm text-gray-600 line-clamp-3 flex-1">
                    {safeText(entry.entry)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-gray-500">
                      {new Date(entry.date).toLocaleDateString()}
                    </span>
                    {entry.moodAnalysis && (
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getMoodColor(entry.moodAnalysis.sentiment)}`}>
                        {getMoodIcon(entry.moodAnalysis.sentiment)}
                        <span className="ml-1 capitalize">{entry.moodAnalysis.sentiment}</span>
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-4">
                <BookOpenIcon className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No journal entries yet</p>
                <Link
                  to="/journal"
                  className="inline-flex items-center mt-2 text-primary-600 hover:text-primary-500 text-sm font-medium"
                >
                  <PlusIcon className="h-4 w-4 mr-1" />
                  Start writing
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Conversations removed per request */}
      </div>

      {/* Mood Statistics removed per request */}

      {/* Daily Questions */}
      {dashboardData?.dailyQuestions?.unanswered?.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Daily Check-in</h2>
          <div className="space-y-3">
            {dashboardData.dailyQuestions.unanswered.slice(0, 2).map((question) => (
              <div key={question.id} className="border border-gray-200 rounded-lg p-4">
                <p className="text-sm text-gray-700 mb-2">{safeText(question.question_text)}</p>
                <Link
                  to="/dashboard"
                  className="text-sm text-primary-600 hover:text-primary-500 font-medium"
                >
                  Answer this question →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Personalized Affirmations */}
      {dashboardData?.affirmations?.length > 0 && (
        <div className="card bg-gradient-to-r from-success-50 to-primary-50 border-success-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <HeartIcon className="h-5 w-5 text-success-600 mr-2" />
            Your Daily Affirmations
          </h2>
          <div className="space-y-2">
            {dashboardData.affirmations.map((affirmation, index) => (
              <p key={index} className="text-sm text-gray-700 italic">
                "{safeText(affirmation)}"
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

