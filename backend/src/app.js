
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const config = require('./config/env');
const logger = require('./logger/logger');
const routes = require('./routes/index');
const {
  requestIdMiddleware,
  notFoundHandler,
  errorHandler
} = require('./middleware/errorHandler');

const app = express();

// Trust proxy for Render and other reverse proxies
if (config.nodeEnv === 'production') {
  app.set('trust proxy', 1);
}

// Security & core middleware
app.use(helmet());

const allowedOrigins = [
  config.frontendUrl,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(
  express.json({
    limit: '1mb',
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use(requestIdMiddleware);

// Root route
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'AI FlightWise API is running 🚀',
  });
});

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'OK',
    timestamp: new Date().toISOString(),
  });
});

// API rate limiting
if (config.nodeEnv !== 'test') {
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: config.nodeEnv === 'development' ? 2000 : 100,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );
}

// Request logging
app.use((req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    logger.info('request', {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: Date.now() - start,
    });
  });

  next();
});

// API routes
app.use('/api', routes);

// Error handling (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
