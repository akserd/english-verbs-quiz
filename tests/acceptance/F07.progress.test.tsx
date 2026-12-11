import { expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { describeFeature } from '../support/feature-gate';
import { renderApp } from '../support/render-app';
import { correctionLie, correctionWrong, qLie } from '../fakes/fixtures';
import { T } from '../../src/shared/testids';
import { AVOID_RECENT_COUNT, PROGRESS_STORAGE_KEY } from '../../src/shared/contract';
import { createProgressStore } from '../../src/client/progress';
import * as api from '../../src/client/api';

vi.mock('../../src/client/api', async (orig) => ({
  ...(await orig<typeof import('../../src/client/api')>()),
  fetchQuestion: vi.fn(),
  submitAnswer: vi.fn(),
}));

describeFeature('F07', 'Progress store', () => {
  it('records seen/success/fail per verb and persists under the contract key', () => {
    const s = createProgressStore(localStorage);
    s.record('lie', true, 1);
    s.record('lie', false, 2);
    s.record('go', true, 3);
    expect(s.get('lie')).toEqual({ seen: 2, success: 1, fail: 1, lastResult: 'fail', lastSeenAt: 2 });
    expect(localStorage.getItem(PROGRESS_STORAGE_KEY)).toBeTruthy();
    const again = createProgressStore(localStorage);
    expect(again.stats()).toEqual({ seen: 2, successRate: 2 / 3, failedVerbs: ['lie'] });
  });

  it('a later success removes a verb from failedVerbs', () => {
    const s = createProgressStore(localStorage);
    s.record('seek', false, 1);
    expect(s.failedVerbs()).toEqual(['seek']);
    s.record('seek', true, 2);
    expect(s.failedVerbs()).toEqual([]);
  });

  it('recent() is newest first, unique and capped', () => {
    const s = createProgressStore(localStorage);
    for (let i = 0; i < AVOID_RECENT_COUNT + 5; i++) s.record(`v${i}`, true, i);
    s.record('v3', true, 999);
    const r = s.recent();
    expect(r).toHaveLength(AVOID_RECENT_COUNT);
    expect(r[0]).toBe('v3');
    expect(new Set(r).size).toBe(r.length);
  });

  it('resets silently on corrupted storage', () => {
    localStorage.setItem(PROGRESS_STORAGE_KEY, '{corrupt');
    expect(createProgressStore(localStorage).stats()).toEqual({ seen: 0, successRate: 0, failedVerbs: [] });
  });

  it('UI: answering updates the stats panel and sends recent verbs as avoid', async () => {
    vi.mocked(api.fetchQuestion).mockResolvedValue(qLie);
    vi.mocked(api.submitAnswer).mockResolvedValueOnce(correctionLie).mockResolvedValueOnce(correctionWrong);
    const { user } = renderApp();
    await user.click(screen.getByTestId(T.start));
    await user.type(await screen.findByTestId(T.answer), "s'allonger{Enter}");
    await screen.findByTestId(T.correction);
    await waitFor(() => expect(screen.getByTestId(T.statSeen).textContent).toContain('1'));
    expect(screen.getByTestId(T.statRate).textContent).toContain('100');
    await user.click(screen.getByTestId(T.next));
    await waitFor(() => expect(vi.mocked(api.fetchQuestion)).toHaveBeenLastCalledWith(expect.objectContaining({ avoid: ['lie'] })));
  });
});
