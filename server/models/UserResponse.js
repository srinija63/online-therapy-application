const mongoose = require('mongoose');

const userResponseSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  question_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DailyQuestion',
    required: [true, 'Question ID is required']
  },
  response_text: {
    type: String,
    trim: true
  },
  response_value: {
    type: Number,
    min: [1, 'Response value must be at least 1'],
    max: [10, 'Response value cannot exceed 10']
  },
  response_choice: {
    type: String,
    trim: true,
    maxlength: [100, 'Response choice cannot exceed 100 characters']
  },
  response_data: {
    type: mongoose.Schema.Types.Mixed
  },
  sentiment_score: {
    type: Number,
    min: [-1, 'Sentiment score must be between -1 and 1'],
    max: [1, 'Sentiment score must be between -1 and 1']
  },
  response_date: {
    type: Date,
    default: Date.now,
    required: true
  },
  is_complete: {
    type: Boolean,
    default: true
  },
  time_taken: {
    type: Number,
    min: [0, 'Time taken cannot be negative']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for user
userResponseSchema.virtual('user', {
  ref: 'User',
  localField: 'user_id',
  foreignField: '_id',
  justOne: true
});

// Virtual for question
userResponseSchema.virtual('question', {
  ref: 'DailyQuestion',
  localField: 'question_id',
  foreignField: '_id',
  justOne: true
});

// Indexes for better query performance
userResponseSchema.index({ user_id: 1, response_date: -1 });
userResponseSchema.index({ question_id: 1 });
userResponseSchema.index({ response_date: -1 });
userResponseSchema.index({ is_complete: 1 });
userResponseSchema.index({ user_id: 1, question_id: 1, response_date: 1 });

// Compound index to prevent duplicate responses for the same question on the same day
userResponseSchema.index(
  { user_id: 1, question_id: 1, response_date: 1 },
  { unique: true, partialFilterExpression: { is_complete: true } }
);

module.exports = mongoose.model('UserResponse', userResponseSchema);

