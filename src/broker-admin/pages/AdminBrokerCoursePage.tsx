import { useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CenteredLoader,
  ConfirmDialog,
  IconButton,
  Inline,
  PageHeader,
  Stack,
  Switch,
  Tabs,
  Text,
} from '@inventory-platform/ui-kit';
import { errorText } from '../forms/brokerAdminForms';
import { moveItem, sectionToRequest } from '../forms/courseForms';
import type { AdminCourseSection, CourseSectionRequest } from '../model/course.types';
import {
  useBrokerCourseAdminQuery,
  useCreateCourseSectionMutation,
  useDeleteCourseSectionMutation,
  useReorderCourseSectionsMutation,
  useUpdateCourseSectionMutation,
} from '../queries/hooks';
import { CourseProgressTable } from '../ui/CourseProgressTable';
import { CourseSectionEditor } from '../ui/CourseSectionEditor';

const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

function sectionSummary(section: AdminCourseSection): string {
  const videos = count(section.lessons?.length ?? 0, 'video', 'videos');
  const questions = section.quiz?.questions?.length ?? 0;
  return questions > 0
    ? `${videos} · ${count(questions, 'quiz question', 'quiz questions')}`
    : `${videos} · No quiz`;
}

function CourseContent() {
  const course = useBrokerCourseAdminQuery();
  const create = useCreateCourseSectionMutation();
  const update = useUpdateCourseSectionMutation();
  const toggle = useUpdateCourseSectionMutation();
  const remove = useDeleteCourseSectionMutation();
  const reorder = useReorderCourseSectionsMutation();
  /** A section id, `'new'` for the add form, or null when nothing is being edited. */
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminCourseSection | null>(null);
  const sections = course.data?.sections ?? [];
  const rowError = [toggle, remove, reorder].find((m) => m.error)?.error;
  const busy = toggle.isPending || reorder.isPending || remove.isPending;

  const startEditing = (id: string | null) => {
    create.reset();
    update.reset();
    setEditing(id);
  };
  const close = { onSuccess: () => setEditing(null) };
  const move = (index: number, by: -1 | 1) =>
    reorder.mutate(
      moveItem(
        sections.map((s) => s.id),
        index,
        by,
      ),
    );

  return (
    <Stack gap="md">
      <Inline gap="sm" justify="between" flexWrap>
        <Text color="secondary">
          Sections show to brokers in this order. Each section has videos and, if you add one, a
          quiz.
        </Text>
        <Button variant="solid" disabled={editing !== null} onClick={() => startEditing('new')}>
          Add section
        </Button>
      </Inline>
      {course.isError ? <Alert variant="danger">{errorText(course.error)}</Alert> : null}
      {rowError ? <Alert variant="danger">{errorText(rowError)}</Alert> : null}
      {course.isLoading ? <CenteredLoader size="sm" /> : null}
      {editing === 'new' ? (
        <CourseSectionEditor
          section={null}
          saving={create.isPending}
          error={create.error ? errorText(create.error) : null}
          onSave={(body: CourseSectionRequest) => create.mutate(body, close)}
          onCancel={() => startEditing(null)}
        />
      ) : null}
      {course.data && sections.length === 0 && editing !== 'new' ? (
        <Text color="secondary">The course has no sections yet. Add the first one.</Text>
      ) : null}
      {sections.map((section, index) =>
        editing === section.id ? (
          <CourseSectionEditor
            key={section.id}
            section={section}
            saving={update.isPending}
            error={update.error ? errorText(update.error) : null}
            onSave={(body) => update.mutate({ id: section.id, body }, close)}
            onCancel={() => startEditing(null)}
          />
        ) : (
          <Card key={section.id} role="group" aria-label={section.title}>
            <CardBody>
              <Inline gap="md" justify="between" align="start" flexWrap>
                <Stack gap="xs" minWidth="0">
                  <Inline gap="sm" flexWrap>
                    <Text weight="semibold">{section.title}</Text>
                    <Badge variant={section.active ? 'success' : 'neutral'}>
                      {section.active ? 'Shown to brokers' : 'Hidden'}
                    </Badge>
                  </Inline>
                  <Text variant="caption" color="secondary">
                    {sectionSummary(section)}
                  </Text>
                  {section.description ? (
                    <Text color="secondary">{section.description}</Text>
                  ) : null}
                </Stack>
                <Inline gap="sm" flexWrap>
                  <IconButton
                    size="sm"
                    label={`Move ${section.title} up`}
                    disabled={busy || index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp size={14} />
                  </IconButton>
                  <IconButton
                    size="sm"
                    label={`Move ${section.title} down`}
                    disabled={busy || index === sections.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown size={14} />
                  </IconButton>
                  <Switch
                    id={`course-active-${section.id}`}
                    label="Show"
                    aria-label={`Show ${section.title} to brokers`}
                    checked={section.active}
                    disabled={busy}
                    onChange={(e) =>
                      toggle.mutate({
                        id: section.id,
                        body: sectionToRequest(section, { active: e.target.checked }),
                      })
                    }
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Edit ${section.title}`}
                    disabled={editing !== null}
                    onClick={() => startEditing(section.id)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Delete ${section.title}`}
                    disabled={busy}
                    onClick={() => setDeleting(section)}
                  >
                    Delete
                  </Button>
                </Inline>
              </Inline>
            </CardBody>
          </Card>
        ),
      )}
      <ConfirmDialog
        open={deleting !== null}
        title="Delete section"
        message={
          <Text>
            Delete “{deleting?.title}”? Its videos and quiz will go, and brokers will no longer see
            them. This cannot be undone.
          </Text>
        }
        confirmLabel="Delete section"
        loading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id, { onSettled: () => setDeleting(null) });
        }}
      />
    </Stack>
  );
}

/** The self-serve course brokers see in their app: its content, and how far each broker has got. */
export function AdminBrokerCoursePage() {
  const [tab, setTab] = useState('content');
  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title="Broker course"
        description="The videos and quizzes brokers learn from, and how far each broker has got."
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'content', label: 'Content', panel: <CourseContent /> },
          { value: 'progress', label: 'Progress', panel: <CourseProgressTable /> },
        ]}
      />
    </Stack>
  );
}
