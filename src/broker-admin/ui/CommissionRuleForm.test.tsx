// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommissionRuleForm } from './CommissionRuleForm';

afterEach(cleanup);

const setup = (error?: string) => {
  const onSubmit = vi.fn();
  render(
    <CommissionRuleForm
      initial={{ marginCut: 20, paymentCut: 10, trainingCut: 10 }}
      onSubmit={onSubmit}
      error={error}
    />,
  );
  return onSubmit;
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save commission rule' }));

describe('CommissionRuleForm', () => {
  it('submits cuts as numbers', () => {
    const onSubmit = setup();
    type('Margin cut %', '30');
    save();
    expect(onSubmit).toHaveBeenCalledWith({ marginCut: 30, paymentCut: 10, trainingCut: 10 });
  });

  it.each(['-1', '100.5', 'abc'])('blocks %s', (bad) => {
    const onSubmit = setup();
    type('Payment cut %', bad);
    save();
    expect(screen.getByText('Payment cut must be between 0 and 100.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows the API refusal', () => {
    setup('Cut is higher than your own share');
    expect(screen.getByText('Cut is higher than your own share')).toBeInTheDocument();
  });
});
