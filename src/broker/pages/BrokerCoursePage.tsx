import { useState } from 'react';
import {
  Alert,
  Badge,
  Box,
  Button,
  EmptyState,
  Inline,
  PageHeader,
  ProgressBar,
  Skeleton,
  Stack,
  Text,
  VideoPlayer,
} from '@inventory-platform/ui-kit';
import { brokerErrorMessage } from '../forms/brokerForms';
import {
  courseSteps,
  findLesson,
  findSection,
  firstStep,
  formatDuration,
  nextStep,
  sameStep,
  type CourseStep,
} from '../model/course';
import type { CourseLesson, CourseResponse, CourseSection } from '../model/course.types';
import { useBrokerCourseQuery, useMarkLessonWatchedMutation } from '../queries/hooks';
import { CourseOutline } from '../ui/CourseOutline';
import { CourseQuizPanel } from '../ui/CourseQuizPanel';

/**
 * Two columns that fold into one on a narrow screen. The player comes first in the page so it
 * lands on top when folded; `row-reverse` puts the list on the left when there is room for both.
 */
const LAYOUT = {
  display: 'flex',
  flexDirection: 'row-reverse',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: 'var(--sk-space-md)',
} as const;
const MAIN_COLUMN = { flex: '999 1 28rem', minWidth: 0 } as const;
const LIST_COLUMN = { flex: '1 1 18rem', minWidth: 0 } as const;

function CourseSkeleton() {
  return (
    <Stack gap="md" role="status" aria-label="Loading the course">
      <Skeleton height="0.5rem" />
      <Box style={LAYOUT}>
        <Stack gap="sm" style={MAIN_COLUMN}>
          <Skeleton height="14rem" />
          <Skeleton height="1.5rem" width="60%" />
          <Skeleton width="90%" />
        </Stack>
        <Stack gap="sm" style={LIST_COLUMN}>
          <Skeleton height="3.5rem" />
          <Skeleton height="3.5rem" />
          <Skeleton height="3.5rem" />
        </Stack>
      </Box>
    </Stack>
  );
}

function NextButton({
  next,
  onPick,
}: {
  next: CourseStep | null;
  onPick: (s: CourseStep) => void;
}) {
  if (!next) return null;
  return (
    <Button variant="solid" onClick={() => onPick(next)}>
      {next.kind === 'quiz' ? 'Take the quiz' : 'Next video'}
    </Button>
  );
}

function LessonPanel({
  section,
  lesson,
  next,
  onPick,
}: {
  section: CourseSection;
  lesson: CourseLesson;
  next: CourseStep | null;
  onPick: (s: CourseStep) => void;
}) {
  const mark = useMarkLessonWatchedMutation();
  const duration = formatDuration(lesson.durationSec);
  const saveFailed = mark.isError && mark.variables === lesson.id && !lesson.watched;
  const markWatched = () => {
    if (!lesson.watched) mark.mutate(lesson.id);
  };

  return (
    <Stack gap="sm">
      {lesson.media.sources.length > 0 ? (
        // The key makes a new player for each lesson, so the next video loads and is counted afresh.
        <VideoPlayer
          key={lesson.id}
          title={lesson.title}
          sources={lesson.media.sources}
          poster={lesson.media.posterUrl}
          onWatched={markWatched}
        />
      ) : (
        <Alert variant="info">This video is not ready yet.</Alert>
      )}
      <Inline gap="sm" justify="between" align="start" flexWrap>
        <Stack gap="xs" minWidth="0">
          <Text variant="heading3">{lesson.title}</Text>
          <Inline gap="sm" flexWrap>
            <Text variant="caption" color="secondary">
              {duration ? `${section.title} · ${duration}` : section.title}
            </Text>
            {lesson.watched ? <Badge variant="success">Watched</Badge> : null}
          </Inline>
        </Stack>
        <NextButton next={next} onPick={onPick} />
      </Inline>
      {saveFailed ? (
        <Alert variant="warning">
          <Inline gap="sm" flexWrap>
            <Text>We could not save that you watched this video.</Text>
            <Button size="sm" variant="outline" loading={mark.isPending} onClick={markWatched}>
              Try again
            </Button>
          </Inline>
        </Alert>
      ) : null}
      {lesson.description ? <Text color="secondary">{lesson.description}</Text> : null}
    </Stack>
  );
}

function CourseView({ course }: { course: CourseResponse }) {
  // Chosen once: ticking a video must not move the broker to another one.
  const [picked, setPicked] = useState<CourseStep | null>(() => firstStep(course));
  const [open, setOpen] = useState<ReadonlySet<string>>(
    () => new Set(picked ? [picked.sectionId] : []),
  );
  const current = courseSteps(course).some((s) => sameStep(s, picked)) ? picked : firstStep(course);
  const section = current ? findSection(course, current.sectionId) : null;
  const lesson = findLesson(course, current);
  const next = nextStep(course, current);
  const { lessons, watched } = course.totals;

  const pick = (step: CourseStep) => {
    setPicked(step);
    setOpen((before) => new Set(before).add(step.sectionId));
  };
  const toggle = (sectionId: string) =>
    setOpen((before) => {
      const after = new Set(before);
      if (!after.delete(sectionId)) after.add(sectionId);
      return after;
    });

  return (
    <Stack gap="md">
      <Stack gap="xs">
        <Inline gap="sm" justify="between" flexWrap>
          <Text weight="semibold">Your progress</Text>
          <Text variant="caption" color="secondary">
            {watched} of {lessons} videos watched
          </Text>
        </Inline>
        <ProgressBar label="Course progress" value={watched} max={lessons} />
      </Stack>
      <Box style={LAYOUT}>
        <Box style={MAIN_COLUMN}>
          {section && lesson ? (
            <LessonPanel section={section} lesson={lesson} next={next} onPick={pick} />
          ) : section && current?.kind === 'quiz' ? (
            <CourseQuizPanel
              key={section.id}
              section={section}
              after={<NextButton next={next} onPick={pick} />}
            />
          ) : null}
        </Box>
        <Box as="nav" aria-label="Course contents" style={LIST_COLUMN}>
          <CourseOutline
            course={course}
            current={current}
            open={open}
            onToggle={toggle}
            onPick={pick}
          />
        </Box>
      </Box>
    </Stack>
  );
}

/** The broker's self-serve course: short videos by section, with a quiz closing each section. */
export function BrokerCoursePage() {
  const course = useBrokerCourseQuery();

  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title="Course"
        description="Short videos on how to sell StockKart. Watch them in any order, at your own pace."
      />
      {course.isLoading ? <CourseSkeleton /> : null}
      {course.isError ? (
        <Alert variant="danger">
          <Inline gap="sm" flexWrap>
            <Text>{brokerErrorMessage(course.error, 'We could not load the course.')}</Text>
            <Button size="sm" variant="outline" onClick={() => void course.refetch()}>
              Try again
            </Button>
          </Inline>
        </Alert>
      ) : null}
      {course.data && course.data.sections.length === 0 ? (
        <EmptyState
          title="No videos yet"
          description="The course is being prepared. Please check back soon."
        />
      ) : null}
      {course.data && course.data.sections.length > 0 ? <CourseView course={course.data} /> : null}
    </Stack>
  );
}
