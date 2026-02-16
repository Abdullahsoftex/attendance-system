# Attendance System Backend

## Setup Instructions

### Option 1: Run Locally

1. **Install Node.js** (v18 or higher) from https://nodejs.org/

2. **Install MongoDB** or use MongoDB Atlas (cloud):
   - Local: https://www.mongodb.com/try/download/community
   - Cloud: https://www.mongodb.com/cloud/atlas (Free tier available)

3. **Install Dependencies**:
   ```bash
   cd backend
   npm install
   ```

4. **Configure Environment**:
   - Update `../.env` file with your MongoDB connection string
   - Example for local: `MONGO_URI=mongodb://localhost:27017/attendance_system`
   - Example for Atlas: `MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/attendance_system`

5. **Create Admin User**:
   ```bash
   node scripts/createAdmin.js
   ```
   Default credentials:
   - Email: admin@attendance.com
   - Password: admin123

6. **Start Server**:
   ```bash
   npm start
   ```
   Server will run on http://localhost:3000

### Option 2: Deploy to Cloud (Free)

#### Railway.app (Recommended - Easy & Free)
1. Sign up at https://railway.app
2. Click "New Project" → "Deploy from GitHub"
3. Connect your repository
4. Add MongoDB service
5. Add environment variables (MONGO_URI, JWT_SECRET)
6. Deploy!
7. Copy the public URL and update `assets/.env` in Flutter app

#### Render.com
1. Sign up at https://render.com
2. Create new "Web Service"
3. Connect repository
4. Set build command: `cd backend && npm install`
5. Set start command: `cd backend && npm start`
6. Add environment variables
7. Deploy!

#### Fly.io
1. Install Fly CLI: https://fly.io/docs/hands-on/install-flyctl/
2. Run: `fly launch` in backend directory
3. Configure MongoDB (use external service)
4. Deploy: `fly deploy`

### Testing the API

Once the server is running, test it:
```bash
# Health check
curl http://localhost:3000/api/health

# Login (after creating admin)
curl -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@attendance.com","password":"admin123"}'
```

### Update Flutter App

After deploying, update the Flutter app's environment file:
- Edit `assets/.env`
- Change `API_BASE_URL` to your deployed URL
- Example: `API_BASE_URL=https://your-app.railway.app/api`

## API Endpoints

### Auth
- POST `/api/auth/login` - Login

### Users (Admin only)
- GET `/api/users` - Get all users
- POST `/api/users/enroll` - Enroll new user
- PUT `/api/users/:id` - Update user
- PUT `/api/users/:id/status` - Toggle user status
- DELETE `/api/users/:id` - Delete user

### Attendance
- POST `/api/attendance/checkin` - Check in
- POST `/api/attendance/checkout` - Check out
- GET `/api/attendance/today` - Get today's attendance
- GET `/api/attendance/my` - Get my attendance history
- GET `/api/attendance/my-stats` - Get my statistics
- GET `/api/attendance/all` - Get all attendance (Admin)
- GET `/api/attendance/stats` - Get overall stats (Admin)

## Troubleshooting

- **MongoDB Connection Error**: Check your MONGO_URI in .env file
- **Port Already in Use**: Change PORT in .env or kill the process using the port
- **Admin Creation Failed**: Make sure MongoDB is running and connected
