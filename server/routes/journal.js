const express = require('express');
const { body, validationResult } = require('express-validator');
const { models } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const sentimentAnalysis = require('../services/sentimentAnalysis');
const openaiService = require('../services/openaiService');

const router = express.Router();

// Get all journal entries for user
router.get('/entries', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, sort = 'desc' } = req.query;
    const offset = (page - 1) * limit;

    let entries = await models.Journal.find({ user_id: req.user._id })
      .populate('moodAnalysis', 'sentiment sentiment_score emotions keywords crisis_indicators')
      .sort({ date: sort === 'desc' ? -1 : 1 })
      .limit(parseInt(limit))
      .skip(parseInt(offset));

    // Backward compatibility: downgrade legacy 'crisis' labels that have no indicators
    // and persist the correction so the UI stops showing crisis falsely.
    await Promise.all(entries.map(async (e) => {
      const ma = e.moodAnalysis;
      if (ma && ma.sentiment === 'crisis' && (!ma.crisis_indicators || ma.crisis_indicators.length === 0)) {
        await models.MoodAnalysis.findByIdAndUpdate(ma._id, { sentiment: 'negative' });
        ma.sentiment = 'negative';
      }
    }));

    const totalEntries = await models.Journal.countDocuments({ user_id: req.user._id });

    res.json({
      entries: entries,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalEntries / limit),
        totalEntries: totalEntries,
        hasNext: offset + parseInt(limit) < totalEntries,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get journal entries error:', error);
    res.status(500).json({
      error: 'Failed to fetch journal entries',
      message: error.message
    });
  }
});

// Get specific journal entry
router.get('/entries/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const entry = await models.Journal.findOne({ 
      _id: id,
      user_id: req.user._id 
    }).populate('moodAnalysis');

    if (!entry) {
      return res.status(404).json({
        error: 'Journal entry not found'
      });
    }

    res.json({ entry });
  } catch (error) {
    console.error('Get journal entry error:', error);
    res.status(500).json({
      error: 'Failed to fetch journal entry',
      message: error.message
    });
  }
});

// Create new journal entry
router.post('/entries', authenticateToken, [
  body('entry').trim().isLength({ min: 10, max: 10000 }).withMessage('Entry must be 10-10000 characters'),
  body('mood_before').optional().isInt({ min: 1, max: 10 }).withMessage('Mood before must be 1-10'),
  body('mood_after').optional().isInt({ min: 1, max: 10 }).withMessage('Mood after must be 1-10'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('is_private').optional().isBoolean().withMessage('is_private must be boolean')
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

    const { entry, mood_before, mood_after, tags = [], is_private = true } = req.body;

    // Create journal entry
    const journalEntry = await models.Journal.create({
      user_id: req.user._id,
      entry,
      mood_before,
      mood_after,
      tags,
      is_private,
      word_count: entry.split(' ').length
    });

    // Perform sentiment analysis
    const sentimentResult = sentimentAnalysis.analyzeSentiment(entry);
    
    // Create mood analysis record
    const moodAnalysis = await models.MoodAnalysis.create({
      user_id: req.user._id,
      journal_id: journalEntry._id,
      sentiment: sentimentResult.sentiment,
      sentiment_score: sentimentResult.score,
      emotions: sentimentResult.emotions,
      keywords: sentimentResult.keywords,
      crisis_indicators: sentimentResult.crisisIndicators,
      analysis_method: 'naive_bayes',
      confidence_score: sentimentResult.confidence,
      raw_text: entry
    });

    // Check for crisis indicators
    if (sentimentResult.crisisIndicators.length > 0) {
      console.log(`🚨 Crisis indicators detected for user ${req.user._id}:`, sentimentResult.crisisIndicators);
      
      // TODO: Implement crisis alert system
      // This could send notifications, emails, or trigger other alerts
    }

    // Get AI insights if sentiment is concerning
    let aiInsights = null;
    if (sentimentResult.sentiment === 'crisis' || sentimentResult.score < -0.5) {
      try {
        aiInsights = await openaiService.analyzeEmotionalContent(entry, 'journal');
      } catch (error) {
        console.error('AI insights error:', error);
      }
    }

    // Return journal entry with analysis
    const response = {
      journal: journalEntry,
      moodAnalysis: {
        ...moodAnalysis.toJSON(),
        aiInsights
      }
    };

    // Persist AI insights if available
    if (aiInsights) {
      await models.MoodAnalysis.findByIdAndUpdate(moodAnalysis._id, { ai_insights: aiInsights, analysis_method: 'hybrid' });
      response.moodAnalysis.ai_insights = aiInsights;
      response.moodAnalysis.analysis_method = 'hybrid';
    }

    res.status(201).json({
      message: 'Journal entry created successfully',
      data: response
    });
  } catch (error) {
    console.error('Create journal entry error:', error);
    res.status(500).json({
      error: 'Failed to create journal entry',
      message: error.message
    });
  }
});

