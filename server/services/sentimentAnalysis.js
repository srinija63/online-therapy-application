const natural = require('natural');
const compromise = require('compromise');
const fs = require('fs');
const path = require('path');

class SentimentAnalysisService {
  constructor() {
    this.classifier = new natural.BayesClassifier();
    this.initializeClassifier();
  }

  // Initialize the classifier with training data
  initializeClassifier() {
    // Positive training data
    const positiveTexts = [
      'I feel great today!',
      'This is amazing and wonderful',
      'I love this so much',
      'I am happy and excited',
      'Today was perfect',
      'I feel blessed and grateful',
      'This makes me so happy',
      'I am feeling optimistic',
      'Life is beautiful',
      'I am proud of myself',
      'I feel confident and strong',
      'This is exactly what I needed',
      'I am so grateful for this',
      'I feel peaceful and calm',
      'I am excited about the future'
    ];

    // Negative training data
    const negativeTexts = [
      'I feel terrible today',
      'This is awful and horrible',
      'I hate this so much',
      'I am sad and depressed',
      'Today was terrible',
      'I feel hopeless and lost',
      'This makes me so angry',
      'I am feeling pessimistic',
      'Life is meaningless',
      'I am disappointed in myself',
      'I feel weak and helpless',
      'This is not what I wanted',
      'I am so frustrated with this',
      'I feel anxious and worried',
      'I am scared about the future'
    ];

    // Crisis indicators
    const crisisTexts = [
      'I want to hurt myself',
      'I am thinking about suicide',
      'I want to die',
      'I have no reason to live',
      'I am planning to end it all',
      'I want to disappear forever',
      'I am going to kill myself',
      'I have nothing left to live for',
      'I am worthless and should die',
      'I am going to harm myself',
      'I want to end my life',
      'I am thinking of hurting myself',
      'I have a plan to hurt myself',
      'I am going to overdose',
      'I want to stop existing'
    ];

    // Add training data
    positiveTexts.forEach(text => this.classifier.addDocument(text, 'positive'));
    negativeTexts.forEach(text => this.classifier.addDocument(text, 'negative'));
    crisisTexts.forEach(text => this.classifier.addDocument(text, 'crisis'));

    // Train the classifier
    this.classifier.train();
  }

  // Analyze sentiment of text
  analyzeSentiment(text) {
    try {
      if (!text || typeof text !== 'string') {
        return {
          sentiment: 'neutral',
          score: 0,
          confidence: 0,
          emotions: [],
          keywords: [],
          crisisIndicators: []
        };
      }

      // Clean and preprocess text
      const cleanedText = this.preprocessText(text);
      
      // Get initial classification from naive Bayes
      const classification = this.classifier.classify(cleanedText);
      const confidence = this.classifier.getClassifications(cleanedText);
      
      // Calculate provisional sentiment score
      let score = this.calculateSentimentScore(cleanedText, classification);
      
      // Extract emotions
      const emotions = this.extractEmotions(cleanedText);
      
      // Extract keywords
      const keywords = this.extractKeywords(cleanedText);
      
      // Check for crisis indicators strictly by keyword match
      const crisisIndicators = this.detectCrisisIndicators(cleanedText);

      // Final sentiment logic:
      // Only mark as 'crisis' if explicit indicators are present; otherwise
      // downgrade any 'crisis' classification to 'negative'.
      let finalSentiment = classification;
      if (crisisIndicators.length > 0) {
        finalSentiment = 'crisis';
        score = -1;
      } else if (classification === 'crisis') {
        finalSentiment = 'negative';
      }
      
      return {
        sentiment: finalSentiment,
        score: score,
        confidence: Math.max(...confidence.map(c => c.value)),
        emotions: emotions,
        keywords: keywords,
        crisisIndicators: crisisIndicators
      };
    } catch (error) {
      console.error('Sentiment analysis error:', error);
      return {
        sentiment: 'neutral',
        score: 0,
        confidence: 0,
        emotions: [],
        keywords: [],
        crisisIndicators: []
      };
    }
  }

