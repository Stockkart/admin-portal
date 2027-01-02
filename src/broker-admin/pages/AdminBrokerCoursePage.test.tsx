// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@inventory-platform/api-client';
import { sectionToRequest } from '../forms/courseForms';
import type { CourseProgressResponse } from '../model/course.types';
import { courseSection } from '../testing/fixtures';
import { renderAdmin } from '../testing/renderAdmin';
import { AdminBrokerCoursePage } from './AdminBrokerCoursePage';

const api = vi.hoisted(() => ({
  course: vi.fn(),
  createCourseSection: vi.fn(),
  updateCourseSection: vi.fn(),
  deleteCourseSection: vi.fn(),
  reorderCourseSections: vi.fn(),
  courseUploadUrl: vi.fn(),
  courseProgress: vi.fn(),
}));
const storage = vi.hoisted(() => ({ putFileToStorage: vi.fn() }));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));
vi.mock('../api/courseUpload', async (original) => ({
  ...(await original<typeof import('../api/courseUpload')>()),
  putFileToStorage: storage.putFileToStorage,
}));

const first = () => courseSection();
const second = () =>
  courseSection({
    id: 's2',
    title: 'Closing the sale',
    description: null,
    sortOrder: 2,
    active: false,
    lessons: [],
    quiz: { questions: [] },
  });

beforeEach(() => {
  api.course.mockResolvedValue({ sections: [first(), second()] });
});
afterEach(() => {
  cleanup();
  Object.values(api).forEach((f) => f.mockReset());
  storage.putFileToStorage.mockReset();
});

const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });
const button = (name: string | RegExp) => screen.getByRole('button', { name });

async function openPage() {
  renderAdmin(<AdminBrokerCoursePage />);
  return screen.findByRole('group', { name: 'Getting started' });
}

async function editFirst() {
  await openPage();
  fireEvent.click(button('Edit Getting started'));
  return screen.getByRole('group', { name: 'Edit Getting started' });
}

function pickFile(editor: HTMLElement, video: string, file: File) {
  const group = within(editor).getByRole('group', { name: video });
  fireEvent.change(within(group).getByLabelText(/^Upload (video|picture)/), {
    target: { files: [file] },
  });
  return group;
}

const mp4 = () => new File(['video'], 'Intro Clip.mp4', { type: 'video/mp4' });

