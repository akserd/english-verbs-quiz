import { useRef, useState } from 'react';
import { DEFAULT_SETTINGS, Settings, type QuizSettings } from './client/Settings';
import { QuestionCard } from './client/QuestionCard';
import { CorrectionPanel } from './client/CorrectionPanel';
import { useQuiz } from './client/useQuiz';
import { StatsPanel } from './client/StatsPanel';
import { createProgressStore } from './client/progress';
import { T } from './shared/testids';
import './client/styles.css';

export default function App() {
  const [settings, setSettings] = useState<QuizSettings>(DEFAULT_SETTINGS);
  const [progress] = useState(() => createProgressStore(localStorage));
  const [stats, setStats] = useState(() => progress.stats());
  const [reviewing, setReviewing] = useState(false);
  // Review queue: failed verbs still to ask in this review session.
  const reviewQueue = useRef<string[] | null>(null);

  const nextRequest = () => {
    if (reviewQueue.current) {
      if (reviewQueue.current.length === 0) reviewQueue.current = progress.failedVerbs();
      const reviewVerb = reviewQueue.current.shift();
      if (reviewVerb) return { ...settings, avoid: [], reviewVerb };
      reviewQueue.current = null;
      setReviewing(false);
    }
    return { ...settings, avoid: progress.recent() };
  };

  const { state, load, answer } = useQuiz({
    nextRequest,
    onCorrected: (question, correction) => {
      progress.record(question.englishBase, correction.isCorrect);
      setStats(progress.stats());
    },
  });

  return (
    <main className="app">
      <Settings
        value={settings}
        onChange={setSettings}
        onStart={() => {
          reviewQueue.current = null;
          setReviewing(false);
          load();
        }}
      />
      {reviewing && <p className="muted">Review mode: practising your mistakes.</p>}
      {state.phase === 'loading' && (
        <p className="card muted" data-testid={T.loading} role="status">
          Loading…
        </p>
      )}
      {state.phase === 'error' && (
        <div className="card" data-testid={T.error} role="alert">
          <p className="error">Something went wrong. Please try again.</p>
          <button type="button" data-testid={T.retry} onClick={state.retry}>
            Retry
          </button>
        </div>
      )}
      {state.phase === 'question' && (
        <QuestionCard
          question={state.question}
          busy={state.submitting}
          onSubmit={(a) => answer(state.question, a)}
        />
      )}
      {state.phase === 'question' && state.submitting && (
        <p className="muted" data-testid={T.loading} role="status">
          Checking…
        </p>
      )}
      {state.phase === 'correction' && (
        <CorrectionPanel question={state.question} correction={state.correction} userAnswer={state.userAnswer} onNext={load} />
      )}
      <StatsPanel
        stats={stats}
        reviewing={reviewing}
        onReview={() => {
          reviewQueue.current = progress.failedVerbs();
          setReviewing(true);
          load();
        }}
      />
    </main>
  );
}
