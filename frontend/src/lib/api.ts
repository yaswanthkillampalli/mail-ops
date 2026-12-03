const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(
  /\/+$/,
  ""
)

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong."
) {
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return "The request timed out. Please try again."
  }
  return error instanceof Error ? error.message : fallback
}

export async function getJson<T>(
  url: string,
  signal?: AbortSignal
): Promise<T> {
  const timeoutSignal = AbortSignal.timeout(15_000)
  const requestSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal
  const response = await fetch(apiUrl(url), { signal: requestSignal })
  if (!response.ok) {
    throw new Error(
      `Request failed (${response.status} ${response.statusText})`
    )
  }

  const data: T = await response.json()
  return data
}
