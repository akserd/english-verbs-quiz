import type { Difficulty, Direction, VerbType } from '../shared/contract';
import { T } from '../shared/testids';

export interface QuizSettings {
  direction: Direction;
  verbType: VerbType;
  difficulty: Difficulty;
}

export const DEFAULT_SETTINGS: QuizSettings = { direction: 'en-fr', verbType: 'irregular', difficulty: 'easy' };

interface Props {
  value: QuizSettings;
  onChange: (s: QuizSettings) => void;
  onStart: () => void;
  disabled?: boolean;
}

export function Settings({ value, onChange, onStart, disabled }: Props) {
  return (
    <form
      className="card settings"
      data-testid={T.settings}
      onSubmit={(e) => {
        e.preventDefault();
        onStart();
      }}
    >
      <label>
        Direction
        <select
          data-testid={T.direction}
          value={value.direction}
          onChange={(e) => onChange({ ...value, direction: e.target.value as Direction })}
        >
          <option value="en-fr">English → French</option>
          <option value="fr-en">French → English</option>
        </select>
      </label>
      <label>
        Verbs
        <select
          data-testid={T.verbType}
          value={value.verbType}
          onChange={(e) => onChange({ ...value, verbType: e.target.value as VerbType })}
        >
          <option value="irregular">Irregular</option>
          <option value="regular">Regular</option>
        </select>
      </label>
      <label>
        Level
        <select
          data-testid={T.difficulty}
          value={value.difficulty}
          onChange={(e) => onChange({ ...value, difficulty: e.target.value as Difficulty })}
        >
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </label>
      <button type="submit" className="primary" data-testid={T.start} disabled={disabled}>
        Start
      </button>
    </form>
  );
}
