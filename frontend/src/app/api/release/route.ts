import { resolveBackendApiUrl } from '../_lib/backend-proxy';

export const dynamic = 'force-dynamic';

function revision(value: string | null | undefined): string | null {
  return value && /^[0-9a-f]{40}$/.test(value) ? value : null;
}

export async function GET(): Promise<Response> {
  const frontend = revision(process.env.VERCEL_GIT_COMMIT_SHA);
  let backend: string | null = null;
  try {
    const response = await fetch(`${resolveBackendApiUrl()}/api/health/ready`, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5_000),
    });
    if (response.ok) {
      backend = revision(response.headers.get('x-release-revision'));
    }
  } catch {
    // A cold or unreachable backend has not passed readiness.
  }

  return Response.json(
    { frontend, backend },
    {
      status: frontend && backend ? 200 : 503,
      headers: { 'cache-control': 'no-store' },
    }
  );
}
