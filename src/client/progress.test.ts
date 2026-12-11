import { describe, expect, it } from 'vitest';
import { PROGRESS_STORAGE_KEY } from '../shared/contract';
import { createProgressStore } from './progress';

describe('progress store', () => {
  it('treats verb keys case-insensitively', () => {
    const s = createProgressStore(localStorage);
    s.record('Give Up', false, 1);
    s.record('give up', true, 2);
    expect(s.get('GIVE UP')?.seen).toBe(2);
  });
  it('resets when stored JSON has the wrong shape', () => {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ verbs: { go: { seen: 'x' } } }));
    expect(createProgressStore(localStorage).stats().seen).toBe(0);
  });
});
