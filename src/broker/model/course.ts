import type { CourseLesson, CourseQuizResult, CourseResponse, CourseSection } from './course.types';

/** Fills in the parts the API may leave out (no quiz, no media, no description), so pages need no null checks. */
export function normaliseCourse(raw: CourseResponse | null | undefined): CourseResponse {
  const sections: CourseSection[] = (raw?.sections ?? []).map((section) => ({
    ...section,
    description: section.description ?? null,
    lessons: (section.lessons ?? []).map((lesson) => ({
      ...lesson,
      description: lesson.description ?? null,
      durationSec: lesson.durationSec ?? null,
      media: {
        sources: lesson.media?.sources ?? [],
        posterUrl: lesson.media?.posterUrl ?? null,
      },
      watched: Boolean(lesson.watched),
    })),
    quiz: {
      questions: section.quiz?.questions ?? [],
      result: section.quiz?.result ?? null,
    },
  }));
  const lessons = sections.flatMap((s) => s.lessons);
  return {
    sections,
    totals: {
      lessons: raw?.totals?.lessons ?? lessons.length,
      watched: raw?.totals?.watched ?? lessons.filter((l) => l.watched).length,
    },
  };
}

/** One thing a broker can open: a video, or the quiz that closes a section. */
export type CourseStep =
  | { kind: 'lesson'; sectionId: string; lessonId: string }
  | { kind: 'quiz'; sectionId: string };

export const sameStep = (a: CourseStep | null, b: CourseStep | null): boolean =>
  a !== null &&
  b !== null &&
  a.kind === b.kind &&
  a.sectionId === b.sectionId &&
  (a.kind === 'quiz' || a.lessonId === (b as { lessonId: string }).lessonId);

/** Every step in the order shown: each section's videos, then its quiz when it has one. */
export function courseSteps(course: CourseResponse): CourseStep[] {
  return course.sections.flatMap((section) => [
    ...section.lessons.map(
      (lesson): CourseStep => ({ kind: 'lesson', sectionId: section.id, lessonId: lesson.id }),
    ),
    ...(section.quiz.questions.length > 0
      ? [{ kind: 'quiz', sectionId: section.id } as CourseStep]
      : []),
  ]);
}

/** Where to start: the first video not watched yet, else the first video. Null for an empty course. */
export function firstStep(course: CourseResponse): CourseStep | null {
  const lessons = courseSteps(course).filter((s) => s.kind === 'lesson');
  const watched = new Set(
    course.sections.flatMap((s) => s.lessons.filter((l) => l.watched).map((l) => l.id)),
  );
  return lessons.find((s) => s.kind === 'lesson' && !watched.has(s.lessonId)) ?? lessons[0] ?? null;
}

/** The step after `current`, or null at the end of the course. */
export function nextStep(course: CourseResponse, current: CourseStep | null): CourseStep | null {
  const steps = courseSteps(course);
  const at = steps.findIndex((s) => sameStep(s, current));
  return at < 0 ? null : steps[at + 1] ?? null;
}

export function findSection(course: CourseResponse, sectionId: string): CourseSection | null {
  return course.sections.find((s) => s.id === sectionId) ?? null;
}

export function findLesson(course: CourseResponse, step: CourseStep | null): CourseLesson | null {
  if (!step || step.kind !== 'lesson') return null;
  return findSection(course, step.sectionId)?.lessons.find((l) => l.id === step.lessonId) ?? null;
}

export const watchedInSection = (section: CourseSection): number =>
  section.lessons.filter((l) => l.watched).length;

/** The course with one lesson ticked; the overall count goes up only the first time. */
export function withLessonWatched(course: CourseResponse, lessonId: string): CourseResponse {
  const lesson = course.sections.flatMap((s) => s.lessons).find((l) => l.id === lessonId);
  if (!lesson || lesson.watched) return course;
  return {
    sections: course.sections.map((section) => ({
      ...section,
      lessons: section.lessons.map((l) => (l.id === lessonId ? { ...l, watched: true } : l)),
    })),
    totals: { ...course.totals, watched: course.totals.watched + 1 },
  };
}

/** The course with a section's latest quiz score. */
export function withQuizResult(
  course: CourseResponse,
  sectionId: string,
  result: CourseQuizResult,
): CourseResponse {
  const { score, total, attempts, lastAttemptAt } = result;
  return {
    ...course,
    sections: course.sections.map((section) =>
      section.id === sectionId
        ? {
            ...section,
            quiz: { ...section.quiz, result: { score, total, attempts, lastAttemptAt } },
          }
        : section,
    ),
  };
}

/** "4 min", "45 sec" or "4 min 30 sec"; empty when the length is not known. */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return '';
  const whole = Math.round(seconds);
  const min = Math.floor(whole / 60);
  const sec = whole % 60;
  if (min === 0) return `${sec} sec`;
  return sec === 0 ? `${min} min` : `${min} min ${sec} sec`;
}
