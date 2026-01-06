const mongoose = require('mongoose');

const moodAnalysisSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  journal_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Journal'
  },
  chat_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chatbot'
  },
  sentiment: {
    type: String,
    required: [true, 'Sentiment is required'],
    enum: {
      values: ['positive', 'negative', 'neutral', 'mixed', 'crisis'],
      message: 'Sentiment must be one of: positive, negative, neutral, mixed, crisis'
    }
  },
  sentiment_score: {
    type: Number,
    required: [true, 'Sentiment score is required'],
    min: [-1, 'Sentiment score must be between -1 and 1'],
    max: [1, 'Sentiment score must be between -1 and 1']
  },
  emotions: [{
    emotion: {
      type: String,
      required: true
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1
    },
    keywords: [String]
  }],
  keywords: [{
    word: {
      type: String,
      required: true
    },
    frequency: {
      type: Number,
      default: 1
    }
  }],
  crisis_indicators: [{
    keyword: {
      type: String,
      required: true
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    },
    context: String
  }],
  analysis_method: {
    type: String,
    required: true,
    enum: {
      values: ['naive_bayes', 'gpt4o', 'hybrid'],
      message: 'Analysis method must be one of: naive_bayes, gpt4o, hybrid'
    },
    default: 'naive_bayes'
  },
  confidence_score: {
    type: Number,
    min: [0, 'Confidence score must be between 0 and 1'],
    max: [1, 'Confidence score must be between 0 and 1']
  },
  ai_insights: {
    type: mongoose.Schema.Types.Mixed
  },
  raw_text: {
    type: String,
    trim: true
  },
  processed_at: {
    type: Date,
    default: Date.now,
    required: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for user
moodAnalysisSchema.virtual('user', {
  ref: 'User',
  localField: 'user_id',
  foreignField: '_id',
  justOne: true
});

// Virtual for journal
moodAnalysisSchema.virtual('journal', {
  ref: 'Journal',
  localField: 'journal_id',
  foreignField: '_id',
  justOne: true
});

// Virtual for chat
moodAnalysisSchema.virtual('chat', {
  ref: 'Chatbot',
  localField: 'chat_id',
  foreignField: '_id',
  justOne: true
});

// Virtual for mood charts
moodAnalysisSchema.virtual('charts', {
  ref: 'MoodChart',
  localField: '_id',
  foreignField: 'mood_analysis_id'
});

// Indexes for better query performance
moodAnalysisSchema.index({ user_id: 1, processed_at: -1 });
moodAnalysisSchema.index({ sentiment: 1 });
moodAnalysisSchema.index({ 'crisis_indicators.keyword': 1 });
moodAnalysisSchema.index({ journal_id: 1 });
moodAnalysisSchema.index({ chat_id: 1 });
moodAnalysisSchema.index({ analysis_method: 1 });

module.exports = mongoose.model('MoodAnalysis', moodAnalysisSchema);

