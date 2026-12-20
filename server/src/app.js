import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import trailRoutes from './routes/trailRoutes.js';
import placeRoutes from './routes/placeRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  // Safe HTTP headers, with exceptions for the only two outside services the page uses:
  // OpenStreetMap (map images) and Google (the "Continue with Google" script, frame and popup).
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'https://tile.openstreetmap.org'],
          'script-src': ["'self'", 'https://accounts.google.com/gsi/client'],
          'frame-src': ['https://accounts.google.com/gsi/'],
          'connect-src': ["'self'", 'https://accounts.google.com/gsi/'],
        },
      },
      // Lets Google's sign-in popup send its answer back to our page
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      // Google and OpenStreetMap both ask which website is calling them. Send our domain only, never the page.
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
  );
  app.use(cors({ origin: env.clientUrl }));
  app.use(express.json({ limit: '100kb' }));
  if (env.nodeEnv === 'development') app.use(morgan('dev')); // log each request

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/trails', trailRoutes);
  app.use('/api/places', placeRoutes);
  app.use('/api', notFound);

  // In production one server does everything: it also serves the built React app.
  const clientBuild = path.resolve(import.meta.dirname, '../../client/dist');
  if (env.nodeEnv === 'production' && fs.existsSync(clientBuild)) {
    app.use(express.static(clientBuild));
    app.get('/{*any}', (_req, res) => res.sendFile(path.join(clientBuild, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
