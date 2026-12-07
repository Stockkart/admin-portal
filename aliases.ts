import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const shared = (...segments: string[]) => path.resolve(root, 'src/shared', ...segments);

/**
 * Import names kept from the inventory-platform monorepo, so copied files stay byte-for-byte
 * comparable with their source. Keep in sync with `paths` in tsconfig.json.
 * Order matters: the longer `ui-kit/theme/tokens.css` entry must come before `ui-kit`.
 */
export const workspaceAliases: Record<string, string> = {
  '@inventory-platform/ui-kit/theme/tokens.css': shared('ui-kit/theme/tokens.css'),
  '@inventory-platform/ui-kit': shared('ui-kit/index.ts'),
  '@inventory-platform/access': shared('access/index.ts'),
  '@inventory-platform/api-client': shared('api-client/index.ts'),
  '@inventory-platform/contracts': shared('contracts/index.ts'),
  '@inventory-platform/query': shared('query/index.ts'),
  '@inventory-platform/schema/types': shared('schema/types/index.ts'),
  '@inventory-platform/session': shared('session/index.ts'),
  '@inventory-platform/shell': shared('shell/index.ts'),
  '@inventory-platform/admin/types': path.resolve(root, 'src/admin/model/index.ts'),
  '@inventory-platform/plan/types': path.resolve(root, 'src/plan-admin/model/index.ts'),
  '@inventory-platform/audit/types': path.resolve(root, 'src/audit/model/index.ts'),
};
