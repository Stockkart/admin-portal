import type {
  AdminCourseSection,
  CourseLessonInput,
  CourseMediaSource,
  CourseQuestionInput,
  CourseSectionRequest,
} from '../model/course.types';

export const COURSE_LIMITS = {
  title: 120,
  description: 2000,
  lessons: 50,
  questions: 20,
  optionsMin: 2,
  optionsMax: 6,
  option: 300,
} as const;

/** The two video sizes the form has a link field for. */
export const VIDEO_HEIGHTS = [720, 1080] as const;
export type VideoHeight = (typeof VIDEO_HEIGHTS)[number];

/** What an upload can fill on a lesson. */
export type UploadTarget = '720' | '1080' | 'poster';

/** A lesson while it is being edited: text fields, plus a `key` that stays put while rows move. */
export interface LessonDraft {
  key: string;
  /** Set for a lesson the server already knows; kept so brokers' progress survives the edit. */
  id?: string;
  title: string;
  description: string;
  durationSec: string;
  url720: string;
  url1080: string;
  posterUrl: string;
  /** Sources of other sizes that the form has no field for; saved back unchanged. */
  otherSources: CourseMediaSource[];
}

export interface QuestionDraft {
  key: string;
  id?: string;
  text: string;
  options: string[];
  correctIndex: number;
}

export interface SectionDraft {
  title: string;
  description: string;
  active: boolean;
  lessons: LessonDraft[];
  questions: QuestionDraft[];
}

let lastKey = 0;
const newKey = () => `n${++lastKey}`;

export const emptyLessonDraft = (): LessonDraft => ({
  key: newKey(),
  title: '',
  description: '',
  durationSec: '',
  url720: '',
  url1080: '',
  posterUrl: '',
  otherSources: [],
});

export const emptyQuestionDraft = (): QuestionDraft => ({
  key: newKey(),
  text: '',
  options: ['', ''],
  correctIndex: 0,
});

export const emptySectionDraft = (): SectionDraft => ({
  title: '',
  description: '',
  active: true,
  lessons: [],
  questions: [],
});

export function toSectionDraft(section: AdminCourseSection): SectionDraft {
  return {
    title: section.title,
    description: section.description ?? '',
    active: section.active,
    lessons: (section.lessons ?? []).map((lesson) => {
      const sources = lesson.media?.sources ?? [];
      const urlFor = (height: VideoHeight) => sources.find((s) => s.height === height)?.url ?? '';
      return {
        key: newKey(),
        id: lesson.id,
        title: lesson.title,
        description: lesson.description ?? '',
        durationSec: lesson.durationSec == null ? '' : String(lesson.durationSec),
        url720: urlFor(720),
        url1080: urlFor(1080),
        posterUrl: lesson.media?.posterUrl ?? '',
        otherSources: sources.filter((s) => !VIDEO_HEIGHTS.includes(s.height as VideoHeight)),
      };
    }),
    questions: (section.quiz?.questions ?? []).map((question) => ({
      key: newKey(),
      id: question.id,
      text: question.text,
      options: [...question.options],
      correctIndex: question.correctIndex,
    })),
  };
}

function toLesson(draft: LessonDraft, number: number): CourseLessonInput | string {
  const title = draft.title.trim();
  if (!title) return `Video ${number}: give it a title.`;
  if (title.length > COURSE_LIMITS.title) {
    return `Video ${number}: keep the title to ${COURSE_LIMITS.title} characters.`;
  }
  const description = draft.description.trim();
  if (description.length > COURSE_LIMITS.description) {
    return `Video ${number}: keep the description to ${COURSE_LIMITS.description} characters.`;
  }
  const length = draft.durationSec.trim();
  if (length && !/^\d+$/.test(length)) {
    return `Video ${number}: the length must be a whole number of seconds.`;
  }
  const sources: CourseMediaSource[] = [
    ...draft.otherSources,
    ...(draft.url720.trim() ? [{ url: draft.url720.trim(), height: 720 }] : []),
    ...(draft.url1080.trim() ? [{ url: draft.url1080.trim(), height: 1080 }] : []),
  ].sort((a, b) => a.height - b.height);
  return {
    ...(draft.id ? { id: draft.id } : {}),
    title,
    description: description || null,
    durationSec: length ? Number(length) : null,
    media: { sources, posterUrl: draft.posterUrl.trim() || null },
  };
}

