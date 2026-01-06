const express = require('express');
const { models } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const openaiService = require('../services/openaiService');

const router = express.Router();

// Get mood analysis data
router.get('/analysis', authenticateToken, async (req, res) => {
  try {
    const { period = 'week', limit = 50, source = 'journal' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch (period) {
      case 'day':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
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
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // Get mood analyses (Mongoose)
    const baseQuery = {
      user_id: req.user._id,
      processed_at: { $gte: startDate }
    };
    if (source === 'journal') baseQuery.journal_id = { $ne: null };
    if (source === 'chat') baseQuery.chat_id = { $ne: null };

    const analyses = await models.MoodAnalysis.find(baseQuery)
      .sort({ processed_at: -1 })
      .limit(parseInt(limit))
      .populate('journal_id', '_id date entry')
      .populate('chat_id', '_id session_id started_at');

    // Calculate mood trends
    const moodTrends = calculateMoodTrends(analyses);
    
    // Get sentiment distribution
    const sentimentDistribution = calculateSentimentDistribution(analyses);
    
    // Get emotion patterns
    const emotionPatterns = calculateEmotionPatterns(analyses);

    // Get emotion distribution (for pie chart)
    const emotionDistribution = calculateEmotionDistribution(analyses);

    // Compute dominant emotion and score
    const dominant = calculateDominantEmotionAndScore(analyses);

    // Short summary text
    const summary = generateSummaryText(analyses, moodTrends, dominant);

    res.json({
      analyses: analyses,
      trends: moodTrends,
      distribution: sentimentDistribution,
      emotionPatterns: emotionPatterns,
      emotionDistribution: emotionDistribution,
      dominant,
      summary,
      period: period,
      totalAnalyses: analyses.length
    });
  } catch (error) {
    console.error('Get mood analysis error:', error);
    res.status(500).json({
      error: 'Failed to fetch mood analysis',
      message: error.message
    });
  }
});

// Get mood charts data
router.get('/charts', authenticateToken, async (req, res) => {
  try {
    const { chart_type = 'line', period = 'week', source = 'journal' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch (period) {
      case 'day':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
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
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // Get mood analyses for chart
    const baseQuery = {
      user_id: req.user._id,
      processed_at: { $gte: startDate }
    };
    if (source === 'journal') baseQuery.journal_id = { $ne: null };
    if (source === 'chat') baseQuery.chat_id = { $ne: null };

    const analyses = await models.MoodAnalysis.find(baseQuery)
      .sort({ processed_at: 1 })
      .select('sentiment_score sentiment emotions processed_at');

    // Generate chart data based on type
    let chartData;
    switch (chart_type) {
      case 'line':
        chartData = generateLineChartData(analyses, period);
        break;
      case 'bar':
        chartData = generateBarChartData(analyses, period);
        break;
      case 'pie':
        chartData = generatePieChartData(analyses);
        break;
      case 'radar':
        chartData = generateRadarChartData(analyses);
        break;
      case 'heatmap':
        chartData = generateHeatmapData(analyses, period);
        break;
      default:
        chartData = generateLineChartData(analyses, period);
    }

    // Get AI insights
    let aiInsights = null;
    try {
      aiInsights = await openaiService.generateMoodInsights({
        analyses: analyses,
        period: period,
        chartType: chart_type
      }, period);
    } catch (error) {
      console.error('AI insights error:', error);
    }

    res.json({
      chartData: chartData,
      aiInsights: aiInsights,
      period: period,
      chartType: chart_type,
      totalDataPoints: analyses.length
    });
  } catch (error) {
    console.error('Get mood charts error:', error);
    res.status(500).json({
      error: 'Failed to fetch mood charts',
      message: error.message
    });
  }
});

// Generate new mood chart
router.post('/charts/generate', authenticateToken, async (req, res) => {
  try {
    const { chart_type, time_period, start_date, end_date, source = 'journal' } = req.body;
    
    if (!chart_type || !time_period) {
      return res.status(400).json({
        error: 'Chart type and time period are required'
      });
    }

    // Calculate date range
    let startDate, endDate;
    if (start_date && end_date) {
      startDate = new Date(start_date);
      endDate = new Date(end_date);
    } else {
      const now = new Date();
      switch (time_period) {
        case 'day':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          endDate = now;
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          endDate = now;
          break;
        case 'month':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          endDate = now;
          break;
        case 'year':
          startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
          endDate = now;
          break;
        default:
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          endDate = now;
      }
    }

    // Get mood analyses (range)
    const baseQuery = {
      user_id: req.user._id,
      processed_at: { $gte: startDate, $lte: endDate }
    };
    if (source === 'journal') baseQuery.journal_id = { $ne: null };
    if (source === 'chat') baseQuery.chat_id = { $ne: null };

    const analyses = await models.MoodAnalysis.find(baseQuery).sort({ processed_at: 1 });

    // Generate chart data
    let chartData;
    switch (chart_type) {
      case 'line':
        chartData = generateLineChartData(analyses, time_period);
        break;
      case 'bar':
        chartData = generateBarChartData(analyses, time_period);
        break;
      case 'pie':
        chartData = generatePieChartData(analyses);
        break;
      case 'radar':
        chartData = generateRadarChartData(analyses);
        break;
      case 'heatmap':
        chartData = generateHeatmapData(analyses, time_period);
        break;
      default:
        chartData = generateLineChartData(analyses, time_period);
    }

    // Save chart to database
    const moodChart = await models.MoodChart.create({
      mood_analysis_id: analyses[0]?._id || null,
      chart_type: chart_type,
      chart_data: chartData,
      time_period: time_period,
      start_date: startDate,
      end_date: endDate,
      is_interactive: true
    });

    res.status(201).json({
      message: 'Mood chart generated successfully',
      chart: moodChart
    });
  } catch (error) {
    console.error('Generate mood chart error:', error);
    res.status(500).json({
      error: 'Failed to generate mood chart',
      message: error.message
    });
  }
});

// Get saved charts
router.get('/charts/saved', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const analysisIds = await models.MoodAnalysis.find({ user_id: req.user._id }).select('_id');
    const idList = analysisIds.map(a => a._id);

    const [charts, count] = await Promise.all([
      models.MoodChart.find({ mood_analysis_id: { $in: idList } })
        .sort({ generated_at: -1 })
        .limit(parseInt(limit))
        .skip(parseInt(offset)),
      models.MoodChart.countDocuments({ mood_analysis_id: { $in: idList } })
    ]);

    res.json({
      charts,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalCharts: count,
        hasNext: offset + parseInt(limit) < count,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get saved charts error:', error);
    res.status(500).json({
      error: 'Failed to fetch saved charts',
      message: error.message
    });
  }
});

// Helper functions for chart generation
function calculateMoodTrends(analyses) {
  if (!analyses || analyses.length < 2) return { trend: 'stable', direction: 'neutral', change: 0 };

  // Ensure chronological order (oldest -> newest) for accurate trend
  const ordered = [...analyses].sort((a, b) => new Date(a.processed_at) - new Date(b.processed_at));
  const scores = ordered.map(a => typeof a.sentiment_score === 'number' ? a.sentiment_score : 0);

  // Robust trend using simple linear regression slope over time index
  const n = scores.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  for (let i = 0; i < n; i++) {
    const x = i;
    const y = scores[i];
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  }
  const denominator = (n * sumXX - sumX * sumX) || 1; // avoid divide-by-zero
  const slope = (n * sumXY - sumX * sumY) / denominator; // per index step

  // Convert slope into approximate change across the period
  const change = slope * (n - 1);

  let trend = 'stable';
  let direction = 'neutral';
  const threshold = 0.05; // require meaningful movement across the period
  if (change > threshold) { trend = 'improving'; direction = 'positive'; }
  else if (change < -threshold) { trend = 'declining'; direction = 'negative'; }

  return { trend, direction, change };
}

function calculateSentimentDistribution(analyses) {
  const distribution = {
    positive: 0,
    negative: 0,
    neutral: 0,
    crisis: 0
  };
  
  analyses.forEach(analysis => {
    distribution[analysis.sentiment] = (distribution[analysis.sentiment] || 0) + 1;
  });
  
  return distribution;
}

function calculateEmotionPatterns(analyses) {
  const emotionCounts = {};
  
  analyses.forEach(analysis => {
    if (analysis.emotions && Array.isArray(analysis.emotions)) {
      analysis.emotions.forEach(emotion => {
        emotionCounts[emotion.emotion] = (emotionCounts[emotion.emotion] || 0) + 1;
      });
    }
  });
  
  return Object.entries(emotionCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10)
    .map(([emotion, count]) => ({ emotion, count }));
}

// Calculate emotion distribution across analyses
function calculateEmotionDistribution(analyses) {
  const counts = {};
  analyses.forEach(analysis => {
    if (analysis.emotions && Array.isArray(analysis.emotions)) {
      analysis.emotions.forEach(e => {
        counts[e.emotion] = (counts[e.emotion] || 0) + (e.confidence || 1);
      });
    }
  });
  const total = Object.values(counts).reduce((s, v) => s + v, 0) || 1;
  return Object.entries(counts)
    .map(([emotion, value]) => ({ emotion, value, percentage: value / total }))
    .sort((a, b) => b.value - a.value);
}

// Determine dominant emotion and overall score
function calculateDominantEmotionAndScore(analyses) {
  if (!analyses || analyses.length === 0) return { emotion: 'neutral', score: 0 };
  const emotionDist = calculateEmotionDistribution(analyses);
  const emotion = emotionDist[0]?.emotion || 'neutral';
  const score = analyses.reduce((s, a) => s + (a.sentiment_score || 0), 0) / analyses.length;
  return { emotion, score };
}

// Generate short summary sentence
function generateSummaryText(analyses, trends, dominant) {
  if (!analyses || analyses.length === 0) return 'No recent entries to analyze.';
  const directionWord = trends?.trend === 'improving' ? 'calmer' : trends?.trend === 'declining' ? 'more tense' : 'about the same';
  const dom = dominant?.emotion || 'neutral';
  const score = (dominant?.score || 0).toFixed(2);
  return `You seemed ${directionWord} lately, with dominant emotion ${dom} (score ${score}). Keep it up!`;
}

function generateLineChartData(analyses, period) {
  // Ensure chronological order
  const ordered = [...analyses].sort((a, b) => new Date(a.processed_at) - new Date(b.processed_at));
  const points = ordered.map(a => ({
    label: new Date(a.processed_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    value: typeof a.sentiment_score === 'number' ? a.sentiment_score : 0
  }));

  return {
    type: 'line',
    data: {
      labels: points.map(p => p.label),
      datasets: [{
        label: 'Mood Score',
        data: points, // array of {label, value} to match client expectation
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.1
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { min: -1, max: 1 }
      }
    }
  };
}

function generateBarChartData(analyses, period) {
  const sentimentCounts = calculateSentimentDistribution(analyses);
  
  return {
    type: 'bar',
    data: {
      labels: Object.keys(sentimentCounts),
      datasets: [{
        label: 'Count',
        data: Object.values(sentimentCounts),
        backgroundColor: [
          'rgba(75, 192, 192, 0.6)',
          'rgba(255, 99, 132, 0.6)',
          'rgba(255, 205, 86, 0.6)',
          'rgba(255, 159, 64, 0.6)'
        ]
      }]
    },
    options: {
      responsive: true
    }
  };
}

function generatePieChartData(analyses) {
  const sentimentCounts = calculateSentimentDistribution(analyses);
  
  return {
    type: 'pie',
    data: {
      labels: Object.keys(sentimentCounts),
      datasets: [{
        data: Object.values(sentimentCounts),
        backgroundColor: [
          'rgba(75, 192, 192, 0.6)',
          'rgba(255, 99, 132, 0.6)',
          'rgba(255, 205, 86, 0.6)',
          'rgba(255, 159, 64, 0.6)'
        ]
      }]
    },
    options: {
      responsive: true
    }
  };
}

function generateRadarChartData(analyses) {
  const emotionPatterns = calculateEmotionPatterns(analyses);
  
  return {
    type: 'radar',
    data: {
      labels: emotionPatterns.map(e => e.emotion),
      datasets: [{
        label: 'Emotion Frequency',
        data: emotionPatterns.map(e => e.count),
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        borderColor: 'rgba(75, 192, 192, 1)'
      }]
    },
    options: {
      responsive: true
    }
  };
}

function generateHeatmapData(analyses, period) {
  // Group analyses by day and hour
  const heatmapData = {};

  analyses.forEach(analysis => {
    const date = new Date(analysis.processed_at);
    const day = date.getDay();
    const hour = date.getHours();
    
    if (!heatmapData[day]) heatmapData[day] = {};
    if (!heatmapData[day][hour]) heatmapData[day][hour] = [];
    
    heatmapData[day][hour].push(analysis.sentiment_score);
  });
  
  // Calculate average scores
  const processedData = [];
  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      const scores = heatmapData[day]?.[hour] || [];
      const avgScore = scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0;
      processedData.push({
        day: day,
        hour: hour,
        value: avgScore
      });
    }
  }
  
  return {
    type: 'heatmap',
    data: processedData,
    options: {
      responsive: true
    }
  };
}

module.exports = router;

