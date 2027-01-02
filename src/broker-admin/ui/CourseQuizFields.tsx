import { X } from 'lucide-react';
import {
  Box,
  Button,
  Card,
  CardBody,
  FormField,
  IconButton,
  Inline,
  Input,
  Radio,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { COURSE_LIMITS, withoutOption, type QuestionDraft } from '../forms/courseForms';

export interface CourseQuizFieldsProps {
  /** 1 for the first question. */
  number: number;
  question: QuestionDraft;
  disabled?: boolean;
  onChange: (question: QuestionDraft) => void;
  onRemove: () => void;
}

/** One quiz question: its text, two to six answers, and which answer is correct. */
export function CourseQuizFields({
  number,
  question,
  disabled,
  onChange,
  onRemove,
}: CourseQuizFieldsProps) {
  const id = `question-${question.key}`;
  const { options } = question;
  const setOption = (index: number, value: string) =>
    onChange({ ...question, options: options.map((o, i) => (i === index ? value : o)) });

  return (
    <Card role="group" aria-label={`Question ${number}`}>
      <CardBody>
        <Stack gap="md">
          <Inline gap="sm" justify="between" flexWrap>
            <Text weight="semibold">Question {number}</Text>
            <Button size="sm" variant="ghost" disabled={disabled} onClick={onRemove}>
              Remove question
            </Button>
          </Inline>
          <FormField label="Question" htmlFor={`${id}-text`} required>
            <Input
              id={`${id}-text`}
              value={question.text}
              onChange={(e) => onChange({ ...question, text: e.target.value })}
              disabled={disabled}
            />
          </FormField>
          <Stack gap="sm" role="radiogroup" aria-label={`Correct answer for question ${number}`}>
            <Text variant="caption" color="secondary">
              Answers. Mark the correct one.
            </Text>
            {options.map((option, index) => (
              <Inline key={index} gap="sm" flexWrap>
                <Box flex="1" style={{ minWidth: '10rem' }}>
                  <Input
                    aria-label={`Answer ${index + 1}`}
                    value={option}
                    maxLength={COURSE_LIMITS.option}
                    onChange={(e) => setOption(index, e.target.value)}
                    disabled={disabled}
                  />
                </Box>
                <Radio
                  name={`${id}-correct`}
                  label="Correct"
                  aria-label={`Answer ${index + 1} is correct`}
                  checked={question.correctIndex === index}
                  onChange={() => onChange({ ...question, correctIndex: index })}
                  disabled={disabled}
                />
                <IconButton
                  size="sm"
                  label={`Remove answer ${index + 1}`}
                  disabled={disabled || options.length <= COURSE_LIMITS.optionsMin}
                  onClick={() => onChange(withoutOption(question, index))}
                >
                  <X size={14} />
                </IconButton>
              </Inline>
            ))}
          </Stack>
          <Inline>
            <Button
              size="sm"
              variant="outline"
              disabled={disabled || options.length >= COURSE_LIMITS.optionsMax}
              onClick={() => onChange({ ...question, options: [...options, ''] })}
            >
              Add answer
            </Button>
          </Inline>
        </Stack>
      </CardBody>
    </Card>
  );
}
