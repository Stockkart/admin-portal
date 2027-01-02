import {
  Alert,
  Badge,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TableLoadingRow,
  TableRow,
  Text,
} from '@inventory-platform/ui-kit';
import { brokerStatusBadge, errorText, formatDateTime, orDash } from '../forms/brokerAdminForms';
import type { CourseBrokerQuizScore } from '../model/course.types';
import { useCourseProgressQuery } from '../queries/hooks';

const COLUMNS = 7;

const scoreText = (quiz: CourseBrokerQuizScore) =>
  `${quiz.sectionTitle}: ${quiz.score} of ${quiz.total} (${
    quiz.attempts === 1 ? '1 try' : `${quiz.attempts} tries`
  })`;

/** Every broker who has started the course, newest activity first, as the API orders them. */
export function CourseProgressTable() {
  const progress = useCourseProgressQuery();
  const totals = progress.data?.totals;
  const brokers = progress.data?.brokers ?? [];

  return (
    <Stack gap="sm">
      {progress.isError ? <Alert variant="danger">{errorText(progress.error)}</Alert> : null}
      <Table aria-label="Broker progress">
        <TableHead>
          <TableRow>
            <TableHeaderCell>Broker</TableHeaderCell>
            <TableHeaderCell>Email</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell>Videos watched</TableHeaderCell>
            <TableHeaderCell>Quizzes taken</TableHeaderCell>
            <TableHeaderCell>Quiz scores</TableHeaderCell>
            <TableHeaderCell>Last activity</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {progress.isLoading ? <TableLoadingRow colSpan={COLUMNS} /> : null}
          {progress.data && brokers.length === 0 ? (
            <TableEmptyRow colSpan={COLUMNS} message="No broker has started the course yet." />
          ) : null}
          {brokers.map((broker) => {
            const status = brokerStatusBadge(broker.status);
            return (
              <TableRow key={broker.brokerId}>
                <TableCell>{broker.name}</TableCell>
                <TableCell>{broker.email}</TableCell>
                <TableCell>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </TableCell>
                <TableCell>
                  {broker.lessonsWatched} of {totals?.lessons ?? 0}
                </TableCell>
                <TableCell>
                  {broker.quizzesTaken} of {totals?.sectionsWithQuiz ?? 0}
                </TableCell>
                <TableCell>
                  {broker.quizzes.length === 0 ? (
                    '—'
                  ) : (
                    <Stack gap="xs">
                      {broker.quizzes.map((quiz) => (
                        <Text key={quiz.sectionId} variant="caption">
                          {scoreText(quiz)}
                        </Text>
                      ))}
                    </Stack>
                  )}
                </TableCell>
                <TableCell>
                  {broker.lastActivityAt ? formatDateTime(broker.lastActivityAt) : orDash(null)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Stack>
  );
}
