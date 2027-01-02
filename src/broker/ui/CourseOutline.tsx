import { CircleCheck, CirclePlay, ListChecks } from 'lucide-react';
import { Accordion, ListButton, Stack } from '@inventory-platform/ui-kit';
import { formatDuration, sameStep, watchedInSection, type CourseStep } from '../model/course';
import type { CourseResponse, CourseSection } from '../model/course.types';

function sectionMeta(section: CourseSection): string {
  const watched = `${watchedInSection(section)} of ${section.lessons.length} watched`;
  const result = section.quiz.result;
  return result ? `${watched} · Quiz ${result.score} of ${result.total}` : watched;
}

function quizTrailing(section: CourseSection): string {
  const result = section.quiz.result;
  if (result) return `${result.score} of ${result.total}`;
  const count = section.quiz.questions.length;
  return count === 1 ? '1 question' : `${count} questions`;
}

export interface CourseOutlineProps {
  course: CourseResponse;
  current: CourseStep | null;
  /** Ids of the sections that are open. */
  open: ReadonlySet<string>;
  onToggle: (sectionId: string) => void;
  onPick: (step: CourseStep) => void;
}

/** The list of sections with their videos and quiz. Nothing is locked: any row can be opened. */
export function CourseOutline({ course, current, open, onToggle, onPick }: CourseOutlineProps) {
  return (
    <Stack gap="sm">
      {course.sections.map((section) => (
        <Accordion
          key={section.id}
          title={section.title}
          meta={sectionMeta(section)}
          open={open.has(section.id)}
          onToggle={() => onToggle(section.id)}
        >
          {section.lessons.map((lesson) => {
            const step: CourseStep = {
              kind: 'lesson',
              sectionId: section.id,
              lessonId: lesson.id,
            };
            return (
              <ListButton
                key={lesson.id}
                selected={sameStep(step, current)}
                leading={
                  lesson.watched ? (
                    <CircleCheck
                      size={16}
                      role="img"
                      aria-label="Watched"
                      color="var(--sk-color-success)"
                    />
                  ) : (
                    <CirclePlay size={16} />
                  )
                }
                trailing={formatDuration(lesson.durationSec) || undefined}
                onClick={() => onPick(step)}
              >
                {lesson.title}
              </ListButton>
            );
          })}
          {section.quiz.questions.length > 0 ? (
            <ListButton
              selected={sameStep({ kind: 'quiz', sectionId: section.id }, current)}
              leading={<ListChecks size={16} />}
              trailing={quizTrailing(section)}
              onClick={() => onPick({ kind: 'quiz', sectionId: section.id })}
            >
              Quiz
            </ListButton>
          ) : null}
        </Accordion>
      ))}
    </Stack>
  );
}
