const express = require('express');
const { body, validationResult } = require('express-validator');
const { models } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const sentimentAnalysis = require('../services/sentimentAnalysis');
const openaiService = require('../services/openaiService');

const router = express.Router();

// Start new chat session
router.post('/start', authenticateToken, async (req, res) => {
  try {
    const sessionId = `chat_${req.user._id}_${Date.now()}`;
    
    // Create new chat session
    const chatSession = await models.Chatbot.create({
      user_id: req.user._id,
      session_id: sessionId,
      conversation: [],
      context: {
        user_name: req.user.name,
        user_preferences: req.user.preferences
      }
    });

    res.status(201).json({
      message: 'Chat session started',
      session: {
        id: chatSession._id,
        session_id: chatSession.session_id,
        started_at: chatSession.createdAt
      }
    });
  } catch (error) {
    console.error('Start chat session error:', error);
    res.status(500).json({
      error: 'Failed to start chat session',
      message: error.message
    });
  }
});

// Send message to chatbot
router.post('/send', authenticateToken, [
  body('message').trim().isLength({ min: 1, max: 1000 }).withMessage('Message must be 1-1000 characters'),
  body('session_id').optional().isString().withMessage('Session ID must be string')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { message, session_id } = req.body;

    // Find or create chat session
    let chatSession;
    if (session_id) {
      chatSession = await models.Chatbot.findOne({
        session_id: session_id,
        user_id: req.user._id,
        is_active: true
      });
    }

    if (!chatSession) {
      // Create new session if none exists
      const newSessionId = `chat_${req.user._id}_${Date.now()}`;
      chatSession = await models.Chatbot.create({
        user_id: req.user._id,
        session_id: newSessionId,
        conversation: [],
        context: {
          user_name: req.user.name,
          user_preferences: req.user.preferences
        }
      });
    }

    // Analyze sentiment of user message
    const sentimentResult = sentimentAnalysis.analyzeSentiment(message);
    
    // Check for crisis indicators
    if (sentimentResult.crisisIndicators.length > 0) {
      console.log(`🚨 Crisis indicators detected in chat for user ${req.user._id}:`, sentimentResult.crisisIndicators);
      
      // Generate crisis response
      const crisisResponse = await openaiService.generateCrisisResponse(message, sentimentResult.crisisIndicators);
      
      // Update conversation
      const updatedConversation = [
        ...chatSession.conversation,
        { role: 'user', content: message, timestamp: new Date() },
        { role: 'assistant', content: crisisResponse.message, timestamp: new Date(), is_crisis_response: true }
      ];

      await models.Chatbot.findByIdAndUpdate(chatSession._id, {
        conversation: updatedConversation,
        crisis_detected: true,
        sentiment_score: sentimentResult.score
      });

      return res.json({
        message: crisisResponse.message,
        session_id: chatSession.session_id,
        is_crisis_response: true,
        crisis_resources: crisisResponse.crisisResources,
        requires_immediate_attention: crisisResponse.requiresImmediateAttention
      });
    }

    // Get user context for personalized response
    const userContext = {
      name: req.user.name || 'User',
      recentMood: await getRecentMood(req.user._id),
      journalCount: await getJournalCount(req.user._id),
      lastActivity: req.user.last_login || new Date()
    };

    // Generate AI response
    let aiResponse;
    try {
      console.log('Generating AI response for message:', message);
      console.log('User context:', userContext);
      aiResponse = await openaiService.generateChatResponse(
        message,
        chatSession.conversation,
        userContext
      );
      console.log('AI response generated successfully:', aiResponse.message);
    } catch (error) {
      console.error('OpenAI API error details:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      // Fallback response if OpenAI fails
      aiResponse = {
        message: generateFallbackResponse(message, userContext),
        usage: null
      };
    }

    // Update conversation
    const updatedConversation = [
      ...chatSession.conversation,
      { role: 'user', content: message, timestamp: new Date() },
      { role: 'assistant', content: aiResponse.message, timestamp: new Date() }
    ];

    // Derive a title from the first user message if not set
    const derivedTitle = chatSession.title || (message || '').trim().slice(0, 60);

    await models.Chatbot.findByIdAndUpdate(chatSession._id, {
      conversation: updatedConversation,
      queries: message,
      sentiment_score: sentimentResult.score,
      ...(derivedTitle ? { title: derivedTitle } : {})
    });

    // Create mood analysis for the conversation
    if (sentimentResult.score !== 0) {
      await models.MoodAnalysis.create({
        user_id: req.user._id,
        chat_id: chatSession._id,
        sentiment: sentimentResult.sentiment,
        sentiment_score: sentimentResult.score,
        emotions: sentimentResult.emotions,
        keywords: sentimentResult.keywords,
        crisis_indicators: sentimentResult.crisisIndicators,
        analysis_method: 'naive_bayes',
        confidence_score: sentimentResult.confidence,
        raw_text: message
      });
    }

    res.json({
      message: aiResponse.message,
      session_id: chatSession.session_id,
      sentiment: sentimentResult.sentiment,
      sentiment_score: sentimentResult.score,
      usage: aiResponse.usage
    });
  } catch (error) {
    console.error('Send chat message error:', error);
    res.status(500).json({
      error: 'Failed to send message',
      message: error.message
    });
  }
});

