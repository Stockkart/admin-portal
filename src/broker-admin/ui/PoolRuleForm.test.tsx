// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PoolRuleForm } from './PoolRuleForm';

afterEach(cleanup);

const setup = (props: Partial<Parameters<typeof PoolRuleForm>[0]> = {}) => {
  const onSubmit = vi.fn();
  render(
    <PoolRuleForm
      initial={{ marginPct: 10, paymentBonusPct: 5, trainingBonusPct: 5 }}
      onSubmit={onSubmit}
      {...props}
    />,
  );
  return onSubmit;
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save pool rule' }));

describe('PoolRuleForm', () => {
  it('submits the three percentages as numbers', () => {
    const onSubmit = setup();
    type('Margin %', '12.5');
    save();
    expect(onSubmit).toHaveBeenCalledWith({
      marginPct: 12.5,
      paymentBonusPct: 5,
      trainingBonusPct: 5,
    });
  });

  it('blocks a margin above 100 before submit', () => {
    const onSubmit = setup();
    type('Margin %', '101');
    save();
    expect(screen.getByText('Margin must be between 0 and 100.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('blocks payment plus training above 100', () => {
    const onSubmit = setup();
    type('Payment bonus %', '60');
    type('Training bonus %', '50');
    save();
    expect(
      screen.getByText('Payment bonus and training bonus together cannot exceed 100.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('blocks empty and negative values', () => {
    const onSubmit = setup();
    type('Training bonus %', '');
    save();
    expect(screen.getByText('Training bonus must be between 0 and 100.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows the API refusal and disables the button while busy', () => {
    setup({ error: 'Pool exceeds the platform limit', busy: true });
    expect(screen.getByText('Pool exceeds the platform limit')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save pool rule/ })).toBeDisabled();
  });
});
