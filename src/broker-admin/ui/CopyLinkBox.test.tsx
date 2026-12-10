// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CopyLinkBox } from './CopyLinkBox';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('CopyLinkBox', () => {
  it('copyLinkBoxCopies', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(<CopyLinkBox link="https://x.in/accept?token=abc" />);
    expect(screen.getByLabelText('Link')).toHaveValue('https://x.in/accept?token=abc');
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('https://x.in/accept?token=abc'));
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('asks for a manual copy when the clipboard is unavailable', async () => {
    vi.stubGlobal('navigator', {});
    render(<CopyLinkBox link="https://x.in/a" />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await screen.findByText('Press Ctrl+C')).toBeInTheDocument();
  });
});
