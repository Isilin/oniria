import { describe, expect, it } from 'vite-plus/test';

import { toApiRequest } from './vercel-request';

describe('toApiRequest', () => {
  it('rend son chemin à une requête réécrite par vercel.json', () => {
    const request = toApiRequest(
      new Request(
        'https://oniria.vercel.app/api/server?__path=sheets/abc/xp&x=1',
        { method: 'POST', body: '{}' },
      ),
    );
    expect(request.url).toBe('https://oniria.vercel.app/api/sheets/abc/xp?x=1');
    expect(request.method).toBe('POST');
  });

  it('laisse une requête directe telle quelle', () => {
    const original = new Request('https://oniria.vercel.app/api/health');
    expect(toApiRequest(original)).toBe(original);
  });
});
