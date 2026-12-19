const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(/\/+$/, "");
export const tokenKey = "skilllink-token";

export class ApiError extends Error {
  constructor(
    message: string,
    public field?: string,
  ) {
    super(message);
  }
}

// Ҳамаи дархостҳо аз ҳамин ҷо ба Express мераванд.
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const token = localStorage.getItem(tokenKey);
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = "Bearer " + token;
  // Барои FormData браузер сарлавҳаи multipart-ро худаш месозад.
  const isForm = body instanceof FormData;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  const response = await fetch(baseUrl + path, {
    method,
    signal,
    headers,
    body: isForm ? body : JSON.stringify(body),
    cache: "no-store",
  }).catch(() => {
    throw new Error("Нет связи с сервером. Проверьте запуск API.");
  });

  if (response.status === 204) return undefined as T;
  if (response.ok && path.startsWith("/uploads/")) return (await response.blob()) as T;
  if (response.status === 401 && path !== "/auth/login" && token === localStorage.getItem(tokenKey)) {
    localStorage.removeItem(tokenKey);
    window.location.replace("/login");
  }
  const data = await response.json();
  if (!response.ok) throw new ApiError(data.message || "Ошибка запроса", data.field);
  return data;
}
