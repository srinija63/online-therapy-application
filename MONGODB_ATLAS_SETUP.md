# MongoDB Atlas Setup Guide

This guide will help you set up a free MongoDB Atlas database for the AI Mental Health Companion application.

## Step 1: Create MongoDB Atlas Account

1. Go to [MongoDB Atlas](https://www.mongodb.com/atlas/database)
2. Click "Try Free" 
3. Sign up with your email or Google account
4. Choose the **FREE** tier (M0 Sandbox)

## Step 2: Create a Database Cluster

1. **Choose a Cloud Provider**: AWS, Google Cloud, or Azure (any is fine)
2. **Select Region**: Choose the closest region to your location for better performance
3. **Cluster Tier**: Select **M0 Sandbox** (Free Forever - 512MB storage)
4. **Cluster Name**: Use default or name it "mental-health-cluster"
5. Click "Create Cluster" (takes 1-3 minutes)

## Step 3: Configure Database Access

### Create Database User

1. Click "Database Access" in the left sidebar
2. Click "Add New Database User"
3. Choose "Password" authentication
4. Username: `mental-health-user` (or any username you prefer)
5. Password: Click "Autogenerate Secure Password" and **SAVE THIS PASSWORD**
6. Database User Privileges: "Read and write to any database"
7. Click "Add User"

### Configure Network Access

1. Click "Network Access" in the left sidebar
2. Click "Add IP Address"
3. For development, choose "Allow Access from Anywhere" (0.0.0.0/0)
4. Click "Confirm"

## Step 4: Get Connection String

1. Click "Clusters" in the left sidebar
2. Click "Connect" on your cluster
3. Choose "Connect your application"
4. Driver: Node.js
5. Version: 4.1 or later
6. Copy the connection string

The connection string will look like this:
```
mongodb+srv://mental-health-user:<password>@mental-health-cluster.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

## Step 5: Update Your Environment

1. Copy the connection string from Atlas
2. Replace `<password>` with your actual database user password
3. Add your database name at the end: `/mental-health-companion`
4. Update your `server/.env` file:

```env
MONGODB_URI=mongodb+srv://mental-health-user:your_actual_password@mental-health-cluster.xxxxx.mongodb.net/mental-health-companion?retryWrites=true&w=majority
```

## Step 6: Test Connection

1. Start your application: `npm run dev`
2. Check the console for: "✅ MongoDB connection established successfully"
3. If you see this message, your connection is working!

## Troubleshooting

### Connection Issues

**Error: "MongoServerError: bad auth"**
- Check your username and password
- Make sure you replaced `<password>` with your actual password

**Error: "MongoServerError: IP not in whitelist"**
- Go to Network Access in Atlas
- Add your current IP address or use 0.0.0.0/0 for development

**Error: "MongoServerError: timeout"**
- Check your internet connection
- Verify the connection string is correct
- Make sure your cluster is running (not paused)

### Cluster Paused

If your cluster is paused (common with free tier):
1. Go to your Atlas dashboard
2. Click "Resume" on your cluster
3. Wait 1-2 minutes for it to start

## Free Tier Limits

The MongoDB Atlas M0 (Free) tier includes:
- **512MB storage** (enough for thousands of users)
- **Shared RAM** (512MB)
- **No backup** (data is replicated but not backed up)
- **Community support only**

This is perfect for development and small production applications!

## Security Best Practices

1. **Use strong passwords** for your database user
2. **Restrict IP access** in production (don't use 0.0.0.0/0)
3. **Rotate passwords** regularly
4. **Monitor access** through Atlas dashboard
5. **Use environment variables** for connection strings

## Next Steps

Once your MongoDB Atlas is set up:
1. Your application will automatically create the database and collections
2. You can view your data in the Atlas dashboard
3. You can scale up to paid tiers as your application grows
4. You can set up automated backups and monitoring

---

**Need Help?** Check the [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com/) or the [MongoDB Community Forums](https://community.mongodb.com/).
