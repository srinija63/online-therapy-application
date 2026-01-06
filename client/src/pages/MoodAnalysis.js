import React, { useState, useEffect } from 'react';
import { moodAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  ChartBarIcon,
  CalendarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  MinusIcon,
  HeartIcon
} from '@heroicons/react/24/outline';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar
} from 'recharts';
import toast from 'react-hot-toast';

const MoodAnalysis = () => {
  const [moodData, setMoodData] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('week');
  const [selectedChartType, setSelectedChartType] = useState('line');
  const [aiInsights, setAiInsights] = useState(null);
  const [emotionPie, setEmotionPie] = useState([]);
  const [dominant, setDominant] = useState({ emotion: 'neutral', score: 0 });
  const [wordCloud, setWordCloud] = useState([]);
  const [wcSeed, setWcSeed] = useState(0);
  const [wcQuery, setWcQuery] = useState('');
  const [wcSelected, setWcSelected] = useState(null);
  const [wcCompact, setWcCompact] = useState(false);
  const [wcAlign, setWcAlign] = useState('left'); // left | center
  const [wcScale, setWcScale] = useState(1); // 0.6 .. 1.4 multiplier

  useEffect(() => {
    fetchMoodData();
  }, [selectedPeriod]);

  useEffect(() => {
    if (moodData) {
      fetchChartData();
    }
  }, [selectedPeriod, selectedChartType, moodData]);

  const fetchMoodData = async () => {
    try {
      setLoading(true);
      const response = await moodAPI.getAnalysis({ period: selectedPeriod });
      setMoodData(response.data);
      setEmotionPie(response.data.emotionDistribution || []);
      setDominant(response.data.dominant || { emotion: 'neutral', score: 0 });
      setWordCloud(buildWordCloudData(response.data?.analyses || []));
    } catch (error) {
      console.error('Fetch mood data error:', error);
      toast.error('Failed to load mood analysis');
    } finally {
      setLoading(false);
    }
  };

  const fetchChartData = async () => {
    try {
      const response = await moodAPI.getCharts({
        chart_type: selectedChartType,
        period: selectedPeriod
      });
      setChartData(response.data.chartData);
      setAiInsights(response.data.aiInsights);
    } catch (error) {
      console.error('Fetch chart data error:', error);
      toast.error('Failed to load chart data');
    }
  };

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return '#22c55e';
      case 'negative':
        return '#ef4444';
      case 'crisis':
        return '#dc2626';
      default:
        return '#6b7280';
    }
  };

  const getMoodIcon = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return <ArrowTrendingUpIcon className="h-5 w-5 text-success-500" />;
      case 'negative':
        return <ArrowTrendingDownIcon className="h-5 w-5 text-danger-500" />;
      case 'crisis':
        return <HeartIcon className="h-5 w-5 text-danger-600" />;
      default:
        return <MinusIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  const renderChart = () => {
    if (!chartData) return null;

    switch (selectedChartType) {
      case 'line':
        // Normalize data: support either [numbers] with labels or [{label,value}] points
        const ds = chartData.data.datasets[0];
        const raw = ds.data;
        const points = Array.isArray(raw)
          ? (typeof raw[0] === 'number'
              ? chartData.data.labels.map((label, i) => ({ label, value: raw[i] }))
              : raw)
          : [];
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={points}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" tickFormatter={(v) => String(typeof v === 'object' ? (v?.label ?? '') : v)} />
              <YAxis domain={[-1, 1]} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="value"
                stroke={ds.borderColor}
                strokeWidth={2}
                dot={{ fill: ds.borderColor, strokeWidth: 2, r: 4 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        );
      
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData.data.labels.map((label, index) => {
              const lbl = typeof label === 'object' ? (label.label ?? JSON.stringify(label)) : label;
              return {
                label: String(lbl),
                value: chartData.data.datasets[0].data[index]
              };
            })}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill={chartData.data.datasets[0].backgroundColor[0]} />
            </BarChart>
          </ResponsiveContainer>
        );
      
      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={chartData.data.labels.map((label, index) => ({
                  name: String(typeof label === 'object' ? (label.label ?? JSON.stringify(label)) : label),
                  value: chartData.data.datasets[0].data[index]
                }))}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.data.labels.map((label, index) => (
                  <Cell key={`cell-${index}`} fill={chartData.data.datasets[0].backgroundColor[index]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        );
      
      default:
        return null;
    }
  };

  const buildWordCloudData = (analyses) => {
    const freq = {};
    const STOPWORDS = new Set([
      'the','and','a','an','to','of','in','on','for','with','is','it','that','this','be','as','at','by','from','or','are','was','were','am','i','me','my','we','you','they','he','she','him','her','them','our','your','their',
      'feel','feels','feeling','feelings','felt','all','time','today'
    ]);
    analyses.forEach((a) => {
      (a.keywords || []).forEach((k) => {
        const key = (k.word || k || '').toString().trim();
        const normalized = key.toLowerCase().replace(/[^a-z\d]+/gi, '');
        if (!normalized || normalized.length < 3) return;
        if (STOPWORDS.has(normalized)) return;
        const val = k.frequency || 1;
        freq[normalized] = (freq[normalized] || 0) + val;
      });
    });
    const entries = Object.entries(freq).map(([word, value]) => ({ word, value }));
    entries.sort((a, b) => b.value - a.value);
    return entries.slice(0, 40);
  };

  const renderWordCloud = () => {
    if (!wordCloud || wordCloud.length === 0) return (
      <div className="text-gray-500">No keywords yet</div>
    );
    const max = Math.max(...wordCloud.map(w => w.value));
    const min = Math.min(...wordCloud.map(w => w.value));
    const scale = (v) => {
      if (max === min) return Math.round((wcCompact ? 16 : 20) * wcScale);
      const base = (wcCompact ? 12 : 14) * wcScale;
      const range = (wcCompact ? 12 : 18) * wcScale; // tighter range for neatness
      return base + ((v - min) / (max - min)) * range;
    };
    const colors = ['#0ea5e9','#22c55e','#f59e0b','#ef4444','#8b5cf6','#10b981','#3b82f6','#f43f5e','#84cc16','#06b6d4'];

    const items = wordCloud
      .filter((w) => (wcQuery ? w.word.toLowerCase().includes(wcQuery.toLowerCase()) : true))
      .map((w, idx) => ({ ...w, color: colors[idx % colors.length] }));

    return (
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <input
            value={wcQuery}
            onChange={(e) => setWcQuery(e.target.value)}
            placeholder="Search a word"
            className="border rounded px-2 py-1 text-sm"
          />
          <button onClick={() => setWcSeed((s) => s + 1)} className="px-2 py-1 text-sm border rounded bg-white">Shuffle</button>
          <label className="flex items-center gap-1 text-sm text-gray-700">
            <input type="checkbox" checked={wcCompact} onChange={(e) => setWcCompact(e.target.checked)} />
            Compact
          </label>
          <label className="flex items-center gap-1 text-sm text-gray-700">
            Size
            <input type="range" min="0.6" max="1.4" step="0.1" value={wcScale}
              onChange={(e) => setWcScale(parseFloat(e.target.value))} />
          </label>
          <label className="flex items-center gap-1 text-sm text-gray-700">
            Align
            <select className="border rounded px-1 py-0.5 text-sm" value={wcAlign} onChange={(e) => setWcAlign(e.target.value)}>
              <option value="left">Left</option>
              <option value="center">Center</option>
            </select>
          </label>
          <button
            onClick={() => { setWcQuery(''); setWcSelected(null); setWcCompact(false); setWcSeed((s) => s + 1); }}
            className="px-2 py-1 text-sm border rounded bg-gray-100"
            title="Reset filters"
          >
            Reset
          </button>
          {wcSelected && (
            <span className="ml-auto text-sm text-gray-700">
              Selected: <span className="font-medium">{wcSelected.word}</span> • {wcSelected.value}
              <button className="ml-2 text-primary-600" onClick={() => { navigator.clipboard.writeText(wcSelected.word); }}>Copy</button>
              <button className="ml-2 text-gray-600" onClick={() => setWcSelected(null)}>Clear</button>
            </span>
          )}
        </div>
        <div className={`flex flex-wrap gap-x-4 gap-y-2 select-none p-3 bg-white border rounded ${wcAlign === 'center' ? 'justify-center' : 'justify-start'}`}>
          {items.map((w, idx) => (
            <span
              key={w.word + idx + wcSeed}
              onClick={() => setWcSelected(w)}
              style={{ fontSize: `${Math.round(scale(w.value))}px`, color: w.color, lineHeight: 1.2, display: 'inline-block' }}
              className={`font-semibold cursor-pointer transition-colors duration-150 hover:text-gray-900 ${wcSelected?.word === w.word ? 'underline' : ''}`}
              title={`${w.word} • ${w.value}`}
            >
              {w.word}
            </span>
          ))}
        </div>
      </div>
    );
  };

  const renderEmotionPie = () => {
    if (!emotionPie || emotionPie.length === 0) return null;
    const colors = ['#22c55e','#ef4444','#3b82f6','#f59e0b','#10b981','#8b5cf6','#0ea5e9','#f43f5e','#84cc16','#06b6d4'];
    return (
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={emotionPie.map((e) => ({ name: e.emotion, value: e.value }))}
            cx="50%"
            cy="50%"
            outerRadius={100}
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            dataKey="value"
          >
            {emotionPie.map((_, idx) => (
              <Cell key={`ep-${idx}`} fill={colors[idx % colors.length]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    );
  };

  const renderScoreGauge = () => {
    const gaugeValue = Math.round(((dominant?.score || 0) + 1) * 50); // map -1..1 to 0..100
    const data = [{ name: 'score', value: gaugeValue, fill: '#22c55e' }];
    return (
      <ResponsiveContainer width="100%" height={260}>
        <RadialBarChart innerRadius="70%" outerRadius="100%" data={data} startAngle={180} endAngle={0}>
          <RadialBar minAngle={15} background clockWise dataKey="value" />
          <Tooltip />
        </RadialBarChart>
      </ResponsiveContainer>
    );
  };

  if (loading) {
    return <LoadingSpinner text="Loading mood analysis..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mood Analysis</h1>
          <p className="mt-1 text-sm text-gray-500">
            Track your emotional patterns and gain insights into your mental wellness
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Time Period</label>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="form-input"
          >
            <option value="day">Last 24 Hours</option>
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="year">Last Year</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Chart Type</label>
          <select
            value={selectedChartType}
            onChange={(e) => setSelectedChartType(e.target.value)}
            className="form-input"
          >
            <option value="line">Line Chart</option>
            <option value="bar">Bar Chart</option>
            <option value="pie">Pie Chart</option>
          </select>
        </div>
      </div>

      {/* Mood Overview */}
      {moodData && (
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div className="card text-center">
            <div className="text-2xl font-bold text-gray-900">
              {moodData.trends?.change?.toFixed(2) || '0.00'}
            </div>
            <div className="text-sm text-gray-500">Mood Change</div>
            <div className="mt-1">
              {moodData.trends?.trend === 'improving' ? (
                <ArrowTrendingUpIcon className="h-5 w-5 text-success-500 mx-auto" />
              ) : moodData.trends?.trend === 'declining' ? (
                <ArrowTrendingDownIcon className="h-5 w-5 text-danger-500 mx-auto" />
              ) : (
                <MinusIcon className="h-5 w-5 text-gray-500 mx-auto" />
              )}
            </div>
          </div>
          
          <div className="card text-center">
            <div className="text-2xl font-bold text-success-600">
              {moodData.distribution?.positive || 0}
            </div>
            <div className="text-sm text-gray-500">Positive Entries</div>
          </div>
          
          <div className="card text-center">
            <div className="text-2xl font-bold text-danger-600">
              {moodData.distribution?.negative || 0}
            </div>
            <div className="text-sm text-gray-500">Negative Entries</div>
          </div>

          <div className="card text-center">
            <div className="text-2xl font-bold text-gray-700">
              {moodData.distribution?.neutral || 0}
            </div>
            <div className="text-sm text-gray-500">Neutral Entries</div>
          </div>

          <div className="card text-center">
            <div className="text-2xl font-bold text-danger-700">
              {moodData.distribution?.crisis || 0}
            </div>
            <div className="text-sm text-gray-500">Crisis Entries</div>
          </div>
          
          <div className="card text-center">
            <div className="text-2xl font-bold text-gray-600">
              {moodData.totalAnalyses || 0}
            </div>
            <div className="text-sm text-gray-500">Total Analyses</div>
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center">
            <ChartBarIcon className="h-5 w-5 mr-2" />
            Mood Trends
          </h2>
        </div>
        <div className="h-96">
          {chartData ? renderChart() : (
            <div className="flex items-center justify-center h-full text-gray-500">
              No chart data available
            </div>
          )}
        </div>
      </div>

      {/* Emotion Frequency (last analyses) */}
      {moodData?.emotionPatterns?.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Emotions</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={moodData.emotionPatterns}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="emotion" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#6366f1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Emotion Pie + Score Gauge */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Emotion Distribution</h2>
          {renderEmotionPie() || (
            <div className="text-gray-500">No emotion data</div>
          )}
        </div>
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-1">Dominant Emotion</h2>
          <p className="text-sm text-gray-500 mb-2 capitalize">{dominant?.emotion}</p>
          {renderScoreGauge()}
        </div>
      </div>

      {/* Emotion Word Cloud */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Emotion Word Cloud</h2>
        {renderWordCloud()}
      </div>

      {/* Recent Analyses */}
      {moodData?.analyses && moodData.analyses.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Mood Analyses</h2>
          <div className="space-y-3">
            {moodData.analyses.slice(0, 5).map((analysis) => (
              <div key={analysis.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-500 flex items-center">
                    <CalendarIcon className="h-4 w-4 mr-1" />
                    {formatDate(analysis.processed_at)}
                  </span>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                    analysis.sentiment === 'positive' ? 'text-success-600 bg-success-50 border-success-200' :
                    analysis.sentiment === 'negative' ? 'text-danger-600 bg-danger-50 border-danger-200' :
                    analysis.sentiment === 'crisis' ? 'text-danger-700 bg-danger-100 border-danger-300' :
                    'text-gray-600 bg-gray-50 border-gray-200'
                  }`}>
                    {getMoodIcon(analysis.sentiment)}
                    <span className="ml-1 capitalize">{analysis.sentiment}</span>
                  </span>
                </div>
                <div className="text-sm text-gray-700">
                  <p>Score: {analysis.sentiment_score?.toFixed(2)}</p>
                  {analysis.emotions && analysis.emotions.length > 0 && (
                    <p className="mt-1">
                      Emotions: {analysis.emotions.map(e => e.emotion).join(', ')}
                    </p>
                  )}
                  {analysis.keywords && analysis.keywords.length > 0 && (
                    <p className="mt-1">
                      Keywords: {analysis.keywords.map(k => k.word).join(', ')}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Insights */}
      {aiInsights && (
        <div className="card bg-gradient-to-r from-primary-50 to-secondary-50 border-primary-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <HeartIcon className="h-5 w-5 text-primary-600 mr-2" />
            AI Insights
          </h2>
          <div className="space-y-4">
            {aiInsights.patterns && aiInsights.patterns.length > 0 && (
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Patterns Detected</h3>
                <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                  {aiInsights.patterns.map((pattern, index) => {
                    const text = typeof pattern === 'string'
                      ? pattern
                      : (pattern?.label ?? `${pattern?.value ?? ''}`);
                    return <li key={index}>{String(text)}</li>;
                  })}
                </ul>
              </div>
            )}
            {aiInsights.insights && aiInsights.insights.length > 0 && (
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Key Insights</h3>
                <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                  {aiInsights.insights.map((insight, index) => {
                    const text = typeof insight === 'string'
                      ? insight
                      : (insight?.label ?? `${insight?.value ?? ''}`);
                    return <li key={index}>{String(text)}</li>;
                  })}
                </ul>
              </div>
            )}
            {aiInsights.recommendations && aiInsights.recommendations.length > 0 && (
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Recommendations</h3>
                <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                  {aiInsights.recommendations.map((recommendation, index) => {
                    const text = typeof recommendation === 'string'
                      ? recommendation
                      : (recommendation?.label ?? `${recommendation?.value ?? ''}`);
                    return <li key={index}>{String(text)}</li>;
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Summary Text Box */}
      {moodData?.summary && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Summary</h2>
          <p className="text-gray-700">{moodData.summary}</p>
        </div>
      )}
    </div>
  );
};

export default MoodAnalysis;

