const ALLOWED_IMAGE_HOST_SUFFIXES = [".showroom-live.com", ".showroom-cdn.com"] as const;
const ALLOWED_IMAGE_HOSTS = new Set(["showroom-live.com", "showroom-cdn.com"]);
const URL_KEY_PATTERN = /^[A-Za-z0-9_.-]+$/;

export function sanitizeImageUrl(rawUrl: unknown): string | undefined {
  if (typeof rawUrl !== "string" || rawUrl.length === 0) {
    return undefined;
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") {
      return undefined;
    }

    const hostname = parsed.hostname.toLowerCase();
    const isAllowedHost =
      ALLOWED_IMAGE_HOSTS.has(hostname) ||
      ALLOWED_IMAGE_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix));
    if (!isAllowedHost) {
      return undefined;
    }

    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function buildShowroomRoomUrl(urlKey: unknown): string | undefined {
  if (typeof urlKey !== "string" || urlKey.length === 0) {
    return undefined;
  }
  if (urlKey === "." || urlKey === ".." || !URL_KEY_PATTERN.test(urlKey)) {
    return undefined;
  }
  return `https://www.showroom-live.com/r/${encodeURIComponent(urlKey)}`;
}
