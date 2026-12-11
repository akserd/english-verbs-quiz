import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type FeatureStatus = 'todo' | 'in_progress' | 'done' | 'blocked';
export interface Feature {
  id: string;
  title: string;
  spec: string[];
  files: string[];
  dependsOn: string[];
  status: FeatureStatus;
  blockedReason?: string;
}

export const FEATURES_PATH = resolve(import.meta.dirname, '../../specs/features.json');

export function loadFeatures(): Feature[] {
  return (JSON.parse(readFileSync(FEATURES_PATH, 'utf8')) as { features: Feature[] }).features;
}

export function featureStatus(id: string): FeatureStatus {
  const f = loadFeatures().find((x) => x.id === id);
  if (!f) throw new Error(`Unknown feature ${id}`);
  return f.status;
}

/** A feature's acceptance tests run once the feature is started (status !== todo). */
export function isFeatureActive(id: string): boolean {
  return featureStatus(id) !== 'todo';
}
