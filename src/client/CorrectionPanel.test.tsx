import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { correctionLie } from '../../tests/fakes/fixtures';
import { T } from '../shared/testids';
import { CorrectionPanel } from './CorrectionPanel';

describe('CorrectionPanel', () => {
  afterEach(cleanup);
  it('labels accepted_form as Accepted', () => {
    render(<CorrectionPanel correction={{ ...correctionLie, verdict: 'accepted_form' }} userAnswer="lay" onNext={() => undefined} />);
    expect(screen.getByTestId(T.verdict).textContent).toMatch(/^Accepted/);
  });
  it('focuses Next so Enter goes to the next question', () => {
    render(<CorrectionPanel correction={correctionLie} userAnswer="x" onNext={() => undefined} />);
    expect(document.activeElement).toBe(screen.getByTestId(T.next));
  });
});
