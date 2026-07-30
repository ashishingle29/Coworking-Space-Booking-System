const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/error');

const setupSwagger = require('./config/swagger');

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
    optionsSuccessStatus: 200,
  })
);
app.use(express.json());

// Swagger Interactive API Documentation
setupSwagger(app);

// Routes
app.use('/auth', require('./routes/authRoutes'));
app.use('/spaces', require('./routes/spaceRoutes'));
app.use('/bookings', require('./routes/bookingRoutes'));
app.use('/maintenance', require('./routes/maintenanceRoutes'));

// 404 Fallback Handler
app.use((req, res) => {
  res.status(404).json({
    error: {
      message: `Cannot ${req.method} ${req.originalUrl}`,
      code: 'NOT_FOUND',
    },
  });
});

// Centralized Error Middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);

  // Keep-Alive self-ping to prevent Render Free tier idle sleep
  const externalUrl = process.env.RENDER_EXTERNAL_URL || 'https://coworking-backend-33g6.onrender.com';
  if (process.env.NODE_ENV === 'production' || process.env.RENDER_EXTERNAL_URL) {
    setInterval(() => {
      const https = require('https');
      https.get(`${externalUrl}/spaces`, (res) => {
        console.log(`[Keep-Alive] Pinged ${externalUrl}/spaces - Status: ${res.statusCode}`);
      }).on('error', (err) => {
        console.error('[Keep-Alive] Ping error:', err.message);
      });
    }, 10 * 60 * 1000); // Ping every 10 minutes
  }
});
