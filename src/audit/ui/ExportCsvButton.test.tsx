// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EXPORT_ROW_CAP, ExportCsvButton } from './ExportCsvButton';

afterEach(cleanup);

describe('ExportCsvButton', () => {
  it('capNoteShownOnlyAboveTheCap', () => {
    const { rerender } = render(
      <ExportCsvButton exporting={false} onExport={vi.fn()} totalItems={EXPORT_ROW_CAP} />,
    );
    expect(screen.queryByText('Export includes the first 5,000 rows')).toBeNull();
    rerender(
      <ExportCsvButton exporting={false} onExport={vi.fn()} totalItems={EXPORT_ROW_CAP + 1} />,
    );
    expect(screen.getByText('Export includes the first 5,000 rows')).toBeInTheDocument();
  });

  it('noNoteBeforeTheListLoads', () => {
    render(<ExportCsvButton exporting={false} onExport={vi.fn()} totalItems={undefined} />);
    expect(screen.queryByText(/first 5,000/)).toBeNull();
  });

  it('buttonExportsAndDisablesWhileExporting', () => {
    const onExport = vi.fn();
    const { rerender } = render(
      <ExportCsvButton exporting={false} onExport={onExport} totalItems={1} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(onExport).toHaveBeenCalledTimes(1);
    rerender(<ExportCsvButton exporting onExport={onExport} totalItems={1} />);
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
  });
});
