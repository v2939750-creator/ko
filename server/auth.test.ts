import test from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import {
  clearSessionCookie,
  hashPassword,
  parseCookies,
  setFallbackSecretProvider,
  setSessionCookie,
  signRazorpayOrderPayment,
  signSessionToken,
  verifyPassword,
  verifyRazorpayPaymentSignature,
  verifySessionToken,
} from './auth';

function createMockRes() {
  const headers: Record<string, string[]> = {};
  const res = {
    append(name: string, value: string | string[]) {
      const key = name.toLowerCase();
      if (!headers[key]) headers[key] = [];
      if (Array.isArray(value)) headers[key].push(...value);
      else headers[key].push(value);
      return this;
    },
  } as unknown as Response;
  return { res, headers };
}

test('hashPassword and verifyPassword validate matching passwords and reject wrong ones', () => {
  const hash = hashPassword('ZevrnPass!2026');
  assert.equal(verifyPassword('ZevrnPass!2026', hash), true);
  assert.equal(verifyPassword('WrongPass!2026', hash), false);
  assert.equal(verifyPassword('anything', 'malformed-hash'), false);
});

test('signSessionToken and verifySessionToken enforce expiry and persisted fallback secret', () => {
  setFallbackSecretProvider(() => 'zevrn-unit-test-fallback-secret-1234567890');
  const token = signSessionToken({ userId: 42, email: 'member@zevrn.in', role: 'customer' }, 120);
  const decoded = verifySessionToken(token);
  assert.ok(decoded);
  assert.equal(decoded.userId, 42);
  assert.equal(decoded.email, 'member@zevrn.in');
  assert.equal(decoded.role, 'customer');

  const expiredToken = signSessionToken({ userId: 7, email: 'expired@zevrn.in', role: 'admin' }, -10);
  assert.equal(verifySessionToken(expiredToken), null);
  assert.equal(verifySessionToken('invalid.token'), null);
});

test('setSessionCookie and clearSessionCookie emit protocol-aware flags', () => {
  const httpMock = createMockRes();
  const httpReq = { secure: false, protocol: 'http', headers: {} } as unknown as Request;
  setSessionCookie(httpMock.res, 'zevrn_session', 'abc123', httpReq);
  const httpCookie = httpMock.headers['set-cookie']?.[0] || '';
  assert.match(httpCookie, /HttpOnly/);
  assert.match(httpCookie, /SameSite=Lax/);
  assert.doesNotMatch(httpCookie, /Secure/);

  const httpsMock = createMockRes();
  const httpsReq = {
    secure: false,
    protocol: 'http',
    headers: { 'x-forwarded-proto': 'https' },
  } as unknown as Request;
  setSessionCookie(httpsMock.res, 'zevrn_session', 'abc123', httpsReq);
  const httpsCookie = httpsMock.headers['set-cookie']?.[0] || '';
  assert.match(httpsCookie, /Secure/);
  assert.match(httpsCookie, /SameSite=None/);
  assert.match(httpsCookie, /Partitioned/);

  const clearMock = createMockRes();
  clearSessionCookie(clearMock.res, 'zevrn_session', httpReq);
  const clearCookie = clearMock.headers['set-cookie']?.[0] || '';
  assert.match(clearCookie, /Max-Age=0/);
});

test('parseCookies decodes values safely', () => {
  const parsed = parseCookies('zevrn_session=tok%2B1; zevrn_admin_session=adm1');
  assert.equal(parsed.zevrn_session, 'tok+1');
  assert.equal(parsed.zevrn_admin_session, 'adm1');
});

test('signRazorpayOrderPayment and verifyRazorpayPaymentSignature validate HMAC', () => {
  const sig = signRazorpayOrderPayment('order_test_1', 'pay_test_1');
  assert.equal(verifyRazorpayPaymentSignature('order_test_1', 'pay_test_1', sig), true);
  assert.equal(verifyRazorpayPaymentSignature('order_test_1', 'pay_test_2', sig), false);
});
