import type { ProgressStats } from './progress';
import { T } from '../shared/testids';

export function StatsPanel({ stats }: { stats: ProgressStats }) {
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
    </section>
  );
}
