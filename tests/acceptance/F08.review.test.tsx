import { beforeEach, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { describeFeature } from '../support/feature-gate';
import { renderApp } from '../support/render-app';
import { correctionLie, qLie } from '../fakes/fixtures';
import { T } from '../../src/shared/testids';
import { createProgressStore } from '../../src/client/progress';
import * as api from '../../src/client/api';

vi.mock('../../src/client/api', async (orig) => ({
  ...(await orig<typeof import('../../src/client/api')>()),
  fetchQuestion: vi.fn(),
  submitAnswer: vi.fn(),
}));

describeFeature('F08', 'Review mode', () => {
  beforeEach(() => {
    vi.mocked(api.fetchQuestion).mockReset();
    vi.mocked(api.submitAnswer).mockReset();
  });

  it('Review is disabled when there are no mistakes', () => {
    renderApp();
    expect((screen.getByTestId(T.review) as HTMLButtonElement).disabled).toBe(true);
  });

  it('lists failed verbs, reviews them with reviewVerb, and a success clears them', async () => {
    createProgressStore(localStorage).record('lie', false, 1);
    vi.mocked(api.fetchQuestion).mockResolvedValue(qLie);
    vi.mocked(api.submitAnswer).mockResolvedValue(correctionLie);
    const { user } = renderApp();
    expect(screen.getByTestId(T.failedList).textContent).toContain('lie');
    const btn = screen.getByTestId(T.review) as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
    await user.click(btn);
    expect(vi.mocked(api.fetchQuestion)).toHaveBeenCalledWith(expect.objectContaining({ reviewVerb: 'lie' }));
    await user.type(await screen.findByTestId(T.answer), "s'allonger{Enter}");
    await screen.findByTestId(T.correction);
    await waitFor(() => expect(screen.getByTestId(T.failedList).textContent).not.toContain('lie'));
  });
});
