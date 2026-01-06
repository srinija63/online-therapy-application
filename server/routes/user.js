const express = require('express');
const { models } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const openaiService = require('../services/openaiService');

const router = express.Router();

// Get user dashboard data
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Get recent journal entries
    const recentJournals = await models.Journal.find({ user_id: userId })
      .sort({ date: -1 })
      .limit(10)
      .populate('moodAnalysis', 'sentiment sentiment_score');

    // Get highlighted journal entries (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const highlightedEntries = await models.Journal.find({ 
      user_id: userId,
      is_highlighted: true,
      date: { $gte: sevenDaysAgo }
    })
      .sort({ date: -1 })
      .limit(5)
      .populate('moodAnalysis', 'sentiment sentiment_score');

    // Get recent chat sessions
    const recentChats = await models.Chatbot.find({ user_id: userId })
      .sort({ started_at: -1 })
      .limit(3)
      .select('_id session_id sentiment_score crisis_detected started_at');

    // Get mood trends for the last week
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const moodAnalyses = await models.MoodAnalysis.find({
      user_id: userId,
      processed_at: { $gte: weekAgo }
    })
      .sort({ processed_at: 1 })
      .select('sentiment_score sentiment processed_at journal_id chat_id');

    // Calculate mood statistics
    const moodStats = calculateMoodStats(moodAnalyses);
    
    // Get daily questions for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dailyQuestions = await models.DailyQuestion.find({
      is_active: true,
      frequency: 'daily'
    })
      .sort({ priority: -1 })
      .limit(3);

    // Check which questions user has answered today
    const answeredQuestions = await models.UserResponse.find({
      user_id: userId,
      response_date: { $gte: today, $lt: tomorrow }
    })
      .populate('question_id', '_id question_text question_type');

    const answeredQuestionIds = answeredQuestions.map(r => r.question_id._id);
    const unansweredQuestions = dailyQuestions.filter(q => !answeredQuestionIds.includes(q._id));

    // Get personalized affirmations
    let affirmations = [];
    try {
      const userContext = {
        name: req.user.name,
        recentMood: moodStats.averageSentiment > 0 ? 'positive' : 'negative',
        challenges: moodStats.negativeCount > moodStats.positiveCount ? 'emotional support' : 'general wellness'
      };
      
      affirmations = await openaiService.generateAffirmations(userContext, {
        sentiment: moodStats.averageSentiment > 0 ? 'positive' : 'negative',
        emotions: moodStats.topEmotions
      });
    } catch (error) {
      console.error('Affirmations error:', error);
      affirmations = [
        "You are stronger than you know.",
        "Every day is a new opportunity to grow.",
        "You are worthy of love and happiness."
      ];
    }

    res.json({
      user: {
        id: req.user._id,
        name: req.user.name,
        preferences: req.user.preferences
      },
      recentJournals: recentJournals,
      highlightedEntries: highlightedEntries,
      recentChats: recentChats,
      moodStats: moodStats,
      dailyQuestions: {
        unanswered: unansweredQuestions,
        answered: answeredQuestions
      },
      affirmations: affirmations,
      lastActivity: req.user.last_login
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({
      error: 'Failed to fetch dashboard data',
      message: error.message
    });
  }
});

// Answer daily question
router.post('/daily-questions/answer', authenticateToken, async (req, res) => {
  try {
    const { question_id, response_text, response_value, response_choice, response_data } = req.body;

    if (!question_id) {
      return res.status(400).json({
        error: 'Question ID is required'
      });
    }

    // Verify question exists
    const question = await models.DailyQuestion.findById(question_id);
    if (!question) {
      return res.status(404).json({
        error: 'Question not found'
      });
    }

    // Check if user already answered this question today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const existingResponse = await models.UserResponse.findOne({
      user_id: req.user._id,
      question_id: question_id,
      response_date: { $gte: today, $lt: tomorrow }
    });

    if (existingResponse) {
      return res.status(409).json({
        error: 'Question already answered today'
      });
    }

    // Analyze sentiment of text response if provided
    let sentimentScore = null;
    if (response_text) {
      const sentimentAnalysis = require('../services/sentimentAnalysis');
      const sentimentResult = sentimentAnalysis.analyzeSentiment(response_text);
      sentimentScore = sentimentResult.score;
    }

    // Create user response
    const userResponse = await models.UserResponse.create({
      user_id: req.user._id,
      question_id: question_id,
      response_text: response_text || null,
      response_value: response_value || null,
      response_choice: response_choice || null,
      response_data: response_data || null,
      sentiment_score: sentimentScore,
      response_date: new Date()
    });

    res.status(201).json({
      message: 'Response saved successfully',
      response: userResponse
    });
  } catch (error) {
    console.error('Answer daily question error:', error);
    res.status(500).json({
      error: 'Failed to save response',
      message: error.message
    });
  }
});

// Get daily questions history
router.get('/daily-questions/history', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20, question_type } = req.query;
    const offset = (page - 1) * limit;

    let query = { user_id: req.user._id };
    if (question_type) {
      // We'll filter after populate
    }

    const [responses, count] = await Promise.all([
      models.UserResponse.find(query)
        .populate('question_id', '_id question_text question_type response_type category')
        .sort({ response_date: -1 })
        .limit(parseInt(limit))
        .skip(parseInt(offset)),
      models.UserResponse.countDocuments(query)
    ]);

    // Filter by question_type if specified
    let filteredResponses = responses;
    if (question_type) {
      filteredResponses = responses.filter(r => r.question_id && r.question_id.question_type === question_type);
    }

    res.json({
      responses: filteredResponses,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalResponses: count,
        hasNext: offset + parseInt(limit) < count,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get daily questions history error:', error);
    res.status(500).json({
      error: 'Failed to fetch daily questions history',
      message: error.message
    });
  }
});

