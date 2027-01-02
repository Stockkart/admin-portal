import { useState, type ReactNode } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Inline,
  Radio,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { brokerErrorMessage } from '../forms/brokerForms';
import type {
  CourseQuizAnswers,
  CourseQuizMarkedQuestion,
  CourseQuizQuestion,
  CourseQuizSubmitResponse,
  CourseSection,
} from '../model/course.types';
import { useSubmitCourseQuizMutation } from '../queries/hooks';

function MarkedQuestion({
  number,
  question,
  marked,
}: {
  number: number;
  question: CourseQuizQuestion;
  marked: CourseQuizMarkedQuestion | undefined;
}) {
  const chosen = marked?.chosenIndex ?? null;
  return (
    <Stack gap="xs" role="group" aria-label={`Question ${number}`}>
      <Inline gap="sm" align="start">
        <Badge variant={marked?.correct ? 'success' : 'danger'}>
          {marked?.correct ? 'Right' : 'Wrong'}
        </Badge>
        <Text weight="semibold">
          {number}. {question.text}
        </Text>
      </Inline>
      <Text variant="caption" color="secondary">
        {chosen === null ? 'You did not answer.' : `Your answer: ${question.options[chosen] ?? ''}`}
      </Text>
      {marked && !marked.correct ? (
        <Text variant="caption" color="success">
          Correct answer: {question.options[marked.correctIndex] ?? ''}
        </Text>
      ) : null}
    </Stack>
  );
}

export interface CourseQuizPanelProps {
  section: CourseSection;
  /** Shown under the result, e.g. the button to the next section. */
  after?: ReactNode;
}

/** A section's quiz: pick one answer per question, submit, see the score, try again as often as you like. */
export function CourseQuizPanel({ section, after }: CourseQuizPanelProps) {
  const submit = useSubmitCourseQuizMutation();
  const [answers, setAnswers] = useState<CourseQuizAnswers>({});
  const [marked, setMarked] = useState<CourseQuizSubmitResponse | null>(null);
  const { questions, result: past } = section.quiz;
  const allAnswered = questions.every((q) => answers[q.id] !== undefined);

  const send = () =>
    submit.mutate({ sectionId: section.id, answers }, { onSuccess: (data) => setMarked(data) });
  const tryAgain = () => {
    setAnswers({});
    setMarked(null);
    submit.reset();
  };

  return (
    <Card>
      <CardBody>
        <Stack gap="md">
          <Stack gap="xs">
            <Text variant="heading3">Quiz: {section.title}</Text>
            {marked ? (
              <Text weight="semibold" role="status">
                You scored {marked.score} of {marked.total}
              </Text>
            ) : past ? (
              <Text color="secondary">
                Your last score: {past.score} of {past.total}. You can take the quiz again.
              </Text>
            ) : (
              <Text color="secondary">Pick one answer for each question.</Text>
            )}
          </Stack>
          {submit.error ? <Alert variant="danger">{brokerErrorMessage(submit.error)}</Alert> : null}
          {marked
            ? questions.map((question, i) => (
                <MarkedQuestion
                  key={question.id}
                  number={i + 1}
                  question={question}
                  marked={marked.questions.find((m) => m.id === question.id)}
                />
              ))
            : questions.map((question, i) => (
                <Stack key={question.id} gap="xs" role="radiogroup" aria-label={question.text}>
                  <Text weight="semibold">
                    {i + 1}. {question.text}
                  </Text>
                  {question.options.map((option, index) => (
                    <Radio
                      key={index}
                      name={`quiz-${section.id}-${question.id}`}
                      label={option}
                      checked={answers[question.id] === index}
                      disabled={submit.isPending}
                      onChange={() => setAnswers({ ...answers, [question.id]: index })}
                    />
                  ))}
                </Stack>
              ))}
          <Inline gap="sm" justify="between" flexWrap>
            {marked ? (
              <Button variant="outline" onClick={tryAgain}>
                Try again
              </Button>
            ) : (
              <Button
                variant="solid"
                loading={submit.isPending}
                disabled={!allAnswered || submit.isPending}
                onClick={send}
              >
                Submit
              </Button>
            )}
            {marked ? after : null}
          </Inline>
          {!marked && !allAnswered ? (
            <Text variant="caption" color="secondary">
              Answer every question to submit.
            </Text>
          ) : null}
        </Stack>
      </CardBody>
    </Card>
  );
}