describe('AdminBrokerCoursePage: content', () => {
  it('lists the sections in order, with what each holds and whether brokers see it', async () => {
    const row = await openPage();
    expect(within(row).getByText('Shown to brokers')).toBeInTheDocument();
    expect(within(row).getByText('2 videos · 2 quiz questions')).toBeInTheDocument();
    expect(within(row).getByText('What StockKart is.')).toBeInTheDocument();
    const other = screen.getByRole('group', { name: 'Closing the sale' });
    expect(within(other).getByText('Hidden')).toBeInTheDocument();
    expect(within(other).getByText('0 videos · No quiz')).toBeInTheDocument();
    expect(button('Move Getting started up')).toBeDisabled();
    expect(button('Move Closing the sale down')).toBeDisabled();
  });

  it('says so when there are no sections', async () => {
    api.course.mockResolvedValue({ sections: [] });
    renderAdmin(<AdminBrokerCoursePage />);
    expect(await screen.findByText(/The course has no sections yet/)).toBeInTheDocument();
  });

  it('shows the API error when the course cannot be loaded', async () => {
    api.course.mockRejectedValue(new Error('Server is down'));
    renderAdmin(<AdminBrokerCoursePage />);
    expect(await screen.findByText('Server is down')).toBeInTheDocument();
  });

  it('adds a section with a video and a quiz question, marking the correct answer', async () => {
    api.createCourseSection.mockResolvedValue(courseSection({ id: 's3' }));
    await openPage();
    fireEvent.click(button('Add section'));
    const editor = screen.getByRole('group', { name: 'New section' });
    const inEditor = within(editor);
    type(inEditor.getByLabelText(/^Section title/), ' Pricing ');
    type(inEditor.getByLabelText('Section description'), 'How plans are priced.');

    fireEvent.click(inEditor.getByRole('button', { name: 'Add video' }));
    const video = within(inEditor.getByRole('group', { name: 'Video 1' }));
    type(video.getByLabelText(/^Video title/), 'Plan prices');
    type(video.getByLabelText('Video description'), 'A walk through the plans.');
    type(video.getByLabelText('Length in seconds'), '210');
    type(
      video.getByLabelText('Video link (720p)'),
      'https://media.stockkart.co.in/course/p-720.mp4',
    );
    type(
      video.getByLabelText('Video link (1080p)'),
      'https://media.stockkart.co.in/course/p-1080.mp4',
    );
    type(video.getByLabelText('Cover picture link'), 'https://media.stockkart.co.in/course/p.jpg');

    fireEvent.click(inEditor.getByRole('button', { name: 'Add question' }));
    const question = within(inEditor.getByRole('group', { name: 'Question 1' }));
    type(question.getByLabelText(/^Question/), 'Which plan costs least?');
    fireEvent.click(question.getByRole('button', { name: 'Add answer' }));
    type(question.getByLabelText('Answer 1'), 'Pro');
    type(question.getByLabelText('Answer 2'), 'Starter');
    type(question.getByLabelText('Answer 3'), 'Max');
    fireEvent.click(question.getByLabelText('Answer 2 is correct'));

    fireEvent.click(inEditor.getByRole('button', { name: 'Save section' }));
    await waitFor(() =>
      expect(api.createCourseSection).toHaveBeenCalledWith({
        title: 'Pricing',
        description: 'How plans are priced.',
        active: true,
        lessons: [
          {
            title: 'Plan prices',
            description: 'A walk through the plans.',
            durationSec: 210,
            media: {
              sources: [
                { url: 'https://media.stockkart.co.in/course/p-720.mp4', height: 720 },
                { url: 'https://media.stockkart.co.in/course/p-1080.mp4', height: 1080 },
              ],
              posterUrl: 'https://media.stockkart.co.in/course/p.jpg',
            },
          },
        ],
        quiz: {
          questions: [
            {
              text: 'Which plan costs least?',
              options: ['Pro', 'Starter', 'Max'],
              correctIndex: 1,
            },
          ],
        },
      }),
    );
    await waitFor(() => expect(screen.queryByRole('group', { name: 'New section' })).toBeNull());
  });

  it('does not save a section without a title, and says what to fix', async () => {
    await openPage();
    fireEvent.click(button('Add section'));
    fireEvent.click(button('Save section'));
    expect(await screen.findByText('Give the section a title.')).toBeInTheDocument();
    expect(api.createCourseSection).not.toHaveBeenCalled();
  });

  it('edits a section: fields are filled in, ids are kept, one Save sends everything', async () => {
    api.updateCourseSection.mockResolvedValue(first());
    const editor = within(await editFirst());
    expect(editor.getByLabelText(/^Section title/)).toHaveValue('Getting started');
    const video = within(editor.getByRole('group', { name: 'Video 1' }));
    expect(video.getByLabelText(/^Video title/)).toHaveValue('Welcome');
    expect(video.getByLabelText('Length in seconds')).toHaveValue(240);
    expect(video.getByLabelText('Video link (1080p)')).toHaveValue(
      'https://media.stockkart.co.in/course/welcome-1080.mp4',
    );
    const question = within(editor.getByRole('group', { name: 'Question 2' }));
    expect(question.getByLabelText('Answer 2 is correct')).toBeChecked();

    type(editor.getByLabelText(/^Section title/), 'Start here');
    type(video.getByLabelText(/^Video title/), 'Hello');
    fireEvent.click(question.getByLabelText('Answer 3 is correct'));
    fireEvent.click(editor.getByLabelText('Show this section to brokers'));
    fireEvent.click(editor.getByRole('button', { name: 'Save section' }));

    const expected = sectionToRequest(first(), { active: false });
    expected.title = 'Start here';
    expected.lessons[0].title = 'Hello';
    expected.quiz.questions[1].correctIndex = 2;
    await waitFor(() => expect(api.updateCourseSection).toHaveBeenCalledWith('s1', expected));
    expect(expected.lessons.map((l) => l.id)).toEqual(['l1', 'l2']);
    expect(expected.quiz.questions.map((q) => q.id)).toEqual(['q1', 'q2']);
  });

  it('moves, removes and adds videos and answers inside a section', async () => {
    api.updateCourseSection.mockResolvedValue(first());
    const editor = within(await editFirst());
    fireEvent.click(editor.getByRole('button', { name: 'Move video 1 down' }));
    expect(
      within(editor.getByRole('group', { name: 'Video 1' })).getByLabelText(/^Video title/),
    ).toHaveValue('Meet the shop owner');
    fireEvent.click(
      within(editor.getByRole('group', { name: 'Video 1' })).getByRole('button', {
        name: 'Remove video',
      }),
    );
    const question = within(editor.getByRole('group', { name: 'Question 2' }));
    fireEvent.click(question.getByRole('button', { name: 'Remove answer 1' }));
    expect(question.getByRole('button', { name: 'Remove answer 1' })).toBeDisabled();
    fireEvent.click(
      within(editor.getByRole('group', { name: 'Question 1' })).getByRole('button', {
        name: 'Remove question',
      }),
    );
    fireEvent.click(editor.getByRole('button', { name: 'Save section' }));

    await waitFor(() => expect(api.updateCourseSection).toHaveBeenCalled());
    const body = api.updateCourseSection.mock.calls[0][1];
    expect(body.lessons.map((l: { id: string }) => l.id)).toEqual(['l1']);
    expect(body.quiz.questions).toEqual([
      {
        id: 'q2',
        text: 'When are you paid?',
        options: ['After the sale', 'Daily'],
        correctIndex: 0,
      },
    ]);
  });

  it('shows the API message when saving fails and keeps the form open', async () => {
    api.updateCourseSection.mockRejectedValue(
      new ApiError('Video link must start with https://media.stockkart.co.in/course/', {
        status: 400,
      }),
    );
    const editor = await editFirst();
    fireEvent.click(within(editor).getByRole('button', { name: 'Save section' }));
    expect(
      await screen.findByText('Video link must start with https://media.stockkart.co.in/course/'),
    ).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Edit Getting started' })).toBeInTheDocument();
  });

  it('closes the form without saving on Cancel', async () => {
    const editor = await editFirst();
    fireEvent.click(within(editor).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('group', { name: 'Getting started' })).toBeInTheDocument();
    expect(api.updateCourseSection).not.toHaveBeenCalled();
  });

  it('moves a section down and up through the order endpoint', async () => {
    api.reorderCourseSections.mockResolvedValue(null);
    await openPage();
    fireEvent.click(button('Move Getting started down'));
    await waitFor(() => expect(api.reorderCourseSections).toHaveBeenCalledWith(['s2', 's1']));
    await waitFor(() => expect(button('Move Closing the sale up')).toBeEnabled());
    fireEvent.click(button('Move Closing the sale up'));
    await waitFor(() => expect(api.reorderCourseSections).toHaveBeenCalledTimes(2));
    expect(api.reorderCourseSections).toHaveBeenLastCalledWith(['s2', 's1']);
  });

  it('switches a section on with a full save of that section', async () => {
    api.updateCourseSection.mockResolvedValue(second());
    await openPage();
    fireEvent.click(screen.getByLabelText('Show Closing the sale to brokers'));
    await waitFor(() =>
      expect(api.updateCourseSection).toHaveBeenCalledWith(
        's2',
        sectionToRequest(second(), { active: true }),
      ),
    );
  });

  it('deletes a section only after the admin confirms', async () => {
    api.deleteCourseSection.mockResolvedValue(null);
    await openPage();
    fireEvent.click(button('Delete Getting started'));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Delete “Getting started”\?/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.deleteCourseSection).not.toHaveBeenCalled();

    fireEvent.click(button('Delete Getting started'));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete section' }),
    );
    await waitFor(() => expect(api.deleteCourseSection).toHaveBeenCalledWith('s1'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('AdminBrokerCoursePage: upload', () => {
  const PLACE = {
    uploadUrl: 'https://store.example/course/uploads/u1/intro-clip.mp4?sig=abc',
    publicUrl: 'https://media.stockkart.co.in/course/uploads/u1/intro-clip.mp4',
    headers: { 'Content-Type': 'video/mp4' },
  };

  it('asks for an upload address, sends the file with a progress bar, then fills the 720p link', async () => {
    api.courseUploadUrl.mockResolvedValue(PLACE);
    let finish: () => void = () => undefined;
    let progress: (percent: number) => void = () => undefined;
    storage.putFileToStorage.mockImplementation(
      (_place: unknown, _file: unknown, onProgress: (percent: number) => void) => {
        progress = onProgress;
        return new Promise<void>((resolve) => {
          finish = resolve;
        });
      },
    );
    const editor = await editFirst();
    const file = mp4();
    const video = within(pickFile(editor, 'Video 2', file));

    await waitFor(() => expect(storage.putFileToStorage).toHaveBeenCalled());
    expect(api.courseUploadUrl).toHaveBeenCalledWith({
      fileName: 'Intro Clip.mp4',
      contentType: 'video/mp4',
    });
    expect(storage.putFileToStorage.mock.calls[0][0]).toEqual(PLACE);
    expect(storage.putFileToStorage.mock.calls[0][1]).toBe(file);

    act(() => progress(40));
    const bar = await video.findByRole('progressbar', { name: 'Upload progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(video.getByText('Uploading Intro Clip.mp4… 40%')).toBeInTheDocument();
    // Typing while the file is on its way is kept.
    type(video.getByLabelText(/^Video title/), 'Meet the owner');

    await act(async () => finish());
    await waitFor(() =>
      expect(video.getByLabelText('Video link (720p)')).toHaveValue(PLACE.publicUrl),
    );
    expect(video.getByLabelText('Video link (1080p)')).toHaveValue('');
    expect(video.getByLabelText(/^Video title/)).toHaveValue('Meet the owner');
    expect(video.queryByRole('progressbar')).toBeNull();
    expect(video.getByText(/Intro Clip.mp4 is uploaded/)).toBeInTheDocument();
  });

  it('fills the 1080p link when the admin picks it, and saves it with the section', async () => {
    api.courseUploadUrl.mockResolvedValue(PLACE);
    api.updateCourseSection.mockResolvedValue(first());
    storage.putFileToStorage.mockResolvedValue(undefined);
    const editor = await editFirst();
    const group = within(editor).getByRole('group', { name: 'Video 2' });
    fireEvent.click(within(group).getByLabelText('Upload a file for'));
    fireEvent.click(screen.getByRole('option', { name: '1080p video' }));
    const video = within(pickFile(editor, 'Video 2', mp4()));
    await waitFor(() =>
      expect(video.getByLabelText('Video link (1080p)')).toHaveValue(PLACE.publicUrl),
    );
    expect(video.getByLabelText('Video link (720p)')).toHaveValue('');

    fireEvent.click(within(editor).getByRole('button', { name: 'Save section' }));
    await waitFor(() => expect(api.updateCourseSection).toHaveBeenCalled());
    expect(api.updateCourseSection.mock.calls[0][1].lessons[1].media).toEqual({
      sources: [{ url: PLACE.publicUrl, height: 1080 }],
      posterUrl: null,
    });
  });

  it('uploads a cover picture into the cover picture link', async () => {
    const place = { ...PLACE, publicUrl: 'https://media.stockkart.co.in/course/uploads/u2/c.png' };
    api.courseUploadUrl.mockResolvedValue(place);
    storage.putFileToStorage.mockResolvedValue(undefined);
    const editor = await editFirst();
    const group = within(editor).getByRole('group', { name: 'Video 2' });
    fireEvent.click(within(group).getByLabelText('Upload a file for'));
    fireEvent.click(screen.getByRole('option', { name: 'Cover picture' }));
    const video = within(
      pickFile(editor, 'Video 2', new File(['p'], 'c.png', { type: 'image/png' })),
    );
    await waitFor(() =>
      expect(video.getByLabelText('Cover picture link')).toHaveValue(place.publicUrl),
    );
    expect(api.courseUploadUrl).toHaveBeenCalledWith({
      fileName: 'c.png',
      contentType: 'image/png',
    });
  });

  it('shows the server message when storage is not configured, and a pasted link still works', async () => {
    api.courseUploadUrl.mockRejectedValue(
      new ApiError('Course video storage is not configured', { status: 400 }),
    );
    api.updateCourseSection.mockResolvedValue(first());
    const editor = await editFirst();
    const video = within(pickFile(editor, 'Video 2', mp4()));
    expect(await video.findByText('Course video storage is not configured')).toBeInTheDocument();
    expect(video.getByText('You can still paste a link in the fields above.')).toBeInTheDocument();
    expect(storage.putFileToStorage).not.toHaveBeenCalled();

    type(video.getByLabelText('Video link (720p)'), 'https://media.stockkart.co.in/course/m.mp4');
    fireEvent.click(within(editor).getByRole('button', { name: 'Save section' }));
    await waitFor(() => expect(api.updateCourseSection).toHaveBeenCalled());
    expect(api.updateCourseSection.mock.calls[0][1].lessons[1].media.sources).toEqual([
      { url: 'https://media.stockkart.co.in/course/m.mp4', height: 720 },
    ]);
  });

  it('says so when the file could not be sent', async () => {
    api.courseUploadUrl.mockResolvedValue(PLACE);
    storage.putFileToStorage.mockRejectedValue(new Error('The upload did not finish. Try again.'));
    const editor = await editFirst();
    const video = within(pickFile(editor, 'Video 2', mp4()));
    expect(await video.findByText('The upload did not finish. Try again.')).toBeInTheDocument();
    expect(video.getByLabelText('Video link (720p)')).toHaveValue('');
  });

  it('refuses a file of the wrong kind without calling the API', async () => {
    const editor = await editFirst();
    const video = within(
      pickFile(editor, 'Video 2', new File(['x'], 'notes.pdf', { type: 'application/pdf' })),
    );
    expect(await video.findByText('Choose an MP4 video.')).toBeInTheDocument();
    expect(api.courseUploadUrl).not.toHaveBeenCalled();
  });
});

describe('AdminBrokerCoursePage: progress', () => {
  const progress: CourseProgressResponse = {
    totals: { lessons: 12, sectionsWithQuiz: 3 },
    brokers: [
      {
        brokerId: 'b1',
        name: 'Asha',
        email: 'asha@x.in',
        status: 'APPROVED',
        lessonsWatched: 5,
        quizzesTaken: 2,
        quizzes: [
          {
            sectionId: 's1',
            sectionTitle: 'Getting started',
            score: 4,
            total: 5,
            attempts: 2,
            lastAttemptAt: '2026-12-02T10:00:00Z',
          },
          {
            sectionId: 's2',
            sectionTitle: 'Closing the sale',
            score: 3,
            total: 3,
            attempts: 1,
            lastAttemptAt: '2026-12-03T10:00:00Z',
          },
        ],
        lastActivityAt: '2026-12-03T10:00:00Z',
      },
      {
        brokerId: 'b2',
        name: 'Ravi',
        email: 'ravi@x.in',
        status: 'SUSPENDED',
        lessonsWatched: 1,
        quizzesTaken: 0,
        quizzes: [],
        lastActivityAt: null,
      },
    ],
  };

  async function openProgress() {
    renderAdmin(<AdminBrokerCoursePage />);
    fireEvent.click(await screen.findByRole('tab', { name: 'Progress' }));
    return screen.findByRole('table', { name: 'Broker progress' });
  }

  it('shows each broker’s videos watched, quizzes taken, scores and last activity', async () => {
    api.courseProgress.mockResolvedValue(progress);
    const table = await openProgress();
    expect(screen.getByRole('tab', { name: 'Progress' })).toHaveAttribute('aria-selected', 'true');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual([
      'Broker',
      'Email',
      'Status',
      'Videos watched',
      'Quizzes taken',
      'Quiz scores',
      'Last activity',
    ]);
    const asha = (await within(table).findByText('Asha')).closest('tr') as HTMLElement;
    expect(within(asha).getByText('asha@x.in')).toBeInTheDocument();
    expect(within(asha).getByText('Approved')).toBeInTheDocument();
    expect(within(asha).getByText('5 of 12')).toBeInTheDocument();
    expect(within(asha).getByText('2 of 3')).toBeInTheDocument();
    expect(within(asha).getByText('Getting started: 4 of 5 (2 tries)')).toBeInTheDocument();
    expect(within(asha).getByText('Closing the sale: 3 of 3 (1 try)')).toBeInTheDocument();
    expect(within(asha).getByText(/2026/)).toBeInTheDocument();

    const ravi = within(table).getByText('Ravi').closest('tr') as HTMLElement;
    expect(within(ravi).getByText('Suspended')).toBeInTheDocument();
    expect(within(ravi).getByText('1 of 12')).toBeInTheDocument();
    expect(within(ravi).getByText('0 of 3')).toBeInTheDocument();
    expect(within(ravi).getAllByText('—')).toHaveLength(2);
  });

  it('says so when no broker has started', async () => {
    api.courseProgress.mockResolvedValue({
      totals: { lessons: 0, sectionsWithQuiz: 0 },
      brokers: [],
    });
    await openProgress();
    expect(await screen.findByText('No broker has started the course yet.')).toBeInTheDocument();
  });

  it('shows the API error when progress cannot be loaded', async () => {
    api.courseProgress.mockRejectedValue(new Error('Server is down'));
    await openProgress();
    expect(await screen.findByText('Server is down')).toBeInTheDocument();
  });
});
