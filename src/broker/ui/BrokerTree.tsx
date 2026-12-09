import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Badge, Box, IconButton, Inline, Stack, Text } from '@inventory-platform/ui-kit';
import type { BrokerTreeNode } from '../model/types';
import { brokerStatusBadge } from '../../broker-admin/forms/brokerAdminForms';

function Node({
  node,
  depth,
  actions,
}: {
  node: BrokerTreeNode;
  depth: number;
  actions?: (node: BrokerTreeNode, depth: number) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const badge = brokerStatusBadge(node.status);
  const hasChildren = node.children.length > 0;
  return (
    <Stack gap="xs">
      <Inline gap="sm" align="center" flexWrap>
        {hasChildren ? (
          <IconButton
            size="sm"
            label={`${open ? 'Collapse' : 'Expand'} ${node.name}`}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </IconButton>
        ) : (
          <Box style={{ width: 28 }} />
        )}
        <Text weight="semibold">{node.name}</Text>
        <Badge variant={badge.variant}>{badge.label}</Badge>
        {node.subtreeCount > 0 ? (
          <Text variant="caption" color="secondary">
            {node.subtreeCount} in network
          </Text>
        ) : null}
        {actions ? actions(node, depth) : null}
      </Inline>
      {open && hasChildren ? (
        <Box ml="lg">
          <Stack gap="xs">
            {node.children.map((child) => (
              <Node key={child.id} node={child} depth={depth + 1} actions={actions} />
            ))}
          </Stack>
        </Box>
      ) : null}
    </Stack>
  );
}

/** Collapsible broker tree with status chips and counts; the caller adds per-row actions. */
export function BrokerTree({
  nodes,
  actions,
}: {
  nodes: BrokerTreeNode[];
  actions?: (node: BrokerTreeNode, depth: number) => ReactNode;
}) {
  return (
    <Stack gap="sm">
      {nodes.map((node) => (
        <Node key={node.id} node={node} depth={0} actions={actions} />
      ))}
    </Stack>
  );
}
