import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { correctionLie, qLie } from '../../tests/fakes/fixtures';
import { T } from '../shared/testids';
import { CorrectionPanel } from './CorrectionPanel';

describe('CorrectionPanel', () => {
  afterEach(cleanup);
  it('labels accepted_form as Accepted', () => {
    render(<CorrectionPanel question={qLie} correction={{ ...correctionLie, verdict: 'accepted_form' }} userAnswer="lay" onNext={() => undefined} />);
    expect(screen.getByTestId(T.verdict).textContent).toMatch(/^Accepted/);
  });
  it('recalls the shown verb and its sentence', () => {
    render(<CorrectionPanel question={qLie} correction={correctionLie} userAnswer="x" onNext={() => undefined} />);
    expect(screen.getByText(qLie.sentence)).toBeTruthy();
  });
  it('focuses Next so Enter goes to the next question', () => {
    render(<CorrectionPanel question={qLie} correction={correctionLie} userAnswer="x" onNext={() => undefined} />);
    expect(document.activeElement).toBe(screen.getByTestId(T.next));
  });
});
