// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BrokerTreeNode } from '../model/types';
import { renderAdmin } from '../testing/renderAdmin';
import { AdminBrokerTreePage } from './AdminBrokerTreePage';

const tree = vi.fn();
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: { tree: () => tree() } }));
afterEach(() => {
  cleanup();
  tree.mockReset();
});

const node = (id: string, name: string, children: BrokerTreeNode[] = []): BrokerTreeNode => ({
  id,
  name,
  status: 'APPROVED',
  parentBrokerId: null,
  childCount: children.length,
  subtreeCount: children.length + children.reduce((n, c) => n + c.subtreeCount, 0),
  children,
});

describe('AdminBrokerTreePage', () => {
  it('shows roots with their subtree count and expands and collapses children', async () => {
    tree.mockResolvedValue([node('a', 'Asha', [node('c', 'Chetan', [node('d', 'Deepa')])])]);
    renderAdmin(<AdminBrokerTreePage />);
    expect(await screen.findByText('Asha')).toBeInTheDocument();
    expect(screen.getByText('2 in network')).toBeInTheDocument();
    expect(screen.queryByText('Chetan')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Expand Asha' }));
    expect(screen.getByText('Chetan')).toBeInTheDocument();
    expect(screen.queryByText('Deepa')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Expand Chetan' }));
    expect(screen.getByText('Deepa')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Collapse Asha' }));
    expect(screen.queryByText('Chetan')).toBeNull();
  });
});
