import { useState } from 'react';
import type { Question } from '../shared/contract';
import { T } from '../shared/testids';

interface Props {
  question: Question;
  onSubmit: (answer: string) => void;
  busy: boolean;
}

export function QuestionCard({ question, onSubmit, busy }: Props) {
  const [answer, setAnswer] = useState('');
  const target = question.direction === 'en-fr' ? 'French' : 'English';
  return (
    <section className="card" data-testid={T.question}>
      <div className="shown-verb" data-testid={T.shownVerb}>
        {question.shownVerb}
      </div>
      <div className="sentence" data-testid={T.sentence}>
        {question.sentence}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const a = answer.trim();
          if (a && !busy) onSubmit(a);
        }}
      >
        <input
          data-testid={T.answer}
          aria-label={`Translation in ${target}`}
          placeholder={`Verb in ${target}…`}
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={80}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          readOnly={busy}
        />
        <button type="submit" className="primary" data-testid={T.submit} disabled={busy || !answer.trim()}>
          Submit
        </button>
      </form>
    </section>
  );
}
