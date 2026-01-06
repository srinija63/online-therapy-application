const mongoose = require('mongoose');

// MongoDB connection options
const mongoOptions = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  bufferCommands: false
};

// Initialize database connection
const initializeDatabase = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/mental-health-companion';
    
    await mongoose.connect(mongoUri, mongoOptions);
    console.log('✅ MongoDB connection established successfully');
    
    // Set up connection event listeners
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.log('⚠️ MongoDB disconnected');
    });
    
    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected');
    });
    
    return true;
  } catch (error) {
    console.error('❌ Unable to connect to MongoDB:', error);
    throw error;
  }
};

// Close database connection
const closeDatabase = async () => {
  try {
    await mongoose.connection.close();
    console.log('✅ MongoDB connection closed');
  } catch (error) {
    console.error('❌ Error closing MongoDB connection:', error);
  }
};

// Import models
const User = require('../models/User');
const Journal = require('../models/Journal');
const Chatbot = require('../models/Chatbot');
const MoodAnalysis = require('../models/MoodAnalysis');
const MoodChart = require('../models/MoodChart');
const DailyQuestion = require('../models/DailyQuestion');
const UserResponse = require('../models/UserResponse');

module.exports = {
  mongoose,
  initializeDatabase,
  closeDatabase,
  models: {
    User,
    Journal,
    Chatbot,
    MoodAnalysis,
    MoodChart,
    DailyQuestion,
    UserResponse
  }
};

