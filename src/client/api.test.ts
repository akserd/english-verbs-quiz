import { afterEach, describe, expect, it, vi } from 'vitest';
import { qLie } from '../../tests/fakes/fixtures';
import { ApiError, submitAnswer } from './api';

describe('api client', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('wraps network failures in ApiError', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('offline'))));
    await expect(submitAnswer({ question: qLie, userAnswer: 'x' })).rejects.toBeInstanceOf(ApiError);
  });
});
