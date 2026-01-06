const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters']
  },
  age: {
    type: Number,
    min: [13, 'Age must be at least 13'],
    max: [120, 'Age cannot exceed 120']
  },
  occupation_role: {
    type: String,
    trim: true,
    maxlength: [100, 'Occupation cannot exceed 100 characters']
  },
  is_active: {
    type: Boolean,
    default: true
  },
  last_login: {
    type: Date
  },
  crisis_alert_enabled: {
    type: Boolean,
    default: true
  },
  preferences: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'light'
    },
    notifications: {
      type: Boolean,
      default: true
    },
    daily_reminders: {
      type: Boolean,
      default: true
    },
    privacy_level: {
      type: String,
      enum: ['standard', 'high', 'maximum'],
      default: 'standard'
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for user's journals
userSchema.virtual('journals', {
  ref: 'Journal',
  localField: '_id',
  foreignField: 'user_id'
});

// Virtual for user's chats
userSchema.virtual('chats', {
  ref: 'Chatbot',
  localField: '_id',
  foreignField: 'user_id'
});

// Virtual for user's mood analyses
userSchema.virtual('moodAnalyses', {
  ref: 'MoodAnalysis',
  localField: '_id',
  foreignField: 'user_id'
});

// Virtual for user's responses
userSchema.virtual('responses', {
  ref: 'UserResponse',
  localField: '_id',
  foreignField: 'user_id'
});

// Index for better query performance
userSchema.index({ email: 1 });
userSchema.index({ is_active: 1 });
userSchema.index({ last_login: -1 });

module.exports = mongoose.model('User', userSchema);

