import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import {
  isOriginAllowed,
  securityHeaders,
} from '../middleware/security';
import {
  createBoundedRateLimiter,
  createUploadConcurrencyLimiter,
} from '../middleware/requestControls';
import { validateFileSignature } from '../middleware/uploadValidation';

test('security headers and origin allowlist are enforced', () => {
  const headers = new Map<string, string>();
  let nextCalled = false;
  securityHeaders(
    {} as never,
    {
      setHeader: (name: string, value: string) => headers.set(name, value),
    } as never,
    () => { nextCalled = true; }
  );
  assert.equal(nextCalled, true);
  assert.equal(headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(headers.get('X-Frame-Options'), 'DENY');
  assert.equal(isOriginAllowed('http://127.0.0.1:5173'), true);
  assert.equal(isOriginAllowed('https://curelink-med-main.vercel.app'), false);
  assert.equal(isOriginAllowed('https://evil.example'), false);
});

test('bounded rate limiter rejects excess requests', () => {
  let nextCount = 0;
  let statusCode = 0;
  const limiter = createBoundedRateLimiter({
    windowMs: 60_000,
    limit: 2,
    maxEntries: 2,
  });
  const req = { ip: '127.0.0.1' };
  const res = {
    setHeader: () => {},
    status(code: number) {
      statusCode = code;
      return this;
    },
    json() {
      return this;
    },
  };
  const next = () => { nextCount += 1; };

  limiter(req as never, res as never, next);
  limiter(req as never, res as never, next);
  limiter(req as never, res as never, next);

  assert.equal(nextCount, 2);
  assert.equal(statusCode, 429);
});

test('upload concurrency limiter releases capacity after completion', () => {
  let nextCount = 0;
  let statusCode = 0;
  const limiter = createUploadConcurrencyLimiter(1);
  const first = new EventEmitter();
  const second = new EventEmitter();
  const response = (emitter: EventEmitter) => ({
    ...emitter,
    once: emitter.once.bind(emitter),
    status(code: number) {
      statusCode = code;
      return this;
    },
    json() {
      return this;
    },
  });

  limiter({} as never, response(first) as never, () => { nextCount += 1; });
  limiter({} as never, response(second) as never, () => { nextCount += 1; });
  assert.equal(nextCount, 1);
  assert.equal(statusCode, 429);

  first.emit('finish');
  limiter({} as never, response(second) as never, () => { nextCount += 1; });
  assert.equal(nextCount, 2);
});

test('file signature validation requires matching MIME and extension', () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0x00]);
  assert.equal(validateFileSignature({
    buffer: jpeg,
    mimetype: 'image/jpeg',
    originalname: 'prescription.jpg',
  } as never), true);
  assert.equal(validateFileSignature({
    buffer: jpeg,
    mimetype: 'image/jpeg',
    originalname: 'prescription.pdf',
  } as never), false);
  assert.equal(validateFileSignature({
    buffer: Buffer.from('%PDF-1.7'),
    mimetype: 'application/pdf',
    originalname: 'prescription.pdf',
  } as never), true);
  assert.equal(validateFileSignature({
    buffer: Buffer.from('not-a-pdf'),
    mimetype: 'application/pdf',
    originalname: 'prescription.pdf',
  } as never), false);
});

test('rejects traversal, alternate streams and extension spoofing', () => {
  for (const originalname of ['../test.pdf','test:rx.pdf','rx.pdf.exe','a'.repeat(151)+'.pdf']) {
    assert.equal(validateFileSignature({
      buffer: Buffer.from('%PDF-1.7'), mimetype:'application/pdf', originalname,
    }), false);
  }
});
