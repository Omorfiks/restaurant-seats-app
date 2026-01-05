export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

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
  const res = await fetch(`${API_URL}${path}`, {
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






