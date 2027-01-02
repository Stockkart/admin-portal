// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ProgressBar, progressPercent } from './ProgressBar';

afterEach(cleanup);

describe('progressPercent', () => {
  it('gives a whole percent and stays between 0 and 100', () => {
    expect(progressPercent(1, 3)).toBe(33);
    expect(progressPercent(5, 4)).toBe(100);
    expect(progressPercent(-1, 4)).toBe(0);
    expect(progressPercent(1, 0)).toBe(0);
    expect(progressPercent(Number.NaN)).toBe(0);
  });
});

describe('ProgressBar', () => {
  it('tells assistive technology how far along it is', () => {
    render(<ProgressBar label="Course progress" value={3} max={12} />);
    const bar = screen.getByRole('progressbar', { name: 'Course progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '25');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar.firstElementChild).toHaveStyle({ width: '25%' });
  });
});