// Get user statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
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

    // Get journal statistics
    const journalStats = await models.Journal.find({
      user_id: userId,
      date: { $gte: startDate }
    })
      .populate('moodAnalysis', 'sentiment sentiment_score');

    // Get chat statistics
    const chatStats = await models.Chatbot.find({
      user_id: userId,
      started_at: { $gte: startDate }
    });

    // Get daily question statistics
    const questionStats = await models.UserResponse.find({
      user_id: userId,
      response_date: { $gte: startDate }
    })
      .populate('question_id', 'question_type category');

    // Calculate comprehensive statistics
    const stats = {
      period: period,
      journals: {
        total: journalStats.length,
        averageWordCount: journalStats.reduce((sum, j) => sum + (j.word_count || 0), 0) / journalStats.length || 0,
        sentimentDistribution: calculateSentimentDistribution(journalStats.map(j => j.moodAnalysis).filter(Boolean))
      },
      chats: {
        total: chatStats.length,
        totalMessages: chatStats.reduce((sum, c) => sum + (c.conversation?.length || 0), 0),
        crisisDetected: chatStats.filter(c => c.crisis_detected).length
      },
      dailyQuestions: {
        total: questionStats.length,
        byType: calculateQuestionTypeDistribution(questionStats),
        byCategory: calculateQuestionCategoryDistribution(questionStats)
      },
      overall: {
        totalActivities: journalStats.length + chatStats.length + questionStats.length,
        averageMoodScore: calculateAverageMoodScore(journalStats.map(j => j.moodAnalysis).filter(Boolean)),
        engagementLevel: calculateEngagementLevel(journalStats.length, chatStats.length, questionStats.length)
      }
    };

    res.json({ stats });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch user statistics',
      message: error.message
    });
  }
});

// Helper functions
function calculateMoodStats(analyses) {
  if (analyses.length === 0) {
    return {
      averageSentiment: 0,
      positiveCount: 0,
      negativeCount: 0,
      neutralCount: 0,
      crisisCount: 0,
      journalCount: 0,
      chatCount: 0,
      journalPositive: 0,
      journalNegative: 0,
      chatPositive: 0,
      chatNegative: 0,
      topEmotions: [],
      trend: 'stable'
    };
  }

  const scores = analyses.map(a => a.sentiment_score);
  const sentiments = analyses.map(a => a.sentiment);
  
  const averageSentiment = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  
  const sentimentCounts = sentiments.reduce((acc, sentiment) => {
    acc[sentiment] = (acc[sentiment] || 0) + 1;
    return acc;
  }, {});

  // Source breakdown
  let journalPositive = 0, journalNegative = 0, chatPositive = 0, chatNegative = 0;
  analyses.forEach(a => {
    if (a.journal_id) {
      if (a.sentiment === 'positive') journalPositive++;
      if (a.sentiment === 'negative') journalNegative++;
    }
    if (a.chat_id) {
      if (a.sentiment === 'positive') chatPositive++;
      if (a.sentiment === 'negative') chatNegative++;
    }
  });

  // Calculate trend
  const firstHalf = scores.slice(0, Math.floor(scores.length / 2));
  const secondHalf = scores.slice(Math.floor(scores.length / 2));
  const firstAvg = firstHalf.reduce((sum, score) => sum + score, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((sum, score) => sum + score, 0) / secondHalf.length;
  const trend = secondAvg > firstAvg + 0.1 ? 'improving' : 
                secondAvg < firstAvg - 0.1 ? 'declining' : 'stable';

  return {
    averageSentiment,
    positiveCount: sentimentCounts.positive || 0,
    negativeCount: sentimentCounts.negative || 0,
    neutralCount: sentimentCounts.neutral || 0,
    crisisCount: sentimentCounts.crisis || 0,
    journalCount: analyses.filter(a => a.journal_id).length,
    chatCount: analyses.filter(a => a.chat_id).length,
    journalPositive,
    journalNegative,
    chatPositive,
    chatNegative,
    topEmotions: [], // TODO: Extract from emotion data
    trend
  };
}

function calculateSentimentDistribution(analyses) {
  const distribution = { positive: 0, negative: 0, neutral: 0, crisis: 0 };
  analyses.forEach(analysis => {
    if (analysis && analysis.sentiment) {
      distribution[analysis.sentiment] = (distribution[analysis.sentiment] || 0) + 1;
    }
  });
  return distribution;
}

function calculateQuestionTypeDistribution(responses) {
  const distribution = {};
  responses.forEach(response => {
    const type = response.question?.question_type || 'unknown';
    distribution[type] = (distribution[type] || 0) + 1;
  });
  return distribution;
}

function calculateQuestionCategoryDistribution(responses) {
  const distribution = {};
  responses.forEach(response => {
    const category = response.question?.category || 'unknown';
    distribution[category] = (distribution[category] || 0) + 1;
  });
  return distribution;
}

function calculateAverageMoodScore(analyses) {
  if (analyses.length === 0) return 0;
  const scores = analyses.map(a => a.sentiment_score).filter(score => score !== null);
  return scores.reduce((sum, score) => sum + score, 0) / scores.length;
}

function calculateEngagementLevel(journalCount, chatCount, questionCount) {
  const total = journalCount + chatCount + questionCount;
  if (total >= 20) return 'high';
  if (total >= 10) return 'medium';
  return 'low';
}

module.exports = router;

