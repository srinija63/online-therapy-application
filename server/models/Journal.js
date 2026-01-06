const mongoose = require('mongoose');

const journalSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  entry: {
    type: String,
    required: [true, 'Journal entry is required'],
    trim: true,
    minlength: [10, 'Entry must be at least 10 characters'],
    maxlength: [10000, 'Entry cannot exceed 10,000 characters']
  },
  date: {
    type: Date,
    default: Date.now,
    required: true
  },
  mood_before: {
    type: Number,
    min: [1, 'Mood before must be between 1-10'],
    max: [10, 'Mood before must be between 1-10']
  },
  mood_after: {
    type: Number,
    min: [1, 'Mood after must be between 1-10'],
    max: [10, 'Mood after must be between 1-10']
  },
  tags: [{
    type: String,
    trim: true
  }],
  is_private: {
    type: Boolean,
    default: true
  },
  is_highlighted: {
    type: Boolean,
    default: false
  },
  word_count: {
    type: Number,
    default: function() {
      return this.entry ? this.entry.split(' ').length : 0;
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for mood analysis
journalSchema.virtual('moodAnalysis', {
  ref: 'MoodAnalysis',
  localField: '_id',
  foreignField: 'journal_id',
  justOne: true
});

// Virtual for user
journalSchema.virtual('user', {
  ref: 'User',
  localField: 'user_id',
  foreignField: '_id',
  justOne: true
});

// Indexes for better query performance
journalSchema.index({ user_id: 1, date: -1 });
journalSchema.index({ date: -1 });
journalSchema.index({ user_id: 1, is_private: 1 });
journalSchema.index({ tags: 1 });

// Pre-save middleware to calculate word count
journalSchema.pre('save', function(next) {
  if (this.entry) {
    this.word_count = this.entry.split(' ').length;
  }
  next();
});

module.exports = mongoose.model('Journal', journalSchema);

