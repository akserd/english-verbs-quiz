import type { Page } from '@playwright/test';
import { correctionLie, qLie } from '../fakes/fixtures';

/** Every e2e spec mocks the API: e2e never spends Gemini quota. */
export async function mockApi(page: Page) {
  await page.route('**/api/quiz', async (route) => {
    const body = route.request().postDataJSON() as { action: string };
    const json = body.action === 'generate' ? { action: 'generate', question: qLie } : { action: 'correct', correction: correctionLie };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(json) });
  });
}
