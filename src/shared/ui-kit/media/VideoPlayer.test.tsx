// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { VideoPlayer } from './VideoPlayer';

afterEach(cleanup);

const SOURCES = [
  { url: 'https://m/intro-720.mp4', height: 720 },
  { url: 'https://m/intro-2160.mp4', height: 2160 },
  { url: 'https://m/intro-1080.mp4', height: 1080 },
];

function playTo(video: HTMLElement, currentTime: number, duration: number) {
  Object.defineProperty(video, 'currentTime', { configurable: true, value: currentTime });
  Object.defineProperty(video, 'duration', { configurable: true, value: duration });
  fireEvent.timeUpdate(video);
}

describe('VideoPlayer', () => {
  it('shows the browser controls, the poster and the best source at or under 1080 first', () => {
    render(<VideoPlayer title="Intro" sources={SOURCES} poster="https://m/intro.jpg" />);
    const video = screen.getByLabelText('Intro') as HTMLVideoElement;
    expect(video.tagName).toBe('VIDEO');
    expect(video.controls).toBe(true);
    expect(video.getAttribute('preload')).toBe('metadata');
    expect(video.getAttribute('poster')).toBe('https://m/intro.jpg');
    const sources = [...video.querySelectorAll('source')];
    expect(sources.map((s) => s.getAttribute('src'))).toEqual([
      'https://m/intro-1080.mp4',
      'https://m/intro-720.mp4',
      'https://m/intro-2160.mp4',
    ]);
    expect(sources[0].getAttribute('type')).toBe('video/mp4');
  });

  it('reports watched once, when playback passes 90%', () => {
    const onWatched = vi.fn();
    render(<VideoPlayer title="Intro" sources={SOURCES} onWatched={onWatched} />);
    const video = screen.getByLabelText('Intro');
    playTo(video, 100, 200);
    playTo(video, 179, 200);
    expect(onWatched).not.toHaveBeenCalled();
    playTo(video, 180, 200);
    playTo(video, 199, 200);
    fireEvent.ended(video);
    expect(onWatched).toHaveBeenCalledTimes(1);
  });

  it('reports watched when the video ends, even if the length was never known', () => {
    const onWatched = vi.fn();
    render(<VideoPlayer title="Intro" sources={SOURCES} onWatched={onWatched} />);
    fireEvent.ended(screen.getByLabelText('Intro'));
    expect(onWatched).toHaveBeenCalledTimes(1);
  });

  it('starts again for the next video when it is given a new key', () => {
    const onWatched = vi.fn();
    const { rerender } = render(
      <VideoPlayer key="a" title="Intro" sources={SOURCES} onWatched={onWatched} />,
    );
    fireEvent.ended(screen.getByLabelText('Intro'));
    rerender(<VideoPlayer key="b" title="Next" sources={SOURCES} onWatched={onWatched} />);
    fireEvent.ended(screen.getByLabelText('Next'));
    expect(onWatched).toHaveBeenCalledTimes(2);
  });
});
