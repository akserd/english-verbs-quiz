import { beforeEach, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { describeFeature } from '../support/feature-gate';
import { renderApp } from '../support/render-app';
import { correctionLie, correctionWrong, qLie } from '../fakes/fixtures';
import { T } from '../../src/shared/testids';
import * as api from '../../src/client/api';

vi.mock('../../src/client/api', async (orig) => ({
  ...(await orig<typeof import('../../src/client/api')>()),
  fetchQuestion: vi.fn(),
  submitAnswer: vi.fn(),
}));
const fetchQuestion = vi.mocked(api.fetchQuestion);
const submitAnswer = vi.mocked(api.submitAnswer);

describeFeature('F06', 'Quiz flow UI', () => {
  beforeEach(() => {
    fetchQuestion.mockReset();
    submitAnswer.mockReset();
  });

  it('start → question → answer with Enter → correction → next', async () => {
    fetchQuestion.mockResolvedValue(qLie);
    submitAnswer.mockResolvedValue(correctionLie);
    const { user } = renderApp();
    await user.click(screen.getByTestId(T.start));
    expect(fetchQuestion).toHaveBeenCalledWith(expect.objectContaining({ direction: 'en-fr', verbType: 'irregular', difficulty: 'easy' }));
    expect((await screen.findByTestId(T.shownVerb)).textContent).toContain('to lie');
    expect(screen.getByTestId(T.sentence).textContent).toContain(qLie.sentence);
    const input = screen.getByTestId(T.answer);
    expect(document.activeElement).toBe(input);
    await user.type(input, "s'allonger{Enter}");
    expect(submitAnswer).toHaveBeenCalledWith({ question: qLie, userAnswer: "s'allonger" });
    await screen.findByTestId(T.correction);
    expect(screen.getByTestId(T.verdict).textContent).toMatch(/correct/i);
    expect(screen.getByTestId(T.userAnswer).textContent).toContain("s'allonger");
    expect(screen.getByTestId(T.translation).textContent).toContain("s'allonger");
    expect(screen.getByTestId(T.formBase).textContent).toContain('lie');
    expect(screen.getByTestId(T.formPast).textContent).toContain('lay');
    expect(screen.getByTestId(T.formPP).textContent).toContain('lain');
    expect(screen.getByTestId(T.explanation).textContent).toContain(correctionLie.explanation);
    await user.click(screen.getByTestId(T.next));
    await waitFor(() => expect(fetchQuestion).toHaveBeenCalledTimes(2));
  });

  it('shows Accepted for accepted_* verdicts and Incorrect for incorrect', async () => {
    fetchQuestion.mockResolvedValue(qLie);
    submitAnswer.mockResolvedValueOnce({ ...correctionLie, verdict: 'accepted_typo' }).mockResolvedValueOnce(correctionWrong);
    const { user } = renderApp();
    await user.click(screen.getByTestId(T.start));
    await user.type(await screen.findByTestId(T.answer), "s'alonger{Enter}");
    expect((await screen.findByTestId(T.verdict)).textContent).toMatch(/accepted/i);
    await user.click(screen.getByTestId(T.next));
    await user.type(await screen.findByTestId(T.answer), 'zzz{Enter}');
    await waitFor(() => expect(screen.getByTestId(T.verdict).textContent).toMatch(/incorrect/i));
  });

  it('shows a loading state, then an error with Retry when the API fails', async () => {
    let fail!: (e: Error) => void;
    fetchQuestion.mockImplementationOnce(() => new Promise((_, rej) => (fail = rej))).mockResolvedValueOnce(qLie);
    const { user } = renderApp();
    await user.click(screen.getByTestId(T.start));
    expect(screen.getByTestId(T.loading)).toBeTruthy();
    fail(new api.ApiError('down'));
    await screen.findByTestId(T.error);
    await user.click(screen.getByTestId(T.retry));
    expect((await screen.findByTestId(T.shownVerb)).textContent).toContain('to lie');
  });

  it('does not submit an empty answer', async () => {
    fetchQuestion.mockResolvedValue(qLie);
    const { user } = renderApp();
    await user.click(screen.getByTestId(T.start));
    await user.type(await screen.findByTestId(T.answer), '   {Enter}');
    expect(submitAnswer).not.toHaveBeenCalled();
  });
});