// Get chat history
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const { session_id, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = { user_id: req.user._id };
    if (session_id) {
      query.session_id = session_id;
    }

    const chats = await models.Chatbot.find(query)
      .sort({ createdAt: -1 })
      .select('_id session_id title conversation sentiment_score crisis_detected createdAt updatedAt')
      .populate('moodAnalyses', 'sentiment sentiment_score emotions keywords processed_at');

    // Filter out chats with 0 messages
    const nonEmptyChats = chats.filter(c => Array.isArray(c.conversation) && c.conversation.length > 0);

    // Apply pagination after filtering
    const pagedChats = nonEmptyChats.slice(parseInt(offset), parseInt(offset) + parseInt(limit));
    const totalChats = nonEmptyChats.length;

    res.json({
      chats: pagedChats,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalChats / limit),
        totalChats: totalChats,
        hasNext: offset + limit < totalChats,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({
      error: 'Failed to fetch chat history',
      message: error.message
    });
  }
});

// Get specific chat session
router.get('/session/:session_id', authenticateToken, async (req, res) => {
  try {
    const { session_id } = req.params;

    const chatSession = await models.Chatbot.findOne({
      session_id: session_id,
      user_id: req.user._id
    }).populate('moodAnalyses', 'sentiment sentiment_score emotions keywords processed_at');

    if (!chatSession) {
      return res.status(404).json({
        error: 'Chat session not found'
      });
    }

    res.json({ chat: chatSession });
  } catch (error) {
    console.error('Get chat session error:', error);
    res.status(500).json({
      error: 'Failed to fetch chat session',
      message: error.message
    });
  }
});

// End chat session
router.put('/end/:session_id', authenticateToken, async (req, res) => {
  try {
    const { session_id } = req.params;

    const chatSession = await models.Chatbot.findOne({
      session_id: session_id,
      user_id: req.user._id,
      is_active: true
    });

    if (!chatSession) {
      return res.status(404).json({
        error: 'Active chat session not found'
      });
    }

    await models.Chatbot.findByIdAndUpdate(chatSession._id, {
      is_active: false,
      ended_at: new Date()
    });

    res.json({
      message: 'Chat session ended successfully'
    });
  } catch (error) {
    console.error('End chat session error:', error);
    res.status(500).json({
      error: 'Failed to end chat session',
      message: error.message
    });
  }
});

// Get chat statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Get chat sessions in period
    const chats = await models.Chatbot.find({
      user_id: req.user._id,
      createdAt: {
        $gte: startDate
      }
    }).populate('moodAnalyses', 'sentiment sentiment_score');

    // Calculate statistics
    const stats = {
      totalSessions: chats.length,
      totalMessages: chats.reduce((sum, chat) => sum + (chat.conversation?.length || 0), 0),
      averageMessagesPerSession: chats.length > 0 ? 
        chats.reduce((sum, chat) => sum + (chat.conversation?.length || 0), 0) / chats.length : 0,
      crisisDetected: chats.filter(chat => chat.crisis_detected).length,
      averageSentimentScore: chats.reduce((sum, chat) => sum + (chat.sentiment_score || 0), 0) / chats.length || 0,
      period: period
    };

    res.json({ stats });
  } catch (error) {
    console.error('Get chat stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch chat statistics',
      message: error.message
    });
  }
});

// Helper functions
async function getRecentMood(userId) {
  try {
    const recentAnalysis = await models.MoodAnalysis.findOne({
      user_id: userId
    }).sort({ processed_at: -1 }).select('sentiment sentiment_score');
    
    return recentAnalysis ? recentAnalysis.sentiment : 'unknown';
  } catch (error) {
    console.error('Get recent mood error:', error);
    return 'unknown';
  }
}

function generateFallbackResponse(message, userContext) {
  const lowerMessage = message.toLowerCase();
  const name = userContext.name || 'there';
  
  // Greeting responses
  if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
    return `Hello ${name}! I'm here to listen and support you. How are you feeling today?`;
  }
  
  // How are you responses
  if (lowerMessage.includes('how are you') || lowerMessage.includes('how do you feel')) {
    return `I'm doing well, thank you for asking! I'm here to help you process your thoughts and feelings. What's on your mind today?`;
  }
  
  // Day-related responses
  if (lowerMessage.includes('day') || lowerMessage.includes('today')) {
    return `I'd love to hear about your day, ${name}. What was the most significant part of it for you?`;
  }
  
  // Feeling/emotion responses
  if (lowerMessage.includes('feel') || lowerMessage.includes('feeling') || lowerMessage.includes('emotion')) {
    return `I understand you're processing some feelings right now. Can you tell me more about what you're experiencing? I'm here to listen without judgment.`;
  }
  
  // Stress/anxiety responses
  if (lowerMessage.includes('stress') || lowerMessage.includes('anxious') || lowerMessage.includes('worried')) {
    return `It sounds like you're dealing with some stress or anxiety. That's completely understandable. What's been weighing on your mind lately?`;
  }
  
  // Sadness responses
  if (lowerMessage.includes('sad') || lowerMessage.includes('down') || lowerMessage.includes('depressed')) {
    return `I'm sorry to hear you're feeling down. Your feelings are valid, and it's okay to not be okay sometimes. Would you like to talk about what's been bothering you?`;
  }
  
  // Happiness responses
  if (lowerMessage.includes('happy') || lowerMessage.includes('good') || lowerMessage.includes('great') || lowerMessage.includes('excited')) {
    return `That's wonderful to hear! I'm glad you're feeling positive. What's bringing you joy right now?`;
  }
  
  // Help responses
  if (lowerMessage.includes('help') || lowerMessage.includes('advice')) {
    return `I'm here to help you work through your thoughts and feelings. Sometimes just talking about what's on your mind can be really helpful. What would you like to explore together?`;
  }
  
  // Default response
  return `Thank you for sharing that with me, ${name}. I'm listening and here to support you. Can you tell me more about what you're thinking or feeling right now?`;
}

async function getJournalCount(userId) {
  try {
    const count = await models.Journal.countDocuments({
      user_id: userId
    });
    
    return count;
  } catch (error) {
    console.error('Get journal count error:', error);
    return 0;
  }
}

module.exports = router;

