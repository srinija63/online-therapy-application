const mongoose = require('mongoose');

const moodChartSchema = new mongoose.Schema({
  mood_analysis_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MoodAnalysis',
    required: [true, 'Mood analysis ID is required']
  },
  chart_type: {
    type: String,
    required: [true, 'Chart type is required'],
    enum: {
      values: ['line', 'bar', 'pie', 'radar', 'heatmap', 'timeline'],
      message: 'Chart type must be one of: line, bar, pie, radar, heatmap, timeline'
    }
  },
  chart_data: {
    type: {
      type: String,
      required: true
    },
    data: {
      labels: [String],
      datasets: [{
        label: String,
        data: [mongoose.Schema.Types.Mixed],
        backgroundColor: mongoose.Schema.Types.Mixed,
        borderColor: String,
        tension: Number
      }]
    },
    options: {
      responsive: Boolean,
      scales: mongoose.Schema.Types.Mixed,
      plugins: mongoose.Schema.Types.Mixed
    }
  },
  chart_options: {
    responsive: {
      type: Boolean,
      default: true
    },
    scales: mongoose.Schema.Types.Mixed,
    plugins: mongoose.Schema.Types.Mixed
  },
  time_period: {
    type: String,
    required: [true, 'Time period is required'],
    enum: {
      values: ['daily', 'weekly', 'monthly', 'yearly', 'custom'],
      message: 'Time period must be one of: daily, weekly, monthly, yearly, custom'
    }
  },
  start_date: {
    type: Date,
    required: [true, 'Start date is required']
  },
  end_date: {
    type: Date,
    required: [true, 'End date is required']
  },
  insights: {
    patterns: [String],
    insights: [String],
    recommendations: [String],
    positiveTrends: [String],
    areasForGrowth: [String]
  },
  is_interactive: {
    type: Boolean,
    default: true
  },
  generated_at: {
    type: Date,
    default: Date.now,
    required: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for mood analysis
moodChartSchema.virtual('moodAnalysis', {
  ref: 'MoodAnalysis',
  localField: 'mood_analysis_id',
  foreignField: '_id',
  justOne: true
});

// Indexes for better query performance
moodChartSchema.index({ mood_analysis_id: 1 });
moodChartSchema.index({ chart_type: 1 });
moodChartSchema.index({ time_period: 1 });
moodChartSchema.index({ start_date: 1, end_date: 1 });
moodChartSchema.index({ generated_at: -1 });

module.exports = mongoose.model('MoodChart', moodChartSchema);

