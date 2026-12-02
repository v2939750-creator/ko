export function extractPrimaryHost(
  forwardedHost?: string | string[],
  host?: string | string[]
): string {
  const raw = Array.isArray(forwardedHost)
    ? forwardedHost[0]
    : forwardedHost || (Array.isArray(host) ? host[0] : host) || '';
  return raw.split(',')[0]?.trim().toLowerCase() || '';
}

export function extractPrimaryProtocol(
  forwardedProto?: string | string[],
  protocol?: string
): string {
  const raw = Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto || protocol || 'https';
  const proto = raw.split(',')[0]?.trim().toLowerCase();
  return proto === 'http' || proto === 'https' ? proto : 'https';
}

export function resolveCanonicalBaseUrl(options: {
  appUrl?: string;
  renderUrl?: string;
  vercelUrl?: string;
  forwardedProto?: string | string[];
  forwardedHost?: string | string[];
  host?: string | string[];
  protocol?: string;
}): string {
  const normalizedVercel = options.vercelUrl?.trim()
    ? /^https?:\/\//i.test(options.vercelUrl.trim())
      ? options.vercelUrl.trim()
      : `https://${options.vercelUrl.trim()}`
    : '';
  const configured = (
    options.appUrl?.trim() ||
    options.renderUrl?.trim() ||
    normalizedVercel ||
    ''
  ).replace(/\/+$/, '');
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured;
  }
  const host = extractPrimaryHost(options.forwardedHost, options.host);
  if (!host) {
    return 'https://zevrn.in';
  }
  const proto = extractPrimaryProtocol(options.forwardedProto, options.protocol);
  return `${proto}://${host}`.replace(/\/+$/, '');
}

export function escapeXml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
