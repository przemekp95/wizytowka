import { afterEach, beforeEach, vi } from 'vitest';

export function setupProxyTests(clientIpHeader: string) {
  const fetchSpy = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv('INTERNAL_PROXY_SHARED_SECRET', 'proxy-secret');
    vi.stubEnv('INTERNAL_PROXY_CLIENT_IP_HEADER', clientIpHeader);
    vi.stubGlobal('fetch', fetchSpy.mockReset());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  return fetchSpy;
}
