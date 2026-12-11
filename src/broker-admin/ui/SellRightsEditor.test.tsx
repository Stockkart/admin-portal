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
  it('says what the maximum discount is a percentage of and what stops it', () => {
    setup();
    expect(
      screen.getByText(
        /percent of the plan's yearly price \(GST included\).*never take the plan below its base price/,
      ),
    ).toBeInTheDocument();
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
