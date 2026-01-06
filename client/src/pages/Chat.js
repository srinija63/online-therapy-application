import React, { useState, useEffect, useRef } from 'react';
import { chatAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  PaperAirplaneIcon,
  PlusIcon,
  HeartIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [crisisDetected, setCrisisDetected] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    startNewSession();
  }, []);

  const startNewSession = async () => {
    try {
      const response = await chatAPI.startSession();
      setSessionId(response.data.session.session_id);
      setMessages([]);
      setCrisisDetected(false);
    } catch (error) {
      console.error('Start session error:', error);
      toast.error('Failed to start new chat session');
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    
    if (!inputMessage.trim() || isLoading) {
      return;
    }

    const userMessage = inputMessage.trim();
    setInputMessage('');
    
    // Add user message to UI immediately
    const newUserMessage = {
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newUserMessage]);

    try {
      setIsLoading(true);
      const response = await chatAPI.sendMessage({
        message: userMessage,
        session_id: sessionId
      });

      const { message, is_crisis_response, crisis_resources, sentiment, sentiment_score } = response.data;

      // Add AI response to UI
      const aiMessage = {
        role: 'assistant',
        content: message,
        timestamp: new Date(),
        is_crisis_response: is_crisis_response || false,
        crisis_resources: crisis_resources,
        sentiment: sentiment,
        sentiment_score: sentiment_score
      };
      
      setMessages(prev => [...prev, aiMessage]);
      
      if (is_crisis_response) {
        setCrisisDetected(true);
        toast.error('Crisis indicators detected. Please seek professional help immediately.');
      }
    } catch (error) {
      console.error('Send message error:', error);
      toast.error('Failed to send message');
      
      // Add error message to UI
      const errorMessage = {
        role: 'assistant',
        content: 'I apologize, but I\'m having trouble responding right now. Please try again.',
        timestamp: new Date(),
        is_error: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return 'text-success-600';
      case 'negative':
        return 'text-danger-600';
      case 'crisis':
        return 'text-danger-700';
      default:
        return 'text-gray-600';
    }
  };

  const getSentimentIcon = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return '😊';
      case 'negative':
        return '😔';
      case 'crisis':
        return '🚨';
      default:
        return '😐';
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">AI Chat Companion</h1>
          <p className="text-sm text-gray-500">
            Your empathetic AI companion for emotional support
          </p>
        </div>
        <button
          onClick={startNewSession}
          className="btn-secondary inline-flex items-center"
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          New Chat
        </button>
      </div>

      {/* Crisis Alert */}
      {crisisDetected && (
        <div className="bg-danger-50 border-l-4 border-danger-400 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <ExclamationTriangleIcon className="h-5 w-5 text-danger-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-danger-800">
                Crisis Support Resources
              </h3>
              <div className="mt-2 text-sm text-danger-700">
                <p>If you're having thoughts of self-harm, please reach out for help immediately:</p>
                <ul className="mt-2 list-disc list-inside space-y-1">
                  <li>National Suicide Prevention Lifeline: <strong>988</strong></li>
                  <li>Crisis Text Line: Text <strong>HOME</strong> to 741741</li>
                  <li>Emergency Services: <strong>911</strong></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto h-12 w-12 bg-primary-100 rounded-full flex items-center justify-center mb-4">
              <HeartIcon className="h-6 w-6 text-primary-600" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Welcome to your AI companion
            </h3>
            <p className="text-gray-500 mb-4">
              I'm here to listen and provide emotional support. How are you feeling today?
            </p>
            <div className="text-sm text-gray-400">
              <p>Try starting with:</p>
              <ul className="mt-2 space-y-1">
                <li>"I'm feeling overwhelmed today"</li>
                <li>"I need help with anxiety"</li>
                <li>"I want to talk about my day"</li>
              </ul>
            </div>
          </div>
        ) : (
          messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.role === 'user'
                    ? 'bg-primary-600 text-white'
                    : message.is_crisis_response
                    ? 'bg-danger-100 text-danger-800 border border-danger-200'
                    : message.is_error
                    ? 'bg-gray-100 text-gray-600'
                    : 'bg-gray-100 text-gray-900'
                }`}
              >
                <div className="whitespace-pre-wrap">
                  {typeof message.content === 'string'
                    ? message.content
                    : Array.isArray(message.content)
                      ? message.content.join('\n')
                      : (message.content?.label ?? message.content?.value ?? JSON.stringify(message.content))}
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs opacity-75">
                    {formatTime(message.timestamp)}
                  </span>
                  {message.sentiment && (
                    <span className={`text-xs ${getSentimentColor(message.sentiment)}`}>
                      {getSentimentIcon(message.sentiment)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg">
              <div className="flex items-center space-x-2">
                <LoadingSpinner size="sm" text="" />
                <span className="text-sm">AI is thinking...</span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 bg-white p-4">
        <form onSubmit={sendMessage} className="flex space-x-4">
          <div className="flex-1">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Type your message here..."
              className="form-input"
              disabled={isLoading}
            />
          </div>
          <button
            type="submit"
            disabled={!inputMessage.trim() || isLoading}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <PaperAirplaneIcon className="h-4 w-4" />
          </button>
        </form>
        
        <div className="mt-2 text-xs text-gray-500">
          <p>
            This AI companion is designed for emotional support and general wellness guidance. 
            It is not a replacement for professional mental health care.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Chat;

