import { Button, Inline, Text } from '@inventory-platform/ui-kit';

/** The most rows the API puts in one CSV export. */
export const EXPORT_ROW_CAP = 5000;

/** The Export CSV button of a list page, with a note when the list is longer than the export. */
export function ExportCsvButton({
  exporting,
  onExport,
  totalItems,
}: {
  exporting: boolean;
  onExport: () => void;
  totalItems: number | undefined;
}) {
  return (
    <Inline gap="sm">
      {totalItems !== undefined && totalItems > EXPORT_ROW_CAP ? (
        <Text variant="caption" color="secondary">
          Export includes the first 5,000 rows
        </Text>
      ) : null}
      <Button type="button" variant="outline" disabled={exporting} onClick={onExport}>
        Export CSV
      </Button>
    </Inline>
  );
}
