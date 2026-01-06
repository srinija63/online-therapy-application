import React, { useState, useEffect } from 'react';
import { chatAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  ChatBubbleLeftRightIcon,
  CalendarIcon,
  ClockIcon,
  HeartIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';

const ChatHistory = () => {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChat, setSelectedChat] = useState(null);

  useEffect(() => {
    fetchChatHistory();
  }, []);

  const fetchChatHistory = async () => {
    try {
      setLoading(true);
      const response = await chatAPI.getHistory();
      setChats(response.data.chats);
    } catch (error) {
      console.error('Fetch chat history error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No date';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';
    
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  const getSentimentColor = (score) => {
    if (score > 0.1) return 'text-green-600 bg-green-50 border-green-200';
    if (score < -0.1) return 'text-red-600 bg-red-50 border-red-200';
    return 'text-gray-600 bg-gray-50 border-gray-200';
  };

  const getSentimentText = (score) => {
    if (score > 0.1) return 'Positive';
    if (score < -0.1) return 'Negative';
    return 'Neutral';
  };

  const getChatTitle = (chat) => {
    if (chat.title && chat.title.trim().length > 0) return chat.title.trim();
    const firstUserMessage = (chat.conversation || []).find(m => m.role === 'user');
    if (firstUserMessage && firstUserMessage.content) {
      const text = firstUserMessage.content.trim();
      return text.length > 60 ? text.slice(0, 60) + '…' : text;
    }
    const sessionSuffix = chat.session_id ? chat.session_id.slice(-6) : '000000';
    return `Chat #${sessionSuffix}`;
  };

  if (loading) {
    return <LoadingSpinner text="Loading chat history..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Chat History</h1>
          <p className="mt-1 text-sm text-gray-500">
            Review your conversations and emotional journey
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search your conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="form-input pl-10"
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="space-y-4">
        {chats.length === 0 ? (
          <div className="text-center py-12">
            <ChatBubbleLeftRightIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No conversations yet</h3>
            <p className="text-gray-500">Start chatting with your AI companion to see your history here.</p>
          </div>
        ) : (
          chats.map((chat) => (
            <div key={chat._id} className="card cursor-pointer hover:shadow-md transition-shadow"
                 onClick={() => setSelectedChat(selectedChat?._id === chat._id ? null : chat)}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-500 flex items-center">
                      <CalendarIcon className="h-4 w-4 mr-1" />
                      {formatDate(chat.createdAt)}
                    </span>
                    <div className="flex items-center space-x-2">
                      {chat.sentiment_score !== null && (
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getSentimentColor(chat.sentiment_score)}`}>
                          {getSentimentText(chat.sentiment_score)}
                        </span>
                      )}
                      {chat.crisis_detected && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
                          <HeartIcon className="h-3 w-3 mr-1" />
                          Crisis Support
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-gray-700">
                    <p className="font-medium mb-1">{getChatTitle(chat)}</p>
                    <p className="text-sm text-gray-500">
                      {chat.conversation?.length || 0} messages
                    </p>
                  </div>

                  {/* Conversation Preview */}
                  {chat.conversation && chat.conversation.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {chat.conversation.slice(-2).map((message, index) => (
                        <div key={index} className={`text-sm ${message.role === 'user' ? 'text-blue-600' : 'text-gray-600'}`}>
                          <span className="font-medium">{message.role === 'user' ? 'You: ' : 'AI: '}</span>
                          {message.content.length > 100 
                            ? message.content.substring(0, 100) + '...' 
                            : message.content
                          }
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Expanded Conversation */}
              {selectedChat?._id === chat._id && chat.conversation && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <h4 className="font-medium text-gray-900 mb-3">Full Conversation</h4>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {chat.conversation.map((message, index) => (
                      <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          message.role === 'user' 
                            ? 'bg-blue-500 text-white' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          <p className="text-sm">{message.content}</p>
                          <p className={`text-xs mt-1 ${
                            message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            {new Date(message.timestamp).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ChatHistory;
