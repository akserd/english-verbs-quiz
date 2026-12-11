import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { correctionLie, qLie } from '../tests/fakes/fixtures';
import { T } from './shared/testids';
import { createProgressStore } from './client/progress';
import * as api from './client/api';
import App from './App';

vi.mock('./client/api', async (orig) => ({ ...(await orig<typeof import('./client/api')>()), fetchQuestion: vi.fn(), submitAnswer: vi.fn() }));

describe('review mode', () => {
  it('returns to normal questions once every failed verb is fixed', async () => {
    createProgressStore(localStorage).record('lie', false, 1);
    vi.mocked(api.fetchQuestion).mockResolvedValue(qLie);
    vi.mocked(api.submitAnswer).mockResolvedValue(correctionLie);
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId(T.review));
    await user.type(await screen.findByTestId(T.answer), "s'allonger{Enter}");
    await user.click(await screen.findByTestId(T.next));
    await waitFor(() => expect(vi.mocked(api.fetchQuestion)).toHaveBeenCalledTimes(2));
    expect(vi.mocked(api.fetchQuestion).mock.calls[1]![0].reviewVerb).toBeUndefined();
  });
});
