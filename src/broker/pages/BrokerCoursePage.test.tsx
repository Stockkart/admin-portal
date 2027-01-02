// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { course } from '../testing/fixtures';
import { renderBroker } from '../testing/renderBroker';
import { BrokerCoursePage } from './BrokerCoursePage';

const api = vi.hoisted(() => ({
  course: vi.fn(),
  markLessonWatched: vi.fn(),
  submitCourseQuiz: vi.fn(),
}));
vi.mock('../api/broker.api', () => ({
  brokerApi: api,
  onBrokerUnauthorized: () => () => undefined,
}));

beforeEach(() => {
  api.course.mockResolvedValue(course());
  api.markLessonWatched.mockResolvedValue(null);
});
afterEach(() => {
  cleanup();
  Object.values(api).forEach((f) => f.mockReset());
});

/** A mutation calls the API a tick after `mutate`; wait that tick before saying nothing was sent. */
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const row = (name: RegExp) => screen.getByRole('button', { name });
const video = (title: string) => screen.getByLabelText(title) as HTMLVideoElement;

function playTo(element: HTMLElement, currentTime: number, duration: number) {
  Object.defineProperty(element, 'currentTime', { configurable: true, value: currentTime });
  Object.defineProperty(element, 'duration', { configurable: true, value: duration });
  fireEvent.timeUpdate(element);
}

async function openPage() {
  renderBroker(<BrokerCoursePage />);
  await screen.findByRole('heading', { name: 'Meet the shop owner' });
}

async function openQuiz() {
  await openPage();
  fireEvent.click(row(/^Quiz/));
  await screen.findByRole('heading', { name: 'Quiz: Getting started' });
}

function answer(question: string, option: string) {
  fireEvent.click(
    within(screen.getByRole('radiogroup', { name: question })).getByLabelText(option),
  );
}

