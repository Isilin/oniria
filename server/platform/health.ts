import { Hono } from 'hono';

/** Healthcheck du conteneur : l'API répond et joint sa base. */
export const healthRoutes = (checkDatabase: () => Promise<void>) =>
  new Hono().get('/health', async (c) => {
    c.header('Cache-Control', 'no-store');
    try {
      await checkDatabase();
      return c.json({ status: 'ok' as const }, 200);
    } catch (error) {
      console.error('Healthcheck failed:', error);
      return c.json({ status: 'error' as const }, 503);
    }
  });
