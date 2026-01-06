const mongoose = require('mongoose');

const chatbotSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  session_id: {
    type: String,
    required: [true, 'Session ID is required'],
    unique: true,
    trim: true
  },
  title: {
    type: String,
    trim: true,
    maxlength: 120
  },
  queries: {
    type: String,
    trim: true
  },
  conversation: [{
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    is_crisis_response: {
      type: Boolean,
      default: false
    },
    crisis_resources: {
      type: mongoose.Schema.Types.Mixed
    },
    sentiment: {
      type: String,
      enum: ['positive', 'negative', 'neutral', 'crisis']
    },
    sentiment_score: {
      type: Number,
      min: -1,
      max: 1
    }
  }],
  context: {
    user_name: String,
    user_preferences: mongoose.Schema.Types.Mixed,
    recent_mood: String,
    journal_count: Number,
    last_activity: Date
  },
  sentiment_score: {
    type: Number,
    min: -1,
    max: 1
  },
  crisis_detected: {
    type: Boolean,
    default: false
  },
  is_active: {
    type: Boolean,
    default: true
  },
  started_at: {
    type: Date,
    default: Date.now,
    required: true
  },
  ended_at: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for user
chatbotSchema.virtual('user', {
  ref: 'User',
  localField: 'user_id',
  foreignField: '_id',
  justOne: true
});

// Virtual for mood analyses
chatbotSchema.virtual('moodAnalyses', {
  ref: 'MoodAnalysis',
  localField: '_id',
  foreignField: 'chat_id'
});

// Indexes for better query performance
chatbotSchema.index({ user_id: 1, session_id: 1 });
chatbotSchema.index({ session_id: 1 });
chatbotSchema.index({ is_active: 1 });
chatbotSchema.index({ started_at: -1 });
chatbotSchema.index({ crisis_detected: 1 });

module.exports = mongoose.model('Chatbot', chatbotSchema);
