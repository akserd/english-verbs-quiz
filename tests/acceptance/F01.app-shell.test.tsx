import { expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { describeFeature } from '../support/feature-gate';
import { renderApp } from '../support/render-app';
import { T } from '../../src/shared/testids';

describeFeature('F01', 'App shell + settings', () => {
  it('shows the settings form with defaults en-fr / irregular / easy and a Start button', () => {
    renderApp();
    expect(screen.getByTestId(T.settings)).toBeTruthy();
    expect((screen.getByTestId(T.direction) as HTMLSelectElement).value).toBe('en-fr');
    expect((screen.getByTestId(T.verbType) as HTMLSelectElement).value).toBe('irregular');
    expect((screen.getByTestId(T.difficulty) as HTMLSelectElement).value).toBe('easy');
    expect(screen.getByTestId(T.start)).toBeTruthy();
  });

  it('offers every option of the contract', () => {
    renderApp();
    const values = (id: string) => [...(screen.getByTestId(id) as HTMLSelectElement).options].map((o) => o.value).sort();
    expect(values(T.direction)).toEqual(['en-fr', 'fr-en']);
    expect(values(T.verbType)).toEqual(['irregular', 'regular']);
    expect(values(T.difficulty)).toEqual(['easy', 'hard', 'medium']);
  });

  it('lets the user change the settings', async () => {
    const { user } = renderApp();
    await user.selectOptions(screen.getByTestId(T.direction), 'fr-en');
    await user.selectOptions(screen.getByTestId(T.difficulty), 'hard');
    expect((screen.getByTestId(T.direction) as HTMLSelectElement).value).toBe('fr-en');
    expect((screen.getByTestId(T.difficulty) as HTMLSelectElement).value).toBe('hard');
  });
});
