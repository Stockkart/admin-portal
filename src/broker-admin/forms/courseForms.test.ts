import { describe, expect, it } from 'vitest';
import { courseSection } from '../testing/fixtures';
import {
  emptyLessonDraft,
  emptyQuestionDraft,
  emptySectionDraft,
  moveItem,
  sectionToRequest,
  toSectionDraft,
  toSectionRequest,
  uploadedUrlPatch,
  withoutOption,
} from './courseForms';

describe('toSectionDraft and toSectionRequest', () => {
  it('round-trips a stored section, keeping ids and sources of other sizes', () => {
    const section = courseSection();
    section.lessons[0].media?.sources.unshift({ url: 'https://m/welcome-480.mp4', height: 480 });
    const draft = toSectionDraft(section);
    expect(draft.lessons[0]).toMatchObject({
      id: 'l1',
      durationSec: '240',
      url720: 'https://media.stockkart.co.in/course/welcome-720.mp4',
      url1080: 'https://media.stockkart.co.in/course/welcome-1080.mp4',
      otherSources: [{ url: 'https://m/welcome-480.mp4', height: 480 }],
    });
    expect(toSectionRequest(draft)).toEqual(sectionToRequest(section));
  });

  it('builds a new section: trimmed text, no ids, empty fields as null', () => {
    const draft = {
      ...emptySectionDraft(),
      title: '  Selling  ',
      lessons: [{ ...emptyLessonDraft(), title: ' Pitch ', url1080: ' https://m/p.mp4 ' }],
      questions: [
        { ...emptyQuestionDraft(), text: ' Why? ', options: [' A ', 'B'], correctIndex: 1 },
      ],
    };
    expect(toSectionRequest(draft)).toEqual({
      title: 'Selling',
      description: null,
      active: true,
      lessons: [
        {
          title: 'Pitch',
          description: null,
          durationSec: null,
          media: { sources: [{ url: 'https://m/p.mp4', height: 1080 }], posterUrl: null },
        },
      ],
      quiz: { questions: [{ text: 'Why?', options: ['A', 'B'], correctIndex: 1 }] },
    });
  });

  it('allows a video without a link, as a draft', () => {
    const draft = {
      ...emptySectionDraft(),
      title: 'S',
      lessons: [{ ...emptyLessonDraft(), title: 'L' }],
    };
    const request = toSectionRequest(draft);
    expect(typeof request).toBe('object');
    expect((request as { lessons: { media: unknown }[] }).lessons[0].media).toEqual({
      sources: [],
      posterUrl: null,
    });
  });

  it('says what to fix, in plain words', () => {
    const base = { ...emptySectionDraft(), title: 'S' };
    expect(toSectionRequest(emptySectionDraft())).toBe('Give the section a title.');
    expect(toSectionRequest({ ...base, title: 'x'.repeat(121) })).toMatch(/120 characters/);
    expect(toSectionRequest({ ...base, lessons: [emptyLessonDraft()] })).toBe(
      'Video 1: give it a title.',
    );
    expect(
      toSectionRequest({
        ...base,
        lessons: [{ ...emptyLessonDraft(), title: 'L', durationSec: '4.5' }],
      }),
    ).toBe('Video 1: the length must be a whole number of seconds.');
    expect(toSectionRequest({ ...base, questions: [emptyQuestionDraft()] })).toBe(
      'Question 1: write the question.',
    );
    expect(toSectionRequest({ ...base, questions: [{ ...emptyQuestionDraft(), text: 'Q' }] })).toBe(
      'Question 1: fill in every answer.',
    );
    expect(
      toSectionRequest({
        ...base,
        questions: [{ ...emptyQuestionDraft(), text: 'Q', options: ['a', 'b'], correctIndex: 2 }],
      }),
    ).toBe('Question 1: pick the correct answer.');
  });
});

describe('sectionToRequest', () => {
  it('changes only what the patch names', () => {
    const section = courseSection();
    const request = sectionToRequest(section, { active: false });
    expect(request.active).toBe(false);
    expect(request.lessons.map((l) => l.id)).toEqual(['l1', 'l2']);
    expect(request.quiz.questions[0]).toEqual({
      id: 'q1',
      text: 'Who buys a plan?',
      options: ['The shop', 'The broker'],
      correctIndex: 0,
    });
    expect(request).not.toHaveProperty('sortOrder');
    expect(request).not.toHaveProperty('id');
  });
});

describe('moveItem', () => {
  it('moves one place and stops at the ends', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
    expect(moveItem(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moveItem(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
  });
});

describe('withoutOption', () => {
  const question = { ...emptyQuestionDraft(), options: ['a', 'b', 'c'], correctIndex: 1 };

  it('keeps the correct mark on the same answer', () => {
    expect(withoutOption(question, 0)).toMatchObject({ options: ['b', 'c'], correctIndex: 0 });
    expect(withoutOption(question, 2)).toMatchObject({ options: ['a', 'b'], correctIndex: 1 });
  });

  it('falls back to the first answer when the correct one is removed, and keeps two answers', () => {
    const next = withoutOption(question, 1);
    expect(next).toMatchObject({ options: ['a', 'c'], correctIndex: 0 });
    expect(withoutOption(next, 0)).toBe(next);
  });
});

describe('uploadedUrlPatch', () => {
  it('fills the field the admin chose', () => {
    expect(uploadedUrlPatch('720', 'u')).toEqual({ url720: 'u' });
    expect(uploadedUrlPatch('1080', 'u')).toEqual({ url1080: 'u' });
    expect(uploadedUrlPatch('poster', 'u')).toEqual({ posterUrl: 'u' });
  });
});
