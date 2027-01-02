import { describe, expect, it } from 'vitest';
import { hasWatchedEnough, orderVideoSources, videoMimeType } from './videoRules';

describe('hasWatchedEnough', () => {
  it('is false before 90% and true from 90% on', () => {
    expect(hasWatchedEnough(0, 200)).toBe(false);
    expect(hasWatchedEnough(179.9, 200)).toBe(false);
    expect(hasWatchedEnough(180, 200)).toBe(true);
    expect(hasWatchedEnough(200, 200)).toBe(true);
  });

  it('is false while the length is unknown', () => {
    expect(hasWatchedEnough(10, Number.NaN)).toBe(false);
    expect(hasWatchedEnough(10, 0)).toBe(false);
    expect(hasWatchedEnough(10, Number.POSITIVE_INFINITY)).toBe(false);
    expect(hasWatchedEnough(Number.NaN, 100)).toBe(false);
  });

  it('takes another share', () => {
    expect(hasWatchedEnough(50, 100, 0.5)).toBe(true);
    expect(hasWatchedEnough(49, 100, 0.5)).toBe(false);
  });
});

describe('orderVideoSources', () => {
  const s = (height: number, url = `https://m/${height}.mp4`) => ({ url, height });

  it('puts the best source at or under 1080 first, then smaller, then larger', () => {
    expect(orderVideoSources([s(480), s(2160), s(1080), s(720)]).map((x) => x.height)).toEqual([
      1080, 720, 480, 2160,
    ]);
  });

  it('keeps a larger source when it is the only one', () => {
    expect(orderVideoSources([s(1440)]).map((x) => x.height)).toEqual([1440]);
  });

  it('drops sources without a link and does not change the input', () => {
    const input = [s(720), s(1080, '')];
    expect(orderVideoSources(input).map((x) => x.height)).toEqual([720]);
    expect(input.map((x) => x.height)).toEqual([720, 1080]);
  });

  it('takes another limit', () => {
    expect(orderVideoSources([s(1080), s(720)], 720).map((x) => x.height)).toEqual([720, 1080]);
  });
});

describe('videoMimeType', () => {
  it('reads the file ending', () => {
    expect(videoMimeType('https://m/a/intro.mp4')).toBe('video/mp4');
    expect(videoMimeType('https://m/a/intro.WEBM?x=1')).toBe('video/webm');
    expect(videoMimeType('https://m/a/intro')).toBeUndefined();
  });
});
