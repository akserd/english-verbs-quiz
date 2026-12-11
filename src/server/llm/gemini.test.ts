import { describe, expect, it } from 'vitest';
import { parseModelJson } from './gemini';
import { LlmOutputError } from './types';

describe('parseModelJson', () => {
  it('parses plain JSON', () => {
    expect(parseModelJson(' {"a":1} ')).toEqual({ a: 1 });
  });
  it('parses a bare ``` fence', () => {
    expect(parseModelJson('```\n[1,2]\n```')).toEqual([1, 2]);
  });
  it('throws LlmOutputError on invalid JSON', () => {
    expect(() => parseModelJson('{oops')).toThrow(LlmOutputError);
  });
});
