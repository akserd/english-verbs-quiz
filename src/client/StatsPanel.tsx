import type { ProgressStats } from './progress';
import { T } from '../shared/testids';

interface Props {
  stats: ProgressStats;
  onReview: () => void;
  reviewing: boolean;
}

export function StatsPanel({ stats, onReview, reviewing }: Props) {
  return (
    <section className="card stats" data-testid={T.stats}>
      <div className="row">
        <span>
          Verbs seen: <strong data-testid={T.statSeen}>{stats.seen}</strong>
        </span>
        <span>
          Success rate: <strong data-testid={T.statRate}>{Math.round(stats.successRate * 100)}%</strong>
        </span>
      </div>
      <div>
        <span className="muted">Mistakes to review:</span>
        <ul data-testid={T.failedList}>
          {stats.failedVerbs.length === 0 ? <li className="muted">none</li> : stats.failedVerbs.map((v) => <li key={v}>{v}</li>)}
        </ul>
      </div>
      <button type="button" data-testid={T.review} onClick={onReview} disabled={stats.failedVerbs.length === 0}>
        {reviewing ? 'Restart review' : 'Review mistakes'}
      </button>
    </section>
  );
}
