import type { Correction, Question, Verdict } from '../shared/contract';
import { T } from '../shared/testids';

const BADGE: Record<Verdict, { label: string; cls: string }> = {
  correct: { label: 'Correct', cls: 'ok' },
  accepted_synonym: { label: 'Accepted (synonym)', cls: 'accepted' },
  accepted_typo: { label: 'Accepted (typo)', cls: 'accepted' },
  accepted_form: { label: 'Accepted (form)', cls: 'accepted' },
  incorrect: { label: 'Incorrect', cls: 'bad' },
};

interface Props {
  question: Question;
  correction: Correction;
  userAnswer: string;
  onNext: () => void;
}

export function CorrectionPanel({ question, correction, userAnswer, onNext }: Props) {
  const badge = BADGE[correction.verdict];
  return (
    <section className="card" data-testid={T.correction} aria-live="polite">
      <div className="recap">
        <div className="shown-verb">{question.shownVerb}</div>
        <div className="sentence">{question.sentence}</div>
      </div>
      <div>
        <span className={`badge ${badge.cls}`} data-testid={T.verdict}>
          {badge.label}
        </span>
      </div>
      <div>
        <span className="muted">Your answer: </span>
        <span data-testid={T.userAnswer}>{userAnswer}</span>
      </div>
      <div>
        <span className="muted">Translation: </span>
        <strong data-testid={T.translation}>{correction.translation}</strong>
      </div>
      <table>
        <thead>
          <tr>
            <th>Base</th>
            <th>Past</th>
            <th>Past participle</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td data-testid={T.formBase}>{correction.forms.base}</td>
            <td data-testid={T.formPast}>{correction.forms.past}</td>
            <td data-testid={T.formPP}>{correction.forms.pastParticiple}</td>
          </tr>
        </tbody>
      </table>
      <p className="muted">{correction.isIrregular ? 'Irregular verb' : 'Regular verb'}</p>
      <p data-testid={T.explanation}>{correction.explanation}</p>
      <button type="button" className="primary" data-testid={T.next} onClick={onNext} autoFocus>
        Next
      </button>
    </section>
  );
}
