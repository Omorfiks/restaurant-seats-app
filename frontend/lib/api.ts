// Используем относительный путь через Next.js proxy для обхода mixed content
// В браузере запросы идут через /api/* который проксируется на backend
const getApiUrl = () => {
  if (typeof window !== 'undefined') {
    // В браузере используем относительный путь через proxy
    return '/api';
  }
  // На сервере (SSR) используем полный URL
  return process.env.NEXT_PUBLIC_API_URL || 'http://192.168.60.238:3001';
};

export const API_URL = getApiUrl();

export type OrgListItem = {
  id: string;
  name: string;
  description: string | null;
  address: string | null;
  lat: number;
  lng: number;
  totalCapacity: number;
  occupiedNow: number;
  freeNow: number;
  updatedAt: string;
  telegramUrl: string | null;
  vkUrl: string | null;
  imageUrl: string | null;
  distanceMeters: number;
};

export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    // Убеждаемся, что path начинается с /
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = `${API_URL}${normalizedPath}`;
    console.log('API Request:', url); // Для отладки
    
    const res = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(text || `Request failed: ${res.status}`);
    }
    return (await res.json()) as T;
  } catch (error) {
    console.error('API request failed:', error);
    console.error('API_URL:', API_URL);
    console.error('Path:', path);
    console.error('Full URL:', `${API_URL}${path}`);
    throw error;
  }
}

export async function apiPost<T>(
  path: string,
  body: unknown,
  init?: RequestInit,
): Promise<T> {
  return apiGet<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
    ...init,
  });
}

export async function apiPatch<T>(
  path: string,
  body: unknown,
  init?: RequestInit,
): Promise<T> {
  return apiGet<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
    ...init,
  });
}






