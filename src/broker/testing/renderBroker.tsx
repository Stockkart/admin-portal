import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';

/** Where the last render ended up; tests read `location.path` after a navigation. */
export const location = { path: '', search: '' };

function Probe() {
  const l = useLocation();
  location.path = l.pathname;
  location.search = l.search;
  return null;
}

/** Renders a broker page with a fresh query cache and a memory router starting at `route`. */
export function renderBroker(element: ReactElement, route = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <Probe />
        <Routes>
          <Route path="*" element={element} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
