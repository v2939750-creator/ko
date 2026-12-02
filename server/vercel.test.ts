import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveVercelRequestUrl } from '../api/index';

test('resolveVercelRequestUrl restores rewritten API sub-paths and preserves query parameters', () => {
  assert.equal(resolveVercelRequestUrl('/api?__vpath=/api/health'), '/api/health');
  assert.equal(
    resolveVercelRequestUrl('/api?__vpath=/api/products&category=hoodies&sort=price_asc'),
    '/api/products?category=hoodies&sort=price_asc'
  );
  assert.equal(
    resolveVercelRequestUrl('/api?__vpath=/api/orders/track/ZVR-2026-1001'),
    '/api/orders/track/ZVR-2026-1001'
  );
});

test('resolveVercelRequestUrl restores rewritten uploads, sitemap.xml, and robots.txt', () => {
  assert.equal(resolveVercelRequestUrl('/api?__vpath=/uploads/banner.jpg'), '/uploads/banner.jpg');
  assert.equal(resolveVercelRequestUrl('/api?__vpath=/sitemap.xml'), '/sitemap.xml');
  assert.equal(resolveVercelRequestUrl('/api?__vpath=/robots.txt'), '/robots.txt');
});

test('resolveVercelRequestUrl passes non-rewritten URLs through untouched', () => {
  assert.equal(resolveVercelRequestUrl('/api/products?new=1'), '/api/products?new=1');
  assert.equal(resolveVercelRequestUrl(undefined), '/');
});
