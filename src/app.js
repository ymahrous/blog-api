const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const jsYaml = require('js-yaml');
const fs = require('fs');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');

const app = express();

// --- Security & utility middleware ---
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many requests from this IP, please try again later.',
  },
});
app.use(limiter);

// --- API Documentation (Swagger UI) ---
try {
  const PORT = process.env.PORT || 5000;
  const swaggerDocument = jsYaml.load(
    fs.readFileSync(path.join(__dirname, '..', 'docs', 'swagger.yaml'), 'utf8')
  );
  // Override the servers list so "Try it out" hits the correct port
  swaggerDocument.servers = [
    { url: `http://localhost:${PORT}`, description: 'Local development server' },
  ];
  const swaggerUiOptions = {
    swaggerOptions: {
      persistAuthorization: true,
    },
    customSiteTitle: 'Blog API Docs',
  };
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, swaggerUiOptions));
  console.log(`Swagger UI available at http://localhost:${PORT}/api-docs`);
} catch (err) {
  console.error('Swagger docs failed to load:', err.message);
}

// --- Health check ---
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'success', message: 'API is running.' });
});

// --- Routes ---
app.use('/auth', authRoutes);
app.use('/posts', postRoutes);

// --- 404 + centralized error handling ---
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
