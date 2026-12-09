import { afterEach, expect, it, vi } from 'vitest';
import { GET } from './route';

const frontend = 'a'.repeat(40);
const backend = 'b'.repeat(40);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('reports both served revisions when the production backend is ready', async () => {
  vi.stubEnv('VERCEL_GIT_COMMIT_SHA', frontend);
  vi.stubEnv('BACKEND_API_URL', 'https://backend.test/');
  const fetchBackend = vi
    .fn()
    .mockResolvedValue(new Response(null, { headers: { 'x-release-revision': backend } }));
  vi.stubGlobal('fetch', fetchBackend);

  const response = await GET();

  expect(fetchBackend).toHaveBeenCalledWith(
    'https://backend.test/api/health/ready',
    expect.objectContaining({ cache: 'no-store', redirect: 'error' })
  );
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual({ frontend, backend });
});

it.each([200, 503])(
  'fails to report a verified release for an unversioned or unready backend (%i)',
  async (status) => {
    vi.stubEnv('VERCEL_GIT_COMMIT_SHA', frontend);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status })));

    const response = await GET();

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ frontend, backend: null });
  }
);

it('fails to report a verified release for an unversioned frontend', async () => {
  vi.stubEnv('VERCEL_GIT_COMMIT_SHA', '');
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response(null, { headers: { 'x-release-revision': backend } }))
  );

  const response = await GET();

  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ frontend: null, backend });
});
