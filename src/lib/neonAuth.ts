import { createAuthClient } from '@neon/auth';
import { apiUrl } from '@/lib/api';

let cachedBaseUrl: string | null = null;

export async function getNeonAuthBaseUrl(): Promise<string | null> {
  if (cachedBaseUrl) return cachedBaseUrl;
  try {
    const res = await fetch(apiUrl('/api/auth/config'));
    if (!res.ok) return null;
    const data = (await res.json()) as { authBaseUrl?: string | null };
    cachedBaseUrl = data.authBaseUrl ?? null;
    return cachedBaseUrl;
  } catch {
    return null;
  }
}

export async function getNeonAuthClient() {
  const baseUrl = await getNeonAuthBaseUrl();
  if (!baseUrl) return null;
  return createAuthClient(baseUrl);
}