describe('BrokerCoursePage', () => {
  it('shows a loading placeholder, then the sections with their totals', async () => {
    renderBroker(<BrokerCoursePage />);
    expect(screen.getByRole('status', { name: 'Loading the course' })).toBeInTheDocument();
    await screen.findByRole('heading', { name: 'Meet the shop owner' });
    expect(screen.queryByRole('status', { name: 'Loading the course' })).toBeNull();

    expect(screen.getByText('1 of 3 videos watched')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Course progress' })).toHaveAttribute(
      'aria-valuenow',
      '33',
    );
    const first = row(/Getting started/);
    expect(first).toHaveTextContent('1 of 2 watched');
    expect(first).toHaveAttribute('aria-expanded', 'true');
    const second = row(/Closing the sale/);
    expect(second).toHaveTextContent('0 of 1 watched');
    expect(second).toHaveAttribute('aria-expanded', 'false');
  });

  it('ticks watched lessons and shows each lesson’s length', async () => {
    await openPage();
    expect(within(row(/Welcome/)).getByLabelText('Watched')).toBeInTheDocument();
    expect(row(/Welcome/)).toHaveTextContent('4 min');
    expect(within(row(/Meet the shop owner/)).queryByLabelText('Watched')).toBeNull();
    expect(row(/Meet the shop owner/)).toHaveTextContent('3 min 20 sec');
    expect(row(/^Quiz/)).toHaveTextContent('2 questions');
  });

  it('starts on the first video not watched yet, with its details and poster', async () => {
    await openPage();
    expect(row(/Meet the shop owner/)).toHaveAttribute('aria-current', 'true');
    expect(screen.getByText('How to open the talk.')).toBeInTheDocument();
    expect(video('Meet the shop owner').controls).toBe(true);
  });

  it('plays the picked lesson, best source at or under 1080 first', async () => {
    await openPage();
    const before = video('Meet the shop owner');
    fireEvent.click(row(/Welcome/));
    expect(screen.getByRole('heading', { name: 'Welcome' })).toBeInTheDocument();
    const player = video('Welcome');
    expect(player).not.toBe(before);
    expect(player.getAttribute('poster')).toBe('https://media.stockkart.co.in/course/welcome.jpg');
    expect(player.getAttribute('preload')).toBe('metadata');
    expect([...player.querySelectorAll('source')].map((s) => s.getAttribute('src'))).toEqual([
      'https://media.stockkart.co.in/course/welcome-1080.mp4',
      'https://media.stockkart.co.in/course/welcome-720.mp4',
    ]);
    expect(row(/Welcome/)).toHaveAttribute('aria-current', 'true');
    expect(row(/Meet the shop owner/)).not.toHaveAttribute('aria-current');
  });

  it('opens a closed section and plays its lesson', async () => {
    await openPage();
    expect(screen.queryByRole('button', { name: /Using vouchers/ })).toBeNull();
    fireEvent.click(row(/Closing the sale/));
    fireEvent.click(row(/Using vouchers/));
    expect(screen.getByRole('heading', { name: 'Using vouchers' })).toBeInTheDocument();
  });

  it('marks a lesson watched once, when playback passes 90%, and then ticks it', async () => {
    await openPage();
    const player = video('Meet the shop owner');
    playTo(player, 100, 200);
    playTo(player, 179, 200);
    await tick();
    expect(api.markLessonWatched).not.toHaveBeenCalled();
    playTo(player, 180, 200);
    playTo(player, 190, 200);
    fireEvent.ended(player);
    await waitFor(() => expect(api.markLessonWatched).toHaveBeenCalledWith('l2'));

    expect(await within(row(/Meet the shop owner/)).findByLabelText('Watched')).toBeInTheDocument();
    expect(screen.getByText('2 of 3 videos watched')).toBeInTheDocument();
    expect(row(/Getting started/)).toHaveTextContent('2 of 2 watched');
    // Still on the same video, and the course was not loaded again.
    expect(video('Meet the shop owner')).toBe(player);
    playTo(player, 195, 200);
    await tick();
    expect(api.markLessonWatched).toHaveBeenCalledTimes(1);
    expect(api.course).toHaveBeenCalledTimes(1);
  });

  it('does not post again for a lesson that is already watched', async () => {
    await openPage();
    fireEvent.click(row(/Welcome/));
    fireEvent.ended(video('Welcome'));
    await tick();
    expect(api.markLessonWatched).not.toHaveBeenCalled();
  });

  it('offers a retry when saving the watched mark fails', async () => {
    api.markLessonWatched.mockRejectedValueOnce(new Error('offline'));
    await openPage();
    fireEvent.ended(video('Meet the shop owner'));
    expect(
      await screen.findByText('We could not save that you watched this video.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await within(row(/Meet the shop owner/)).findByLabelText('Watched')).toBeInTheDocument();
    expect(api.markLessonWatched).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('We could not save that you watched this video.')).toBeNull();
  });

  it('moves on with Next video, then to the quiz after the last lesson of a section', async () => {
    await openPage();
    fireEvent.click(row(/Welcome/));
    fireEvent.click(screen.getByRole('button', { name: 'Next video' }));
    expect(screen.getByRole('heading', { name: 'Meet the shop owner' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Take the quiz' }));
    expect(screen.getByRole('heading', { name: 'Quiz: Getting started' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Meet the shop owner')).toBeNull();
  });

  it('has no next button on the last lesson of the course', async () => {
    await openPage();
    fireEvent.click(row(/Closing the sale/));
    fireEvent.click(row(/Using vouchers/));
    expect(screen.queryByRole('button', { name: 'Next video' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Take the quiz' })).toBeNull();
  });

  it('submits the quiz and shows the score with right and wrong answers', async () => {
    api.submitCourseQuiz.mockResolvedValue({
      score: 1,
      total: 2,
      attempts: 1,
      lastAttemptAt: '2026-12-02T10:00:00Z',
      questions: [
        { id: 'q1', correctIndex: 0, chosenIndex: 0, correct: true },
        { id: 'q2', correctIndex: 1, chosenIndex: 2, correct: false },
      ],
    });
    await openQuiz();
    const submit = screen.getByRole('button', { name: 'Submit' });
    expect(submit).toBeDisabled();
    answer('Who buys a plan?', 'The shop');
    expect(submit).toBeDisabled();
    answer('When are you paid?', 'Daily');
    expect(submit).toBeEnabled();
    fireEvent.click(submit);

    expect(await screen.findByText('You scored 1 of 2')).toBeInTheDocument();
    expect(api.submitCourseQuiz).toHaveBeenCalledWith('s1', { q1: 0, q2: 2 });
    const right = screen.getByRole('group', { name: 'Question 1' });
    expect(within(right).getByText('Right')).toBeInTheDocument();
    expect(within(right).getByText('Your answer: The shop')).toBeInTheDocument();
    expect(within(right).queryByText(/Correct answer/)).toBeNull();
    const wrong = screen.getByRole('group', { name: 'Question 2' });
    expect(within(wrong).getByText('Wrong')).toBeInTheDocument();
    expect(within(wrong).getByText('Your answer: Daily')).toBeInTheDocument();
    expect(within(wrong).getByText('Correct answer: After the sale')).toBeInTheDocument();
    // The score also shows on the section and on the quiz row.
    expect(row(/Getting started/)).toHaveTextContent('Quiz 1 of 2');
    expect(row(/^Quiz/)).toHaveTextContent('1 of 2');
    expect(screen.getByRole('button', { name: 'Next video' })).toBeInTheDocument();
  });

  it('lets the broker try the quiz again', async () => {
    api.submitCourseQuiz.mockResolvedValue({
      score: 0,
      total: 2,
      attempts: 1,
      lastAttemptAt: '2026-12-02T10:00:00Z',
      questions: [
        { id: 'q1', correctIndex: 0, chosenIndex: 1, correct: false },
        { id: 'q2', correctIndex: 1, chosenIndex: 0, correct: false },
      ],
    });
    await openQuiz();
    answer('Who buys a plan?', 'The broker');
    answer('When are you paid?', 'Never');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(screen.queryByText('You scored 0 of 2')).toBeNull();
    expect(screen.getByText(/Your last score: 0 of 2/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
    answer('Who buys a plan?', 'The shop');
    answer('When are you paid?', 'After the sale');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(api.submitCourseQuiz).toHaveBeenCalledTimes(2));
    expect(api.submitCourseQuiz).toHaveBeenLastCalledWith('s1', { q1: 0, q2: 1 });
  });

  it('shows a past quiz result on the section', async () => {
    const c = course();
    c.sections[0].quiz.result = { score: 2, total: 2, attempts: 3, lastAttemptAt: null };
    api.course.mockResolvedValue(c);
    await openQuiz();
    expect(row(/Getting started/)).toHaveTextContent('Quiz 2 of 2');
    expect(screen.getByText(/Your last score: 2 of 2/)).toBeInTheDocument();
  });

  it('shows the API error when the quiz cannot be submitted', async () => {
    api.submitCourseQuiz.mockRejectedValue(new Error('Quiz is closed'));
    await openQuiz();
    answer('Who buys a plan?', 'The shop');
    answer('When are you paid?', 'Daily');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Quiz is closed')).toBeInTheDocument();
  });

  it('says so when the course has no sections', async () => {
    api.course.mockResolvedValue(course({ sections: [], totals: { lessons: 0, watched: 0 } }));
    renderBroker(<BrokerCoursePage />);
    expect(await screen.findByText('No videos yet')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('shows the error and loads again on Try again', async () => {
    api.course.mockRejectedValueOnce(new Error('Server is down'));
    renderBroker(<BrokerCoursePage />);
    expect(await screen.findByText('Server is down')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Meet the shop owner' })).toBeInTheDocument();
  });
});
