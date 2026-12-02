import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeXml, extractPrimaryHost, extractPrimaryProtocol, resolveCanonicalBaseUrl } from './domain';

test('extractPrimaryHost extracts first trimmed host from forwarded headers', () => {
  assert.equal(extractPrimaryHost('zevrn.in, zevrn.embarko.app', 'localhost:3000'), 'zevrn.in');
  assert.equal(extractPrimaryHost(undefined, 'WWW.ZEVRN.IN'), 'www.zevrn.in');
  assert.equal(extractPrimaryHost(undefined, undefined), '');
});

test('extractPrimaryProtocol normalizes protocol headers safely', () => {
  assert.equal(extractPrimaryProtocol('https, http', 'http'), 'https');
  assert.equal(extractPrimaryProtocol(undefined, 'http'), 'http');
  assert.equal(extractPrimaryProtocol('javascript', 'http'), 'https');
});

test('resolveCanonicalBaseUrl prioritizes configured APP_URL and strips trailing slashes', () => {
  assert.equal(
    resolveCanonicalBaseUrl({
      appUrl: 'https://zevrn.in///',
      renderUrl: 'https://zevrn.onrender.com',
      forwardedProto: 'http',
      forwardedHost: 'zevrn.embarko.app',
    }),
    'https://zevrn.in'
  );
  assert.equal(
    resolveCanonicalBaseUrl({
      appUrl: '',
      forwardedProto: 'https, http',
      forwardedHost: 'zevrn.in, zevrn.embarko.app',
      host: '127.0.0.1:3000',
    }),
    'https://zevrn.in'
  );
  assert.equal(
    resolveCanonicalBaseUrl({
      appUrl: '',
      vercelUrl: 'zevrn.vercel.app',
      forwardedProto: 'http',
      host: 'localhost:3000',
    }),
    'https://zevrn.vercel.app'
  );
});

test('escapeXml escapes special XML characters', () => {
  assert.equal(escapeXml('https://zevrn.in/product/tee?a=1&b="2"'), 'https://zevrn.in/product/tee?a=1&amp;b=&quot;2&quot;');
});
