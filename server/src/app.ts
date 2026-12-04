import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { env } from './config/env.js';
import { requireAuth, requirePasswordChanged } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { apiLimiter, sameOriginOnly } from './middleware/security.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { categoriesRoutes } from './modules/categories/categories.routes.js';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { productsRoutes } from './modules/products/products.routes.js';
import { usersRoutes } from './modules/users/users.routes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          styleSrc: ["'self'", "'unsafe-inline'"],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: env.COOKIE_SECURE ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
      // HSTS somente quando o sistema estiver em HTTPS
      strictTransportSecurity: env.COOKIE_SECURE ? undefined : false,
    }),
  );
  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  // ---- API ----
  const api = express.Router();
  api.use(apiLimiter, sameOriginOnly);
  api.get('/health', (_req, res) => res.json({ ok: true }));
  api.use('/auth', authRoutes);

  const secured = express.Router();
  secured.use(requireAuth, requirePasswordChanged);
  secured.use('/products', productsRoutes);
  secured.use('/categories', categoriesRoutes);
  secured.use('/users', usersRoutes);
  secured.use('/dashboard', dashboardRoutes);
  api.use(secured);
  api.use(notFoundHandler);

  app.use('/api', api);

  // ---- Fotos (somente usuarios logados). Nomes unicos => cache longo e seguro. ----
  app.use('/uploads', requireAuth, express.static(env.uploadsDir, { immutable: true, maxAge: '365d', index: false, fallthrough: false }));

  // ---- Interface web compilada (modo producao: npm run build && npm start) ----
  if (existsSync(env.webDistDir)) {
    app.use(express.static(env.webDistDir, { index: false, maxAge: '1h' }));
    app.get(/^\/(?!api|uploads).*/, (_req, res) => res.sendFile(join(env.webDistDir, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
