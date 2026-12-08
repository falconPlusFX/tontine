const BASE_URL = process.env.EXPO_PUBLIC_API_URL;
const API_BASE_URL = BASE_URL?.replace(/\/+$/, '');
const API_URL = API_BASE_URL?.endsWith('/api/v1') ? API_BASE_URL : `${API_BASE_URL}/api/v1`;
let authToken: string | null = null;
type ApiErrorPayload = { message?: string; errors?: Record<string, string | string[]> };
export function setAuthToken(token: string | null) { authToken = token; }
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!API_BASE_URL) throw new Error('API non configurée');
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}), ...options.headers }
  });
  const payload: ApiErrorPayload | null = await response.json().catch(() => null);
  if (!response.ok) {
    const validationMessage = payload?.errors
      ? Object.values(payload.errors).flat().find((message) => typeof message === 'string')
      : undefined;
    throw new Error(validationMessage || payload?.message || `Erreur ${response.status}`);
  }
  return payload as T;
}
export const isDemoMode = !BASE_URL;
