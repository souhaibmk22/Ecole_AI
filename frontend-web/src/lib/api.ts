export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

/**
 * Client HTTP centralisé vers l'API Gateway NestJS (:4000/api).
 * Utilise le fetch() natif de Next.js / TypeScript sans dépendance lourde.
 */
export async function gatewayFetch<T = any>(
  path: string,
  init?: RequestInit & { token?: string | null; timeoutMs?: number }
): Promise<T> {
  const { token, timeoutMs = 6000, ...fetchInit } = init || {};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers: Record<string, string> = {
      ...(fetchInit.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...((fetchInit.headers as Record<string, string>) || {}),
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const res = await fetch(`${API_BASE_URL}${normalizedPath}`, {
      ...fetchInit,
      headers,
      cache: "no-store",
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = Array.isArray(data?.message)
        ? data.message.join(", ")
        : data?.message || data?.error || `Erreur API Gateway (${res.status})`;
      throw new Error(errMsg);
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Téléversement multipart vers MinIO S3 via l'API Gateway (POST /api/storage/upload).
 */
export async function uploadToGatewayMinio(
  file: File | Blob,
  fileName: string,
  bucket: "ecole-courses" | "ecole-assignments" | "ecole-documents" | "ecole-avatars" = "ecole-courses",
  token?: string | null
): Promise<{
  bucket: string;
  objectKey: string;
  fileKey: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  url: string;
}> {
  const formData = new FormData();
  formData.append("file", file, fileName);
  formData.append("bucket", bucket);

  const res = await gatewayFetch<any>("/storage/upload", {
    method: "POST",
    body: formData,
    token,
    timeoutMs: 25000,
  });

  return {
    ...res,
    url: resolveStorageUrl(res.fileKey || `${res.bucket}/${res.objectKey}`),
  };
}

/**
 * Résout une clé MinIO (ex: "ecole-courses/123_cours.pdf") en URL HTTP streamée par l'API Gateway.
 */
export function resolveStorageUrl(fileKeyOrUrl?: string | null, download = false): string {
  if (!fileKeyOrUrl) return "";
  if (
    fileKeyOrUrl.startsWith("http://") ||
    fileKeyOrUrl.startsWith("https://") ||
    fileKeyOrUrl.startsWith("/mock-storage/") ||
    fileKeyOrUrl.startsWith("#")
  ) {
    return fileKeyOrUrl;
  }
  if (fileKeyOrUrl.startsWith("/storage/")) {
    return `${API_BASE_URL}${fileKeyOrUrl}${download ? "?download=1" : ""}`;
  }
  const slashIdx = fileKeyOrUrl.indexOf("/");
  if (slashIdx > 0) {
    const bucket = fileKeyOrUrl.slice(0, slashIdx);
    const key = fileKeyOrUrl.slice(slashIdx + 1);
    return `${API_BASE_URL}/storage/file/${bucket}/${encodeURIComponent(key)}${
      download ? "?download=1" : ""
    }`;
  }
  return `${API_BASE_URL}/storage/file/ecole-courses/${encodeURIComponent(fileKeyOrUrl)}${
    download ? "?download=1" : ""
  }`;
}

export function formatDa(amount?: number | null): string {
  return `${Math.round(amount || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ")} DA`;
}
