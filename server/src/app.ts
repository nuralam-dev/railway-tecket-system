import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, HttpError } from './middleware/error-handler.js';
import { notFound } from './middleware/not-found.js';
import { AUTH_BASE_PATH, getAuthNodeHandler } from './modules/identity/index.js';
import { issueCsrfToken, requireCsrfToken } from './middleware/csrf.js';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    // Requests without Origin include health probes and server-to-server calls.
    if (origin === undefined || origin === env.CLIENT_ORIGIN) {
      callback(null, true);
    } else {
      callback(new HttpError(403, 'origin_not_allowed', 'Origin not allowed'));
    }
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'OPTIONS', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
}));
app.get('/api/v1/csrf', issueCsrfToken);
app.use('/api/v1', requireCsrfToken);
// Better Auth owns /api/v1/auth/* and reads the request stream itself, so
// it is mounted before body parsing (AD-07; full path is preserved).
app.use((request, response, next) => {
  const path = request.url.split('?')[0] ?? '';
  if (path === AUTH_BASE_PATH || path.startsWith(`${AUTH_BASE_PATH}/`)) {
    getAuthNodeHandler()(request, response).catch(next);
    return;
  }
  next();
});
app.use(express.json({ limit: '100kb' }));

app.get('/api/v1/health', (_request, response) => {
  response.set('Cache-Control', 'no-store').json({ status: 'ok' });
});

app.use(notFound);
app.use(errorHandler);
