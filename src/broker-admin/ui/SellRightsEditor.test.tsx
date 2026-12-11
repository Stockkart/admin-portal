// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SellRightsEditor } from './SellRightsEditor';

afterEach(cleanup);

const plans = [
  { code: 'PRO', name: 'Pro' },
  { code: 'BASIC', name: 'Basic' },
];

const setup = (error?: string) => {
  const onSubmit = vi.fn();
  render(
    <SellRightsEditor
      plans={plans}
      initial={[{ planCode: 'PRO', maxDiscountPercent: 15 }]}
      onSubmit={onSubmit}
      error={error}
    />,
  );
  return onSubmit;
};

describe('SellRightsEditor', () => {
  it('says that 100% is the base price and what a smaller percent means', () => {
    setup();
    expect(
      screen.getByText(/100% means the plan's base price.*90% takes off 90% of that room/),
    ).toBeInTheDocument();
  });

  it('shows a read-only list with no inputs, add or save', () => {
    render(
      <SellRightsEditor
        plans={plans}
        initial={[{ planCode: 'PRO', maxDiscountPercent: 15 }]}
        onSubmit={vi.fn()}
        readOnly
      />,
    );
    expect(screen.getByText('Pro')).toBeInTheDocument();
    expect(screen.getByText('15%')).toBeInTheDocument();
    expect(screen.queryByLabelText('Pro maximum discount %')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save sell rights' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull();
  });

  it('lists current rights with plan names and the maximum as a percent', () => {
    setup();
    expect(screen.getByText('Pro')).toBeInTheDocument();
    expect(screen.getByLabelText('Pro maximum discount %')).toHaveValue(15);
  });

  it('adds a catalogue plan that is not yet allowed and saves', () => {
    const onSubmit = setup();
    fireEvent.click(screen.getByLabelText('Add plan'));
    expect(screen.queryByRole('option', { name: 'Pro' })).toBeNull();
    fireEvent.click(screen.getByRole('option', { name: 'Basic' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    fireEvent.change(screen.getByLabelText('Basic maximum discount %'), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save sell rights' }));
    expect(onSubmit).toHaveBeenCalledWith([
      { planCode: 'PRO', maxDiscountPercent: 15 },
      { planCode: 'BASIC', maxDiscountPercent: 5 },
    ]);
  });

  it('removes a plan', () => {
    const onSubmit = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Pro' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save sell rights' }));
    expect(onSubmit).toHaveBeenCalledWith([]);
  });

  it('blocks a percent outside 0 to 100', () => {
    const onSubmit = setup();
    fireEvent.change(screen.getByLabelText('Pro maximum discount %'), { target: { value: '120' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save sell rights' }));
    expect(
      screen.getByText('Pro: maximum discount must be between 0 and 100.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('treats missing rights as an empty list', () => {
    render(<SellRightsEditor plans={plans} initial={null} onSubmit={vi.fn()} />);
    expect(screen.getByText('No plans allowed yet.')).toBeInTheDocument();
  });

  it('shows the API refusal', () => {
    setup('Higher than the parent allows');
    expect(screen.getByText('Higher than the parent allows')).toBeInTheDocument();
  });
});
