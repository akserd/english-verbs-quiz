import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const fileHash = (...paths: string[]) => {
  const h = createHash('sha256');
  for (const p of paths) h.update(readFileSync(p));
  return h.digest('hex').slice(0, 16);
};
