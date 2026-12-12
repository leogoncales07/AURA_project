import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { pino } from 'pino';
import { AppError } from './utilitarios/appError.js';
import { globalErrorHandler } from './middleware/errorHandler.js';

// Routes
import accountRouter from './rotas/accountRoutes.js';
import settingsRouter from './rotas/settingsRoutes.js';
import integrationRouter from './rotas/integrationRoutes.js';
import authRouter from './rotas/authRoutes.js';
import libraryRouter from './rotas/libraryRoutes.js';
import questionnairesRouter from './rotas/questionnairesRoutes.js';
import assessmentsRouter from './rotas/assessmentsRoutes.js';
import companionRouter from './rotas/companionRoutes.js';
import progressRouter from './rotas/progressRoutes.js';

const app = express();
const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (!Number.isInteger(proxyHops) || proxyHops < 0 || proxyHops > 3) throw new Error('TRUST_PROXY_HOPS must be an integer between 0 and 3.');
if (proxyHops) app.set('trust proxy', proxyHops);
const logger = pino({
  transport: {
    target: 'pino-pretty',
    options: { colorize: true }
  }
});

// 1) GLOBAL MIDDLEWARES
// Allow all origins in development (Expo Go / mobile doesn't send a browser Origin header)
app.use(cors({
  origin: (origin, callback) => {
    const origins = (process.env.CORS_ORIGINS || 'http://localhost:3000').split(',').map(value => value.trim());
    if (!origin || process.env.NODE_ENV !== 'production' || origins.includes(origin)) return callback(null, true);
    callback(new AppError('Origin not allowed', 403));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Owner-Secret', 'Bypass-Tunnel-Reminder'],
}));

// Set security HTTP headers
app.use(helmet());

// Development logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Limit requests from same API
const limiter = rateLimit({
  max: 100,
  windowMs: 60 * 1000,
  message: 'Too many requests from this IP, please try again in a minute!'
});
app.use('/api', limiter);
app.use('/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 60 }));
app.use('/companion', limiter);
app.use('/assessments', limiter);
app.use('/progress', limiter);

// Body parser, reading data from body into req.body
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// 2) ROUTES
app.use('/auth', authRouter);
app.use('/library', libraryRouter);
app.use('/questionnaires', questionnairesRouter);
app.use('/assessments', assessmentsRouter);
app.use('/companion', companionRouter);
app.use('/progress', progressRouter);
app.use('/api/v1/account', accountRouter);
app.use('/api/v1/settings', settingsRouter);
app.use('/api/v1/integrations', integrationRouter);

app.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'AURA API is running'
  });
});

app.get('/health', (req, res) => {
  res.set('Cache-Control', 'no-store').json({
    status: 'ok',
    service: 'aura-api',
    schoolDemo: process.env.AURA_SCHOOL_DEMO === 'true'
  });
});

// 3) ERROR HANDLING
app.use((req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

app.use(globalErrorHandler);

export default app;
