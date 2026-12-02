let customerTokenInMemory: string | null = null;
let adminTokenInMemory: string | null = null;

export function setCustomerToken(token: string | null): void {
  customerTokenInMemory = token;
}

export function setAdminToken(token: string | null): void {
  adminTokenInMemory = token;
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit & { isAdmin?: boolean } = {}
): Promise<T> {
  const { isAdmin, headers, ...rest } = options;
  const token = isAdmin ? adminTokenInMemory : customerTokenInMemory;

  const mergedHeaders: Record<string, string> = {
    'X-Requested-With': 'ZEVRN',
    ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers as Record<string, string> | undefined),
  };

  const res = await fetch(url, {
    credentials: 'include',
    headers: mergedHeaders,
    ...rest,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
