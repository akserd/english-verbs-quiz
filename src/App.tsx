import { useState } from 'react';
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
  const { state, load, answer } = useQuiz({
    nextRequest: () => ({ ...settings, avoid: progress.recent() }),
    onCorrected: (question, correction) => {
      progress.record(question.englishBase, correction.isCorrect);
      setStats(progress.stats());
    },
  });

  return (
    <main className="app">
      <h1>Verb Quiz</h1>
      <Settings value={settings} onChange={setSettings} onStart={load} />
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
        <CorrectionPanel correction={state.correction} userAnswer={state.userAnswer} onNext={load} />
      )}
      <StatsPanel stats={stats} />
    </main>
  );
}
