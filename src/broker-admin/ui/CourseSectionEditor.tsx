import { useId, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  FormField,
  Inline,
  Input,
  Stack,
  Switch,
  Text,
  Textarea,
} from '@inventory-platform/ui-kit';
import {
  COURSE_LIMITS,
  emptyLessonDraft,
  emptyQuestionDraft,
  emptySectionDraft,
  moveItem,
  toSectionDraft,
  toSectionRequest,
  type LessonDraft,
  type QuestionDraft,
  type SectionDraft,
} from '../forms/courseForms';
import type { AdminCourseSection, CourseSectionRequest } from '../model/course.types';
import { CourseLessonFields } from './CourseLessonFields';
import { CourseQuizFields } from './CourseQuizFields';

export interface CourseSectionEditorProps {
  /** The section being edited, or null for a new one. */
  section: AdminCourseSection | null;
  saving: boolean;
  /** The server's message when the last save failed. */
  error?: string | null;
  onSave: (body: CourseSectionRequest) => void;
  onCancel: () => void;
}

/** The whole of one section on one form: its text, its videos and its quiz, with a single Save. */
export function CourseSectionEditor({
  section,
  saving,
  error,
  onSave,
  onCancel,
}: CourseSectionEditorProps) {
  const id = useId();
  const [draft, setDraft] = useState<SectionDraft>(() =>
    section ? toSectionDraft(section) : emptySectionDraft(),
  );
  const [problem, setProblem] = useState<string | null>(null);
  // Every change works on the latest draft: an upload can finish after other fields were edited.
  const set = (patch: Partial<SectionDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const setLessons = (change: (lessons: LessonDraft[]) => LessonDraft[]) =>
    setDraft((d) => ({ ...d, lessons: change(d.lessons) }));
  const setQuestions = (change: (questions: QuestionDraft[]) => QuestionDraft[]) =>
    setDraft((d) => ({ ...d, questions: change(d.questions) }));

  const save = () => {
    const request = toSectionRequest(draft);
    if (typeof request === 'string') {
      setProblem(request);
      return;
    }
    setProblem(null);
    onSave(request);
  };

  return (
    <Card role="group" aria-label={section ? `Edit ${section.title}` : 'New section'}>
      <CardBody>
        <Stack gap="md">
          <Text variant="heading4">{section ? 'Edit section' : 'New section'}</Text>
          <FormField label="Section title" htmlFor={`${id}-title`} required>
            <Input
              id={`${id}-title`}
              value={draft.title}
              maxLength={COURSE_LIMITS.title}
              onChange={(e) => set({ title: e.target.value })}
              disabled={saving}
            />
          </FormField>
          <FormField label="Section description" htmlFor={`${id}-description`}>
            <Textarea
              id={`${id}-description`}
              rows={2}
              value={draft.description}
              maxLength={COURSE_LIMITS.description}
              onChange={(e) => set({ description: e.target.value })}
              disabled={saving}
            />
          </FormField>
          <Switch
            id={`${id}-active`}
            label="Show this section to brokers"
            checked={draft.active}
            onChange={(e) => set({ active: e.target.checked })}
            disabled={saving}
          />

          <Stack gap="sm">
            <Text weight="semibold">Videos</Text>
            {draft.lessons.length === 0 ? <Text color="secondary">No videos yet.</Text> : null}
            {draft.lessons.map((lesson, index) => (
              <CourseLessonFields
                key={lesson.key}
                number={index + 1}
                count={draft.lessons.length}
                lesson={lesson}
                disabled={saving}
                onPatch={(patch) =>
                  setLessons((all) =>
                    all.map((l) => (l.key === lesson.key ? { ...l, ...patch } : l)),
                  )
                }
                onMove={(by) => setLessons((all) => moveItem(all, index, by))}
                onRemove={() => setLessons((all) => all.filter((l) => l.key !== lesson.key))}
              />
            ))}
            <Inline>
              <Button
                variant="outline"
                disabled={saving || draft.lessons.length >= COURSE_LIMITS.lessons}
                onClick={() => setLessons((all) => [...all, emptyLessonDraft()])}
              >
                Add video
              </Button>
            </Inline>
          </Stack>

          <Stack gap="sm">
            <Text weight="semibold">Quiz</Text>
            <Text variant="caption" color="secondary">
              Brokers take the quiz after the last video of the section. Leave it empty for no quiz.
            </Text>
            {draft.questions.map((question, index) => (
              <CourseQuizFields
                key={question.key}
                number={index + 1}
                question={question}
                disabled={saving}
                onChange={(next) =>
                  setQuestions((all) => all.map((q) => (q.key === question.key ? next : q)))
                }
                onRemove={() => setQuestions((all) => all.filter((q) => q.key !== question.key))}
              />
            ))}
            <Inline>
              <Button
                variant="outline"
                disabled={saving || draft.questions.length >= COURSE_LIMITS.questions}
                onClick={() => setQuestions((all) => [...all, emptyQuestionDraft()])}
              >
                Add question
              </Button>
            </Inline>
          </Stack>

          {problem || error ? <Alert variant="danger">{problem ?? error}</Alert> : null}
          <Inline gap="sm" justify="end" flexWrap>
            <Button variant="ghost" disabled={saving} onClick={onCancel}>
              Cancel
            </Button>
            <Button variant="solid" loading={saving} disabled={saving} onClick={save}>
              Save section
            </Button>
          </Inline>
        </Stack>
      </CardBody>
    </Card>
  );
}
