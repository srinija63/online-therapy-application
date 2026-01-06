const mongoose = require('mongoose');

const dailyQuestionSchema = new mongoose.Schema({
  question_text: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true
  },
  question_type: {
    type: String,
    required: [true, 'Question type is required'],
    enum: {
      values: ['mood', 'energy', 'sleep', 'stress', 'gratitude', 'goal', 'reflection', 'open_ended'],
      message: 'Question type must be one of: mood, energy, sleep, stress, gratitude, goal, reflection, open_ended'
    }
  },
  response_type: {
    type: String,
    required: [true, 'Response type is required'],
    enum: {
      values: ['scale_1_10', 'yes_no', 'multiple_choice', 'text', 'emoji'],
      message: 'Response type must be one of: scale_1_10, yes_no, multiple_choice, text, emoji'
    }
  },
  options: [{
    value: {
      type: String,
      required: true
    },
    label: {
      type: String,
      required: true
    }
  }],
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: {
      values: ['wellness', 'mood', 'habits', 'relationships', 'work', 'personal', 'general'],
      message: 'Category must be one of: wellness, mood, habits, relationships, work, personal, general'
    }
  },
  priority: {
    type: Number,
    required: true,
    min: [1, 'Priority must be between 1-5'],
    max: [5, 'Priority must be between 1-5'],
    default: 1
  },
  is_active: {
    type: Boolean,
    default: true
  },
  frequency: {
    type: String,
    required: [true, 'Frequency is required'],
    enum: {
      values: ['daily', 'weekly', 'monthly', 'random'],
      message: 'Frequency must be one of: daily, weekly, monthly, random'
    },
    default: 'daily'
  },
  tags: [{
    type: String,
    trim: true
  }],
  created_by: {
    type: String,
    required: true,
    default: 'system'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for user responses
dailyQuestionSchema.virtual('responses', {
  ref: 'UserResponse',
  localField: '_id',
  foreignField: 'question_id'
});

// Indexes for better query performance
dailyQuestionSchema.index({ question_type: 1 });
dailyQuestionSchema.index({ category: 1 });
dailyQuestionSchema.index({ is_active: 1 });
dailyQuestionSchema.index({ frequency: 1 });
dailyQuestionSchema.index({ priority: -1 });
dailyQuestionSchema.index({ tags: 1 });

module.exports = mongoose.model('DailyQuestion', dailyQuestionSchema);