function toQuestion(draft: QuestionDraft, number: number): CourseQuestionInput | string {
  const text = draft.text.trim();
  if (!text) return `Question ${number}: write the question.`;
  const options = draft.options.map((o) => o.trim());
  if (options.length < COURSE_LIMITS.optionsMin || options.length > COURSE_LIMITS.optionsMax) {
    return `Question ${number}: give ${COURSE_LIMITS.optionsMin} to ${COURSE_LIMITS.optionsMax} answers.`;
  }
  if (options.some((o) => !o)) return `Question ${number}: fill in every answer.`;
  if (options.some((o) => o.length > COURSE_LIMITS.option)) {
    return `Question ${number}: keep each answer to ${COURSE_LIMITS.option} characters.`;
  }
  if (draft.correctIndex < 0 || draft.correctIndex >= options.length) {
    return `Question ${number}: pick the correct answer.`;
  }
  return {
    ...(draft.id ? { id: draft.id } : {}),
    text,
    options,
    correctIndex: draft.correctIndex,
  };
}

/** The request for a section, or a sentence saying what to fix first. */
export function toSectionRequest(draft: SectionDraft): CourseSectionRequest | string {
  const title = draft.title.trim();
  if (!title) return 'Give the section a title.';
  if (title.length > COURSE_LIMITS.title) {
    return `Keep the section title to ${COURSE_LIMITS.title} characters.`;
  }
  const description = draft.description.trim();
  if (description.length > COURSE_LIMITS.description) {
    return `Keep the section description to ${COURSE_LIMITS.description} characters.`;
  }
  if (draft.lessons.length > COURSE_LIMITS.lessons) {
    return `A section can have up to ${COURSE_LIMITS.lessons} videos.`;
  }
  if (draft.questions.length > COURSE_LIMITS.questions) {
    return `A quiz can have up to ${COURSE_LIMITS.questions} questions.`;
  }
  const lessons: CourseLessonInput[] = [];
  for (const [i, lesson] of draft.lessons.entries()) {
    const result = toLesson(lesson, i + 1);
    if (typeof result === 'string') return result;
    lessons.push(result);
  }
  const questions: CourseQuestionInput[] = [];
  for (const [i, question] of draft.questions.entries()) {
    const result = toQuestion(question, i + 1);
    if (typeof result === 'string') return result;
    questions.push(result);
  }
  return {
    title,
    description: description || null,
    active: draft.active,
    lessons,
    quiz: { questions },
  };
}

/** A stored section as a full-replace body, unchanged apart from `patch` (e.g. the active switch). */
export function sectionToRequest(
  section: AdminCourseSection,
  patch: Partial<Pick<CourseSectionRequest, 'active'>> = {},
): CourseSectionRequest {
  return {
    title: section.title,
    description: section.description ?? null,
    active: section.active,
    lessons: (section.lessons ?? []).map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      description: lesson.description ?? null,
      durationSec: lesson.durationSec ?? null,
      media: {
        sources: lesson.media?.sources ?? [],
        posterUrl: lesson.media?.posterUrl ?? null,
      },
    })),
    quiz: {
      questions: (section.quiz?.questions ?? []).map(({ id, text, options, correctIndex }) => ({
        id,
        text,
        options,
        correctIndex,
      })),
    },
    ...patch,
  };
}

/** The list with the item at `index` moved one place up (-1) or down (+1); unchanged at the ends. */
export function moveItem<T>(list: readonly T[], index: number, by: -1 | 1): T[] {
  const to = index + by;
  const next = [...list];
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return next;
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/** A question without one of its answers; the correct mark stays on the same answer when it can. */
export function withoutOption(question: QuestionDraft, index: number): QuestionDraft {
  if (question.options.length <= COURSE_LIMITS.optionsMin) return question;
  const correctIndex =
    index < question.correctIndex
      ? question.correctIndex - 1
      : index === question.correctIndex
      ? 0
      : question.correctIndex;
  return { ...question, options: question.options.filter((_, i) => i !== index), correctIndex };
}

/** The lesson field an uploaded file's link goes into, as a patch. */
export function uploadedUrlPatch(target: UploadTarget, url: string): Partial<LessonDraft> {
  if (target === '720') return { url720: url };
  if (target === '1080') return { url1080: url };
  return { posterUrl: url };
}