// Update journal entry
router.put('/entries/:id', authenticateToken, [
  body('entry').optional().trim().isLength({ min: 10, max: 10000 }).withMessage('Entry must be 10-10000 characters'),
  body('mood_before').optional().isInt({ min: 1, max: 10 }).withMessage('Mood before must be 1-10'),
  body('mood_after').optional().isInt({ min: 1, max: 10 }).withMessage('Mood after must be 1-10'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('is_private').optional().isBoolean().withMessage('is_private must be boolean')
], async (req, res) => {
  try {
    const { id } = req.params;
    const { entry, mood_before, mood_after, tags, is_private } = req.body;

    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    // Find journal entry
    const journalEntry = await models.Journal.findOne({ 
      _id: id,
      user_id: req.user._id 
    });

    if (!journalEntry) {
      return res.status(404).json({
        error: 'Journal entry not found'
      });
    }

    // Update journal entry
    const updateData = {};
    if (entry !== undefined) updateData.entry = entry;
    if (mood_before !== undefined) updateData.mood_before = mood_before;
    if (mood_after !== undefined) updateData.mood_after = mood_after;
    if (tags !== undefined) updateData.tags = tags;
    if (is_private !== undefined) updateData.is_private = is_private;
    if (entry !== undefined) updateData.word_count = entry.split(' ').length;

    await models.Journal.findByIdAndUpdate(id, updateData);

    // Re-analyze sentiment if entry was updated
    if (entry !== undefined) {
      const sentimentResult = sentimentAnalysis.analyzeSentiment(entry);
      
      // Update mood analysis
      const moodAnalysis = await models.MoodAnalysis.findOne({
        journal_id: journalEntry._id
      });

      if (moodAnalysis) {
        await models.MoodAnalysis.findByIdAndUpdate(moodAnalysis._id, {
          sentiment: sentimentResult.sentiment,
          sentiment_score: sentimentResult.score,
          emotions: sentimentResult.emotions,
          keywords: sentimentResult.keywords,
          crisis_indicators: sentimentResult.crisisIndicators,
          confidence_score: sentimentResult.confidence,
          raw_text: entry,
          ai_insights: undefined,
          analysis_method: 'naive_bayes'
        });
      }
    }

    res.json({
      message: 'Journal entry updated successfully',
      entry: journalEntry
    });
  } catch (error) {
    console.error('Update journal entry error:', error);
    res.status(500).json({
      error: 'Failed to update journal entry',
      message: error.message
    });
  }
});

// Delete journal entry
router.delete('/entries/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Find journal entry
    const journalEntry = await models.Journal.findOne({ 
      _id: id,
      user_id: req.user._id 
    });

    if (!journalEntry) {
      return res.status(404).json({
        error: 'Journal entry not found'
      });
    }

    // Delete associated mood analysis
    await models.MoodAnalysis.deleteMany({
      journal_id: journalEntry._id
    });

    // Delete journal entry
    await models.Journal.findByIdAndDelete(id);

    res.json({
      message: 'Journal entry deleted successfully'
    });
  } catch (error) {
    console.error('Delete journal entry error:', error);
    res.status(500).json({
      error: 'Failed to delete journal entry',
      message: error.message
    });
  }
});

// Toggle highlight status for journal entry
router.patch('/entries/:id/highlight', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Find journal entry
    const journalEntry = await models.Journal.findOne({ 
      _id: id,
      user_id: req.user._id 
    });

    if (!journalEntry) {
      return res.status(404).json({
        error: 'Journal entry not found'
      });
    }

    // Toggle highlight status
    journalEntry.is_highlighted = !journalEntry.is_highlighted;
    await journalEntry.save();

    res.json({
      message: 'Highlight status updated successfully',
      is_highlighted: journalEntry.is_highlighted
    });
  } catch (error) {
    console.error('Toggle highlight error:', error);
    res.status(500).json({
      error: 'Failed to toggle highlight status',
      message: error.message
    });
  }
});

// Get journal statistics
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

    // Get journal entries in period
    const entries = await models.Journal.find({
      user_id: req.user._id,
      date: { $gte: startDate }
    }).populate('moodAnalysis', 'sentiment sentiment_score');

    // Calculate statistics
    const stats = {
      totalEntries: entries.length,
      averageWordCount: entries.reduce((sum, entry) => sum + (entry.word_count || 0), 0) / entries.length || 0,
      sentimentDistribution: {
        positive: entries.filter(e => e.moodAnalysis?.sentiment === 'positive').length,
        negative: entries.filter(e => e.moodAnalysis?.sentiment === 'negative').length,
        neutral: entries.filter(e => e.moodAnalysis?.sentiment === 'neutral').length,
        crisis: entries.filter(e => e.moodAnalysis?.sentiment === 'crisis').length
      },
      averageSentimentScore: entries.reduce((sum, entry) => sum + (entry.moodAnalysis?.sentiment_score || 0), 0) / entries.length || 0,
      mostUsedTags: {},
      writingStreak: 0, // TODO: Implement writing streak calculation
      period: period
    };

    // Calculate most used tags
    entries.forEach(entry => {
      if (entry.tags && Array.isArray(entry.tags)) {
        entry.tags.forEach(tag => {
          stats.mostUsedTags[tag] = (stats.mostUsedTags[tag] || 0) + 1;
        });
      }
    });

    res.json({ stats });
  } catch (error) {
    console.error('Get journal stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch journal statistics',
      message: error.message
    });
  }
});

// Search journal entries
router.get('/search', authenticateToken, async (req, res) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        error: 'Search query must be at least 2 characters'
      });
    }

    const offset = (page - 1) * limit;

    const entries = await models.Journal.find({
      user_id: req.user._id,
      entry: { $regex: q, $options: 'i' }
    })
      .populate('moodAnalysis', 'sentiment sentiment_score')
      .sort({ date: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(offset));

    const totalEntries = await models.Journal.countDocuments({
      user_id: req.user._id,
      entry: { $regex: q, $options: 'i' }
    });

    res.json({
      entries: entries,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalEntries / limit),
        totalEntries: totalEntries,
        hasNext: offset + parseInt(limit) < totalEntries,
        hasPrev: page > 1
      },
      query: q
    });
  } catch (error) {
    console.error('Search journal entries error:', error);
    res.status(500).json({
      error: 'Failed to search journal entries',
      message: error.message
    });
  }
});

module.exports = router;

