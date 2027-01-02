import { describe, expect, it } from 'vitest';
import { course } from '../testing/fixtures';
import {
  courseSteps,
  findLesson,
  firstStep,
  formatDuration,
  nextStep,
  normaliseCourse,
  withLessonWatched,
  withQuizResult,
} from './course';
import type { CourseResponse } from './course.types';

describe('normaliseCourse', () => {
  it('fills in what the API leaves out', () => {
    const raw = {
      sections: [{ id: 's1', title: 'A', lessons: [{ id: 'l1', title: 'One' }] }],
    } as unknown as CourseResponse;
    expect(normaliseCourse(raw)).toEqual({
      sections: [
        {
          id: 's1',
          title: 'A',
          description: null,
          lessons: [
            {
              id: 'l1',
              title: 'One',
              description: null,
              durationSec: null,
              media: { sources: [], posterUrl: null },
              watched: false,
            },
          ],
          quiz: { questions: [], result: null },
        },
      ],
      totals: { lessons: 1, watched: 0 },
    });
    expect(normaliseCourse(null)).toEqual({ sections: [], totals: { lessons: 0, watched: 0 } });
  });

  it('keeps a complete course as it is', () => {
    expect(normaliseCourse(course())).toEqual(course());
  });
});

describe('steps', () => {
  it('lists each section’s videos, then its quiz when it has one', () => {
    expect(courseSteps(course())).toEqual([
      { kind: 'lesson', sectionId: 's1', lessonId: 'l1' },
      { kind: 'lesson', sectionId: 's1', lessonId: 'l2' },
      { kind: 'quiz', sectionId: 's1' },
      { kind: 'lesson', sectionId: 's2', lessonId: 'l3' },
    ]);
  });

  it('starts at the first video not watched yet, or the first video', () => {
    expect(firstStep(course())).toEqual({ kind: 'lesson', sectionId: 's1', lessonId: 'l2' });
    const all = withLessonWatched(withLessonWatched(course(), 'l2'), 'l3');
    expect(firstStep(all)).toEqual({ kind: 'lesson', sectionId: 's1', lessonId: 'l1' });
    expect(firstStep(course({ sections: [] }))).toBeNull();
  });

  it('goes from the last video of a section to its quiz, then to the next section', () => {
    const c = course();
    const last = { kind: 'lesson', sectionId: 's1', lessonId: 'l2' } as const;
    expect(nextStep(c, last)).toEqual({ kind: 'quiz', sectionId: 's1' });
    expect(nextStep(c, { kind: 'quiz', sectionId: 's1' })).toEqual({
      kind: 'lesson',
      sectionId: 's2',
      lessonId: 'l3',
    });
    expect(nextStep(c, { kind: 'lesson', sectionId: 's2', lessonId: 'l3' })).toBeNull();
    expect(nextStep(c, null)).toBeNull();
  });

  it('finds the lesson of a step', () => {
    const c = course();
    expect(findLesson(c, { kind: 'lesson', sectionId: 's1', lessonId: 'l2' })?.title).toBe(
      'Meet the shop owner',
    );
    expect(findLesson(c, { kind: 'quiz', sectionId: 's1' })).toBeNull();
  });
});

describe('withLessonWatched', () => {
  it('ticks the lesson and counts it once', () => {
    const once = withLessonWatched(course(), 'l2');
    expect(once.sections[0].lessons[1].watched).toBe(true);
    expect(once.totals).toEqual({ lessons: 3, watched: 2 });
    expect(withLessonWatched(once, 'l2')).toBe(once);
    expect(withLessonWatched(once, 'missing')).toBe(once);
  });
});

describe('withQuizResult', () => {
  it('keeps the latest score on the section, without the per-question marks', () => {
    const next = withQuizResult(course(), 's1', {
      score: 1,
      total: 2,
      attempts: 3,
      lastAttemptAt: '2026-12-02T10:00:00Z',
      questions: [],
    } as never);
    expect(next.sections[0].quiz.result).toEqual({
      score: 1,
      total: 2,
      attempts: 3,
      lastAttemptAt: '2026-12-02T10:00:00Z',
    });
    expect(next.sections[1].quiz.result).toBeNull();
  });
});

describe('formatDuration', () => {
  it('reads in minutes and seconds', () => {
    expect(formatDuration(240)).toBe('4 min');
    expect(formatDuration(45)).toBe('45 sec');
    expect(formatDuration(270)).toBe('4 min 30 sec');
    expect(formatDuration(null)).toBe('');
    expect(formatDuration(0)).toBe('');
  });
});