  // Preprocess text for analysis
  preprocessText(text) {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ') // Remove special characters
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  // Load word lists from txt files
  loadWordLists() {
    try {
      const positiveWordsPath = path.join(__dirname, '../datasets/positive-words.txt');
      const negativeWordsPath = path.join(__dirname, '../datasets/negative-words.txt');
      
      const positiveWords = fs.readFileSync(positiveWordsPath, 'utf8')
        .split('\n')
        .map(word => word.trim().toLowerCase())
        .filter(word => word.length > 0);
        
      const negativeWords = fs.readFileSync(negativeWordsPath, 'utf8')
        .split('\n')
        .map(word => word.trim().toLowerCase())
        .filter(word => word.length > 0);
        
      return { positiveWords, negativeWords };
    } catch (error) {
      console.error('Error loading word lists from files:', error);
      // Fallback to hardcoded words
      return {
        positiveWords: ['good', 'great', 'amazing', 'wonderful', 'excellent', 'fantastic', 'happy', 'joy', 'love', 'like', 'enjoy', 'pleased', 'satisfied', 'content', 'grateful', 'blessed', 'proud', 'confident', 'strong', 'optimistic', 'excited', 'peaceful', 'calm', 'beautiful', 'perfect'],
        negativeWords: ['bad', 'terrible', 'awful', 'horrible', 'hate', 'dislike', 'sad', 'depressed', 'angry', 'frustrated', 'disappointed', 'worried', 'anxious', 'scared', 'afraid', 'hopeless', 'lost', 'weak', 'helpless', 'pessimistic', 'meaningless', 'worthless']
      };
    }
  }

  // Calculate sentiment score (-1 to 1)
  calculateSentimentScore(text, classification) {
    const words = text.split(' ');
    let score = 0;
    let wordCount = 0;

    // Load word lists from files
    const { positiveWords, negativeWords } = this.loadWordLists();

    words.forEach(word => {
      if (positiveWords.includes(word)) {
        score += 1;
        wordCount++;
      } else if (negativeWords.includes(word)) {
        score -= 1;
        wordCount++;
      }
    });

    // Normalize score
    if (wordCount > 0) {
      score = score / wordCount;
    }

    // Adjust based on classification
    if (classification === 'positive') {
      score = Math.max(0.1, score);
    } else if (classification === 'negative') {
      score = Math.min(-0.1, score);
    } else if (classification === 'crisis') {
      score = -1;
    }

    return Math.max(-1, Math.min(1, score));
  }

  // Extract emotions from text
  extractEmotions(text) {
    const emotions = [];
    const emotionMap = {
      'happy': ['happy', 'joy', 'joyful', 'cheerful', 'glad', 'pleased', 'delighted', 'ecstatic', 'elated'],
      'sad': ['sad', 'sorrowful', 'melancholy', 'depressed', 'down', 'blue', 'gloomy', 'miserable', 'unhappy'],
      'angry': ['angry', 'mad', 'furious', 'rage', 'irritated', 'annoyed', 'frustrated', 'livid', 'enraged'],
      'anxious': ['anxious', 'worried', 'nervous', 'uneasy', 'tense', 'stressed', 'apprehensive', 'fearful', 'scared'],
      'excited': ['excited', 'thrilled', 'enthusiastic', 'eager', 'pumped', 'energized', 'animated', 'elated'],
      'calm': ['calm', 'peaceful', 'serene', 'tranquil', 'relaxed', 'composed', 'collected', 'centered'],
      'grateful': ['grateful', 'thankful', 'appreciative', 'blessed', 'fortunate', 'lucky', 'privileged'],
      'confident': ['confident', 'assured', 'certain', 'secure', 'self-assured', 'bold', 'brave', 'strong'],
      'lonely': ['lonely', 'isolated', 'alone', 'disconnected', 'abandoned', 'forgotten', 'empty'],
      'hopeful': ['hopeful', 'optimistic', 'positive', 'upbeat', 'encouraged', 'inspired', 'motivated']
    };

    Object.keys(emotionMap).forEach(emotion => {
      const keywords = emotionMap[emotion];
      const matches = keywords.filter(keyword => text.includes(keyword));
      if (matches.length > 0) {
        emotions.push({
          emotion: emotion,
          confidence: matches.length / keywords.length,
          keywords: matches
        });
      }
    });

    return emotions;
  }

  // Extract keywords from text
  extractKeywords(text) {
    const words = text.split(' ');
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them'];
    
    const wordFreq = {};
    words.forEach(word => {
      if (word.length > 2 && !stopWords.includes(word)) {
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    });

    return Object.entries(wordFreq)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([word, freq]) => ({ word, frequency: freq }));
  }

  // Detect crisis indicators
  detectCrisisIndicators(text) {
    const crisisKeywords = [
      'suicide', 'suicidal', 'kill myself', 'end my life', 'hurt myself', 'harm myself',
      'want to die', 'better off dead', 'no reason to live', 'worthless',
      'hopeless', 'overdose', 'cut myself', 'self harm', 'end it all',
      'disappear', 'not worth living', 'give up', 'can\'t go on', 'death', 'i want to die', 'die'
    ];

    const indicators = [];
    crisisKeywords.forEach(keyword => {
      if (text.includes(keyword)) {
        indicators.push({
          keyword: keyword,
          severity: 'high',
          context: this.extractContext(text, keyword)
        });
      }
    });

    return indicators;
  }

  // Extract context around a keyword
  extractContext(text, keyword, contextLength = 50) {
    const index = text.indexOf(keyword);
    const start = Math.max(0, index - contextLength);
    const end = Math.min(text.length, index + keyword.length + contextLength);
    return text.substring(start, end);
  }
}

module.exports = new SentimentAnalysisService();

