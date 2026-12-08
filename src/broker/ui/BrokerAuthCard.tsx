import type { ReactNode } from 'react';
import {
  Alert,
  Box,
  JourneyMain,
  JourneyShell,
  Text,
  journeyChrome,
} from '@inventory-platform/ui-kit';

/** The centred card every broker sign-in style page sits in. */
export function BrokerAuthCard({
  title,
  subtitle,
  error,
  info,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  error?: string | null;
  info?: string | null;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <JourneyShell withHeaderOffset={false}>
      <JourneyMain>
        <Box className={journeyChrome.authShell}>
          <Box className={journeyChrome.authCard}>
            <Box className={journeyChrome.authCardBody}>
              <Box className={journeyChrome.authHeader}>
                <Text as="h1" className={journeyChrome.authTitle}>
                  {title}
                </Text>
                {subtitle ? <Text color="secondary">{subtitle}</Text> : null}
              </Box>
              {error ? <Alert variant="danger">{error}</Alert> : null}
              {info ? <Alert variant="info">{info}</Alert> : null}
              <Box className={journeyChrome.authForm}>{children}</Box>
              {footer ? <Box className={journeyChrome.authFooter}>{footer}</Box> : null}
            </Box>
          </Box>
        </Box>
      </JourneyMain>
    </JourneyShell>
  );
}
