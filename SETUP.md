# AI Mental Health Companion - Setup Instructions

## Prerequisites

Before setting up the project, ensure you have the following installed:

- **Node.js** (v16 or higher) - [Download here](https://nodejs.org/)
- **npm** (comes with Node.js)
- **Git** - [Download here](https://git-scm.com/)
- **MongoDB Atlas Account** (Free) - [Sign up here](https://www.mongodb.com/atlas/database)
- **OpenAI API Key** - [Get one here](https://platform.openai.com/api-keys)

## Step-by-Step Setup

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd ai-mental-health-companion
```

### 2. Install Dependencies

Install all dependencies for both frontend and backend:

```bash
npm run install-all
```

This will install dependencies for:
- Root project
- Backend server (`/server`)
- Frontend client (`/client`)

### 3. Environment Configuration

#### Backend Environment Setup

1. Navigate to the server directory:
```bash
cd server
```

2. Copy the environment example file:
```bash
cp env.example .env
```

3. Edit the `.env` file with your configuration:
```env
# OpenAI API Configuration
OPENAI_API_KEY=your_openai_api_key_here

# JWT Secret for authentication
JWT_SECRET=your_super_secret_jwt_key_here

# Database Configuration (MongoDB Atlas)
MONGODB_URI=mongodb+srv://mental-health-user:your_password@mental-health-cluster.xxxxx.mongodb.net/mental-health-companion?retryWrites=true&w=majority

# Server Configuration
PORT=5000
NODE_ENV=development

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

**Important:** 
- Replace `your_openai_api_key_here` with your actual OpenAI API key
- Replace the MongoDB Atlas connection string with your actual connection string from Atlas
- Make sure to replace `<password>` with your actual database user password

#### Frontend Environment Setup

1. Navigate to the client directory:
```bash
cd ../client
```

2. Create a `.env` file:
```bash
touch .env
```

3. Add the following content to `client/.env`:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 4. MongoDB Atlas Setup (Free Cloud Database)

#### Create MongoDB Atlas Account

1. Go to [MongoDB Atlas](https://www.mongodb.com/atlas/database)
2. Click "Try Free" and create your account
3. Choose the **FREE** tier (M0 Sandbox)
4. Select a region close to your location

#### Create a Database Cluster

1. **Choose a Cloud Provider**: AWS, Google Cloud, or Azure (any is fine)
2. **Select Region**: Choose the closest region to your location
3. **Cluster Tier**: Select **M0 Sandbox** (Free Forever)
4. **Cluster Name**: Use default or name it "mental-health-cluster"
5. Click "Create Cluster"

#### Configure Database Access

1. **Database User**:
   - Click "Database Access" in the left sidebar
   - Click "Add New Database User"
   - Choose "Password" authentication
   - Username: `mental-health-user` (or any username you prefer)
   - Password: Generate a secure password (save this!)
   - Database User Privileges: "Read and write to any database"
   - Click "Add User"

2. **Network Access**:
   - Click "Network Access" in the left sidebar
   - Click "Add IP Address"
   - Choose "Allow Access from Anywhere" (0.0.0.0/0) for development
   - Click "Confirm"

#### Get Connection String

1. Click "Clusters" in the left sidebar
2. Click "Connect" on your cluster
3. Choose "Connect your application"
4. Driver: Node.js
5. Version: 4.1 or later
6. Copy the connection string (it looks like this):
   ```
   mongodb+srv://mental-health-user:<password>@mental-health-cluster.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

#### Database Initialization

The database will be automatically created and initialized when you start the server for the first time. The application uses MongoDB Atlas with Mongoose ODM.

### 5. Start the Application

#### Option 1: Start Both Frontend and Backend Together (Recommended)

From the root directory:
```bash
npm run dev
```

This will start both the backend server (port 5000) and frontend client (port 3000) simultaneously.

#### Option 2: Start Frontend and Backend Separately

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm start
```

### 6. Access the Application

Once both servers are running:

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000
- **Health Check:** http://localhost:5000/health

## First Time Setup

### 1. Create an Account

1. Open http://localhost:3000 in your browser
2. Click "Create a new account" or go to `/register`
3. Fill in your information:
   - Full Name
   - Email Address
   - Password (minimum 6 characters)
   - Age (optional)
   - Occupation/Role (optional)

### 2. Explore the Features

After logging in, you can:

- **Dashboard:** Overview of your mental wellness journey
- **Journal:** Write daily entries and track your thoughts
- **Chat:** Interact with the AI companion for emotional support
- **Mood Analysis:** View charts and insights about your emotional patterns
- **Profile:** Manage your account settings and preferences

## API Endpoints

The backend provides the following main API endpoints:

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password

### Journal
- `GET /api/journal/entries` - Get journal entries
- `POST /api/journal/entries` - Create journal entry
- `PUT /api/journal/entries/:id` - Update journal entry
- `DELETE /api/journal/entries/:id` - Delete journal entry
- `GET /api/journal/stats` - Get journal statistics

### Chat
- `POST /api/chat/start` - Start new chat session
- `POST /api/chat/send` - Send message to chatbot
- `GET /api/chat/history` - Get chat history
- `GET /api/chat/session/:id` - Get specific chat session

### Mood Analysis
- `GET /api/mood/analysis` - Get mood analysis data
- `GET /api/mood/charts` - Get mood visualization charts
- `POST /api/mood/charts/generate` - Generate new mood chart

### User
- `GET /api/user/dashboard` - Get dashboard data
- `POST /api/user/daily-questions/answer` - Answer daily questions
- `GET /api/user/stats` - Get user statistics

## Troubleshooting

### Common Issues

1. **Port Already in Use**
   - Backend (5000): Change `PORT` in `server/.env`
   - Frontend (3000): The React app will prompt to use a different port

2. **Database Issues**
   - Make sure your MongoDB Atlas cluster is running
   - Check the MongoDB Atlas connection string in your `.env` file
   - Verify your database user credentials are correct
   - Ensure your IP address is whitelisted in Atlas Network Access
   - The database will be created automatically when you first connect

3. **OpenAI API Errors**
   - Verify your API key is correct
   - Check your OpenAI account has sufficient credits
   - Ensure the API key has the necessary permissions

4. **CORS Issues**
   - Make sure `CORS_ORIGIN` in `server/.env` matches your frontend URL
   - Default is `http://localhost:3000`

5. **Module Not Found Errors**
   - Run `npm run install-all` from the root directory
   - Or install dependencies individually in each directory

### Logs

- **Backend logs:** Check the terminal where you started the server
- **Frontend logs:** Check the browser console and the terminal where you started the client

## Development

### Project Structure

```
ai-mental-health-companion/
├── client/                 # React.js frontend
│   ├── src/
│   │   ├── components/     # Reusable React components
│   │   ├── contexts/       # React context providers
│   │   ├── pages/          # Page components
│   │   ├── services/       # API service functions
│   │   └── styles/         # CSS and styling
├── server/                 # Node.js backend
│   ├── config/            # Database and app configuration
│   ├── controllers/       # Route controllers
│   ├── middleware/        # Custom middleware
│   ├── models/            # Database models
│   ├── routes/            # API routes
│   └── services/          # Business logic services
└── docs/                  # Documentation
```

### Adding New Features

1. **Backend:** Add new routes in `server/routes/`
2. **Frontend:** Add new pages in `client/src/pages/`
3. **API Integration:** Add new service functions in `client/src/services/api.js`

## Security Notes

- Never commit `.env` files to version control
- Use strong JWT secrets in production
- Implement proper rate limiting for production
- Consider using environment-specific database configurations
- Regularly update dependencies for security patches

## Support

If you encounter any issues:

1. Check the troubleshooting section above
2. Review the logs for error messages
3. Ensure all dependencies are installed correctly
4. Verify your environment configuration

## Production Deployment

For production deployment:

1. Set `NODE_ENV=production` in your environment
2. Use a production MongoDB instance (MongoDB Atlas recommended)
3. Configure proper CORS origins
4. Set up SSL/HTTPS
5. Implement proper logging and monitoring
6. Use environment variables for all sensitive configuration

---

**Happy coding! 🚀**

This AI Mental Health Companion is designed to provide emotional support and mental wellness tracking. Remember that this is not a replacement for professional mental health care.

