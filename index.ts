import * as Sentry from '@sentry/bun';
import Bun from 'bun';
import { type Context, Hono } from 'hono';
import { cors } from 'hono/cors';
import { etag } from 'hono/etag';
import { logger } from 'hono/logger';
import { prettyJSON } from 'hono/pretty-json';
import { secureHeaders } from 'hono/secure-headers';
import { timeout } from 'hono/timeout';

import apiRouter from './src/router/router';

Sentry.init({ dsn: Bun.env.SENTRY_DSN, environment: Bun.env.NODE_ENV || 'local', tracesSampleRate: 1.0 });
const app = new Hono();

app.use('*', etag(), logger());
app.use('*', prettyJSON());
app.use('*', cors());
app.use('*', timeout(10 * 1000));
app.use(secureHeaders());

app.get('/', (c) => {
  return c.json({ msg: 'Welcome To Bun.js Api!' });
});

app.mount('/', apiRouter.fetch);
app.notFound((c: Context) => c.json({ msg: 'Not Found' }, 404));

export default { port: Bun.env.PORT || 3000, fetch: app.fetch };
