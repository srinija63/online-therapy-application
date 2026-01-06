const OpenAI = require('openai');

class OpenAIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  // Generate chatbot response
  async generateChatResponse(userMessage, conversationHistory = [], userContext = {}) {
    try {
      const systemPrompt = this.buildSystemPrompt(userContext);
      
      const messages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory.slice(-10), // Keep last 10 messages for context
        { role: 'user', content: userMessage }
      ];

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: messages,
        max_tokens: 500,
        temperature: 0.7,
        presence_penalty: 0.1,
        frequency_penalty: 0.1
      });

      return {
        message: response.choices[0].message.content,
        usage: response.usage,
        model: response.model
      };
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw new Error('Unable to generate response at this time');
    }
  }

  // Build system prompt based on user context
  buildSystemPrompt(userContext) {
    const basePrompt = `You are a compassionate, empathetic AI mental health companion. Your role is to provide emotional support, active listening, and gentle guidance. 

Key guidelines:
- Always respond with empathy and understanding
- Use a warm, supportive tone
- Ask thoughtful follow-up questions
- Provide practical coping strategies when appropriate
- Never provide medical advice or diagnosis
- Encourage professional help when needed
- Be non-judgmental and accepting
- Focus on the user's strengths and resilience

User context:
- Name: ${userContext.name || 'User'}
- Recent mood: ${userContext.recentMood || 'Unknown'}
- Journal entries: ${userContext.journalCount || 0} entries
- Last activity: ${userContext.lastActivity || 'Unknown'}

Remember: You are here to support, not to replace professional mental health care.`;

    return basePrompt;
  }

  // Analyze text for emotional insights
  async analyzeEmotionalContent(text, type = 'journal') {
    try {
      const prompt = this.buildAnalysisPrompt(text, type);
      
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are an expert in emotional analysis and mental health support.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 300,
        temperature: 0.3
      });

      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      console.error('OpenAI analysis error:', error);
      return {
        emotionalInsights: [],
        suggestedActions: [],
        riskLevel: 'low'
      };
    }
  }

  // Build analysis prompt
  buildAnalysisPrompt(text, type) {
    const basePrompt = `Analyze the following ${type} text for emotional insights and provide a JSON response with the following structure:

{
  "emotionalInsights": [
    {
      "emotion": "string",
      "intensity": "low|medium|high",
      "description": "brief description"
    }
  ],
  "suggestedActions": [
    "actionable suggestion 1",
    "actionable suggestion 2"
  ],
  "riskLevel": "low|medium|high",
  "keyThemes": ["theme1", "theme2"],
  "positiveAspects": ["positive aspect 1", "positive aspect 2"],
  "areasOfConcern": ["concern 1", "concern 2"]
}

Text to analyze:
"${text}"

Provide only the JSON response, no additional text.`;

    return basePrompt;
  }

  // Generate personalized affirmations
  async generateAffirmations(userContext, moodData) {
    try {
      const prompt = `Generate 3 personalized affirmations based on the user's context and mood data. 

User context:
- Name: ${userContext.name || 'User'}
- Recent mood: ${userContext.recentMood || 'Unknown'}
- Current challenges: ${userContext.challenges || 'General support needed'}

Mood data:
- Sentiment: ${moodData.sentiment || 'neutral'}
- Emotions: ${JSON.stringify(moodData.emotions || [])}
- Recent patterns: ${moodData.patterns || 'No specific patterns'}

Generate affirmations that are:
- Personalized to their situation
- Positive and empowering
- Realistic and achievable
- Supportive and encouraging

Return as JSON array of strings.`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are an expert in positive psychology and mental health support.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 200,
        temperature: 0.8
      });

      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      console.error('OpenAI affirmations error:', error);
      return [
        "You are stronger than you know.",
        "Every day is a new opportunity to grow.",
        "You are worthy of love and happiness."
      ];
    }
  }

  // Generate crisis intervention response
  async generateCrisisResponse(userMessage, crisisIndicators) {
    try {
      const prompt = `The user has expressed concerning thoughts. Generate a supportive, non-judgmental response that:

1. Acknowledges their pain
2. Provides immediate emotional support
3. Encourages professional help
4. Offers crisis resources
5. Maintains hope and connection

User message: "${userMessage}"
Crisis indicators: ${JSON.stringify(crisisIndicators)}

Provide a compassionate response that prioritizes safety and connection.`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are a crisis intervention specialist with expertise in mental health support.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 400,
        temperature: 0.5
      });

      return {
        message: response.choices[0].message.content,
        crisisResources: this.getCrisisResources(),
        requiresImmediateAttention: true
      };
    } catch (error) {
      console.error('OpenAI crisis response error:', error);
      return {
        message: "I'm concerned about what you're sharing. Your feelings are valid, and you don't have to face this alone. Please reach out to a mental health professional or crisis helpline immediately.",
        crisisResources: this.getCrisisResources(),
        requiresImmediateAttention: true
      };
    }
  }

  // Get crisis resources
  getCrisisResources() {
    return {
      nationalSuicidePreventionLifeline: {
        phone: '988',
        text: 'Text HOME to 741741',
        website: 'https://suicidepreventionlifeline.org'
      },
      crisisTextLine: {
        text: 'Text HOME to 741741',
        website: 'https://www.crisistextline.org'
      },
      emergency: {
        phone: '911',
        message: 'If you are in immediate danger, call 911 or go to your nearest emergency room.'
      }
    };
  }

  // Generate mood insights
  async generateMoodInsights(moodData, timePeriod = 'week') {
    try {
      const prompt = `Analyze the following mood data and generate insights:

Mood data: ${JSON.stringify(moodData)}
Time period: ${timePeriod}

Provide insights about:
1. Mood patterns and trends
2. Potential triggers or influences
3. Positive developments
4. Areas for improvement
5. Personalized recommendations

Return as JSON with the following structure:
{
  "patterns": ["pattern 1", "pattern 2"],
  "insights": ["insight 1", "insight 2"],
  "recommendations": ["recommendation 1", "recommendation 2"],
  "positiveTrends": ["trend 1", "trend 2"],
  "areasForGrowth": ["area 1", "area 2"]
}`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are an expert in mood analysis and mental health patterns.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 400,
        temperature: 0.6
      });

      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      console.error('OpenAI mood insights error:', error);
      return {
        patterns: ['No specific patterns detected'],
        insights: ['Continue monitoring your mood patterns'],
        recommendations: ['Consider maintaining a regular journaling practice'],
        positiveTrends: ['Your commitment to self-reflection is commendable'],
        areasForGrowth: ['Focus on consistent emotional awareness']
      };
    }
  }
}

module.exports = new OpenAIService();

