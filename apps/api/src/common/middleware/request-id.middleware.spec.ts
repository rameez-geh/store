import { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { RequestWithId } from '../types/express-request.js';
import { RequestIdMiddleware } from './request-id.middleware.js';

function run(incoming?: string) {
  const req = { header: () => incoming } as unknown as RequestWithId;
  const res = { setHeader: vi.fn() } as unknown as Response;
  const next = vi.fn();
  new RequestIdMiddleware().use(req, res, next);
  return { req, res, next };
}

const UUID = /^[0-9a-f-]{36}$/;

describe('RequestIdMiddleware', () => {
  it('keeps a safe incoming id', () => {
    const { req, res, next } = run('abc-123.DEF_4');
    expect(req.requestId).toBe('abc-123.DEF_4');
    expect(res.setHeader).toHaveBeenCalledWith('x-request-id', 'abc-123.DEF_4');
    expect(next).toHaveBeenCalled();
  });

  it('generates an id when none is sent', () => {
    expect(run().req.requestId).toMatch(UUID);
  });

  it.each([['a'.repeat(129)], ['bad id'], ['line\nbreak'], ['<script>']])(
    'replaces an unsafe id: %j',
    (incoming) => {
      expect(run(incoming).req.requestId).toMatch(UUID);
    },
  );
});
