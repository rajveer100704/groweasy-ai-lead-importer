import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import importRoutes from './routes/import.routes';
import { errorHandler } from './middleware/error.middleware';
import { config } from './config';
import { requestIdMiddleware } from './middleware/request-id.middleware';

const app = express();

app.use(requestIdMiddleware);

// Security Middlewares
app.use(helmet());
app.use(cors({
  origin: config.corsOrigin,
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));

// Rate Limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Max 10 requests per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please wait before trying again.',
    }
  }
});
app.use('/api', limiter);

// JSON / Urlencoded parsed middlewares (even though import is multipart/form-data)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root Endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    service: 'GrowEasy AI Lead Importer API',
    version: '1.0.0',
    status: 'running',
    documentation: '/health',
    importEndpoint: '/api/import',
  });
});

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Import API routes
app.use('/api', importRoutes);

// Global Error Handler
app.use(errorHandler);

export default app;
