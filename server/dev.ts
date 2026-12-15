/**
 * API en développement (`pnpm dev:api`) : port 3001, derrière le proxy de
 * `vp dev` (port 3000), qui sert le front.
 */
process.env.PORT ??= '3001';
void import('./node');
