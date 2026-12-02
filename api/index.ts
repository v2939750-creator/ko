import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/app';

const app = createApiApp();

export function resolveVercelRequestUrl(rawUrl: string | undefined): string {
  const input = rawUrl || '/';
  const parsed = new URL(input, 'http://localhost');
  const vpath = parsed.searchParams.get('__vpath');
  if (!vpath) return input;
  parsed.searchParams.delete('__vpath');
  const remainingQuery = parsed.searchParams.toString();
  const normalizedPath = vpath.startsWith('/') ? vpath : `/${vpath}`;
  return remainingQuery ? `${normalizedPath}?${remainingQuery}` : normalizedPath;
}

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  req.url = resolveVercelRequestUrl(req.url);
  app(req, res);
}
