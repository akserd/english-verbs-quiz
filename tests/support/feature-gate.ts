import { describe } from 'vitest';
import { isFeatureActive } from './features';

/** Acceptance specs are skipped while their feature is `todo`, and enforced from `in_progress` on. */
export function describeFeature(id: string, title: string, fn: () => void): void {
  (isFeatureActive(id) ? describe : describe.skip)(`[${id}] ${title}`, fn);
}
