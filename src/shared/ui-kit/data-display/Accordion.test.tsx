// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Accordion, ListButton } from './Accordion';

afterEach(cleanup);

function Example() {
  const [open, setOpen] = useState(false);
  return (
    <Accordion
      title="Getting started"
      meta="1 of 2 watched"
      open={open}
      onToggle={() => setOpen(!open)}
    >
      inside
    </Accordion>
  );
}

describe('Accordion', () => {
  it('shows its content only while open', () => {
    render(<Example />);
    const header = screen.getByRole('button', { name: /Getting started/ });
    expect(header).toHaveAttribute('aria-expanded', 'false');
    expect(header).toHaveTextContent('1 of 2 watched');
    expect(screen.queryByText('inside')).toBeNull();
    fireEvent.click(header);
    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: /Getting started/ })).toHaveTextContent('inside');
    fireEvent.click(header);
    expect(screen.queryByText('inside')).toBeNull();
  });
});

describe('ListButton', () => {
  it('marks the selected row and passes clicks on', () => {
    const onClick = vi.fn();
    render(
      <ListButton selected trailing="4 min" onClick={onClick}>
        Welcome
      </ListButton>,
    );
    const row = screen.getByRole('button', { name: /Welcome/ });
    expect(row).toHaveAttribute('aria-current', 'true');
    expect(row).toHaveTextContent('4 min');
    fireEvent.click(row);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('has no current mark when it is not selected', () => {
    render(<ListButton>Welcome</ListButton>);
    expect(screen.getByRole('button', { name: 'Welcome' })).not.toHaveAttribute('aria-current');
  });
});
