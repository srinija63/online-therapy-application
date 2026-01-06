# AI Mental Health Companion

An AI-driven mental health companion that leverages Natural Language Processing (NLP) and Machine Learning (ML) to deliver emotionally intelligent conversations and real-time mood visualization.

## Features

- 🤖 **GPT-4o Integration**: Dynamic, context-aware responses for emotionally intelligent conversations
- 📊 **Real-time Mood Visualization**: Interactive charts tracking emotional trends
- 📝 **Daily Check-ins & Journaling**: Personal reflection and mood tracking
- 🧠 **Sentiment Analysis**: Naive Bayes classification for mood detection
- 🚨 **Crisis Detection**: Automated alerts for concerning patterns
- 💝 **Personalized Affirmations**: Tailored support based on user patterns
- 🔒 **Privacy-First**: Ethical AI use with data privacy protection

## Tech Stack

- **Frontend**: React.js with Chart.js for visualizations
- **Backend**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **AI**: OpenAI GPT-4o API
- **NLP**: Natural.js for sentiment analysis
- **Authentication**: JWT tokens

## Project Structure

```
ai-mental-health-companion/
├── client/                 # React.js frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── services/       # API services
│   │   ├── utils/          # Utility functions
│   │   └── styles/         # CSS/styling
├── server/                 # Node.js backend
│   ├── controllers/        # Route controllers
│   ├── models/            # Database models
│   ├── middleware/        # Custom middleware
│   ├── services/          # Business logic
│   └── utils/             # Utility functions
└── docs/                  # Documentation
```

## Quick Start

1. **Install Dependencies**:
   ```bash
   npm run install-all
   ```

2. **Set Environment Variables**:
   ```bash
   cp server/.env.example server/.env
   # Edit server/.env with your API keys
   ```

3. **Run Development Server**:
   ```bash
   npm run dev
   ```

4. **Access Application**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## Environment Variables

Create `server/.env` with:
```
OPENAI_API_KEY=your_openai_api_key
JWT_SECRET=your_jwt_secret
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/mental-health-companion?retryWrites=true&w=majority
NODE_ENV=development
```

## API Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/journal/entries` - Create journal entry
- `GET /api/journal/entries` - Get user journal entries
- `POST /api/chat/send` - Send message to chatbot
- `GET /api/mood/analysis` - Get mood analysis
- `GET /api/mood/charts` - Get mood visualization data

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

MIT License - see LICENSE file for details

