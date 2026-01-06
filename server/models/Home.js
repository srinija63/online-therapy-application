const mongoose = require('mongoose');

const homeSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [160, 'Title cannot exceed 160 characters']
  },
  slug: {
    type: String,
    required: [true, 'Slug is required'],
    unique: true,
    trim: true,
  },
  summary: {
    type: String,
    trim: true,
    maxlength: [500, 'Summary cannot exceed 500 characters']
  },
  content: {
    type: String,
    required: [true, 'Content is required'],
    trim: true,
    maxlength: [20000, 'Content cannot exceed 20,000 characters']
  },
  category: {
    type: String,
    enum: ['education', 'resource', 'tip', 'crisis', 'general'],
    default: 'general'
  },
  tags: [{
    type: String,
    trim: true
  }],
  is_active: {
    type: Boolean,
    default: true
  },
  order: {
    type: Number,
    default: 0
  },
  locale: {
    type: String,
    default: 'en'
  },
  created_by: {
    type: String,
    default: 'system'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

homeSchema.index({ slug: 1 }, { unique: true });
homeSchema.index({ is_active: 1, order: 1 });
homeSchema.index({ category: 1 });
homeSchema.index({ locale: 1 });

module.exports = mongoose.model('Home', homeSchema);


