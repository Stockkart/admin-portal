import { Outlet } from 'react-router';
import { BrokerShell } from '../ui/BrokerShell';

export default function BrokerLayoutRoute() {
  return (
    <BrokerShell>
      <Outlet />
    </BrokerShell>
  );
}
