import { useRef, useState } from 'react';
import type { Correction, GenerateRequest, Question } from '../shared/contract';
import { fetchQuestion, submitAnswer } from './api';

export type QuizState =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'error'; retry: () => void }
  | { phase: 'question'; question: Question; submitting: boolean }
  | { phase: 'correction'; question: Question; correction: Correction; userAnswer: string };

export interface QuizHooks {
  /** Builds the generation request for the next question. */
  nextRequest: () => GenerateRequest;
  onCorrected?: (question: Question, correction: Correction) => void;
}

export function useQuiz(hooks: QuizHooks) {
  const [state, setState] = useState<QuizState>({ phase: 'idle' });
  const seq = useRef(0);

  const load = () => {
    const id = ++seq.current;
    const req = hooks.nextRequest();
    const run = () => {
      setState({ phase: 'loading' });
      fetchQuestion(req).then(
        (question) => id === seq.current && setState({ phase: 'question', question, submitting: false }),
        () => id === seq.current && setState({ phase: 'error', retry: run }),
      );
    };
    run();
  };

  const answer = (question: Question, userAnswer: string) => {
    const id = ++seq.current;
    const run = () => {
      setState({ phase: 'question', question, submitting: true });
      submitAnswer({ question, userAnswer }).then(
        (correction) => {
          if (id !== seq.current) return;
          hooks.onCorrected?.(question, correction);
          setState({ phase: 'correction', question, correction, userAnswer });
        },
        () => id === seq.current && setState({ phase: 'error', retry: run }),
      );
    };
    run();
  };

  return { state, load, answer };
}
