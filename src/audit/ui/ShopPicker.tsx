import { useId, useState, type KeyboardEvent } from 'react';
import { Box, Input, Text } from '@inventory-platform/ui-kit';
import type { AuditShopRow, AuditShopsFilters } from '@inventory-platform/audit/types';
import { adminErrorMessage } from '../../plan-admin/admin/format';
import { useAuditShopsQuery } from '../queries/hooks';
import { useDebouncedSearch } from './useDebouncedSearch';

/** How many matching shops the list shows. */
export const SHOP_PICKER_SIZE = 8;

function filtersFor(q: string): AuditShopsFilters {
  return {
    q,
    status: null,
    expiringWithinDays: null,
    planCode: '',
    hasAddOns: null,
    // A lapsed or inactive shop is still one an admin may need to find.
    includeInactive: true,
    sort: 'name',
    page: 0,
    size: SHOP_PICKER_SIZE,
  };
}

function detailOf(shop: AuditShopRow): string {
  return [shop.shopState, shop.shopPhone].filter(Boolean).join(' · ');
}

export interface ShopPickerProps {
  onSelect: (shop: AuditShopRow) => void;
  disabled?: boolean;
}

/**
 * A shop search box with a result list under it (combobox pattern: focus stays in the input, the
 * arrow keys move the highlight, Enter picks, Escape closes). Picking calls `onSelect` and empties
 * the box; what the pick does (the pages write `shopId` to the URL) is the caller's.
 */
export function ShopPicker({ onSelect, disabled }: ShopPickerProps) {
  const listId = useId();
  const [committed, setCommitted] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const search = useDebouncedSearch(committed, (value) => setCommitted(value.trim()));
  const typed = search.value.trim();

  const query = useAuditShopsQuery(filtersFor(committed), { enabled: committed !== '' });
  const rows = query.data?.entries ?? [];
  // Old rows kept while a new search loads must not be shown or picked as its results.
  const waiting =
    committed !== typed || query.isPlaceholderData || (query.isFetching && rows.length === 0);
  const current = rows.length === 0 ? -1 : Math.min(Math.max(active, 0), rows.length - 1);
  const showList = open && typed !== '';

  const optionId = (index: number) => `${listId}-option-${index}`;

  const choose = (shop: AuditShopRow) => {
    setOpen(false);
    setActive(0);
    setCommitted('');
    onSelect(shop);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setOpen(false);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive(Math.min(current + 1, Math.max(rows.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive(Math.max(current - 1, 0));
    } else if (event.key === 'Enter' && showList) {
      const shop = rows[current];
      if (shop && !waiting) {
        event.preventDefault();
        choose(shop);
      }
    }
  };

  const activeDescendant = showList && !waiting && rows[current] ? optionId(current) : undefined;

  return (
    <Box position="relative">
      <Input
        role="combobox"
        aria-label="Find a shop"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={activeDescendant}
        autoComplete="off"
        placeholder="Shop name, phone or id"
        disabled={disabled}
        value={search.value}
        onChange={(event) => {
          search.onChange(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {showList ? (
        <Box
          id={listId}
          role="listbox"
          aria-label="Matching shops"
          bg="elevated"
          border
          rounded="md"
          zIndex="dropdown"
          style={{ position: 'absolute', top: '100%', left: 0, minWidth: '100%', marginTop: 4 }}
          // Keep the input focused while the list is clicked, so blur does not close it first.
          onMouseDown={(event) => event.preventDefault()}
        >
          {query.isError ? (
            <Box role="alert" padding="sm">
              <Text variant="caption" color="danger">
                {adminErrorMessage(query.error, 'Could not search the shops.')}
              </Text>
            </Box>
          ) : waiting ? (
            <Box padding="sm">
              <Text variant="caption" color="secondary">
                Searching shops…
              </Text>
            </Box>
          ) : rows.length === 0 ? (
            <Box padding="sm">
              <Text variant="caption" color="secondary">
                No shops match.
              </Text>
            </Box>
          ) : (
            rows.map((shop, index) => (
              <Box
                key={shop.shopId}
                id={optionId(index)}
                role="option"
                aria-selected={index === current}
                bg={index === current ? 'muted' : undefined}
                px="sm"
                py="xs"
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(shop)}
              >
                <Text weight="semibold">{shop.shopName}</Text>
                {detailOf(shop) ? (
                  <Text variant="caption" color="secondary">
                    {detailOf(shop)}
                  </Text>
                ) : null}
              </Box>
            ))
          )}
        </Box>
      ) : null}
    </Box>
  );
}
