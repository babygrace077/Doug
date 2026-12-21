export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || "Une erreur est survenue.");
  }
  return data;
}

export function withOwner(path: string, owner?: string | null): string {
  if (!owner) return path;
  const join = path.includes("?") ? "&" : "?";
  return `${path}${join}pour=${encodeURIComponent(owner)}`;
}
