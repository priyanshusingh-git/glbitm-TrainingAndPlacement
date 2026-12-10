import { resolveApiBaseUrl } from '../api';

describe('resolveApiBaseUrl', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.NEXT_PUBLIC_API_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.NEXT_PUBLIC_VERCEL_URL;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('defaults to empty string (relative /api) when NEXT_PUBLIC_API_URL is unset or "/"', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000';
    process.env.NEXT_PUBLIC_VERCEL_URL = 'preview-123.vercel.app';

    expect(resolveApiBaseUrl()).toBe('');

    process.env.NEXT_PUBLIC_API_URL = '/';
    expect(resolveApiBaseUrl()).toBe('');
  });

  it('preserves explicit external API URLs without trailing /api or /', () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.glbitm.org/api/';
    expect(resolveApiBaseUrl()).toBe('https://api.glbitm.org');
  });
});
