import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { putFileToStorage } from './courseUpload';

class FakeRequest {
  static last: FakeRequest;
  method = '';
  url = '';
  headers: Record<string, string> = {};
  body: unknown;
  status = 0;
  withCredentials = false;
  upload: { onprogress: ((e: object) => void) | null } = { onprogress: null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  constructor() {
    FakeRequest.last = this;
  }
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  send(body: unknown) {
    this.body = body;
  }
}

const TARGET = {
  uploadUrl: 'https://store.example/course/uploads/u1/intro.mp4?sig=abc',
  headers: { 'Content-Type': 'video/mp4' },
};
const file = new Blob(['x'], { type: 'video/mp4' });

beforeEach(() => {
  vi.stubGlobal('XMLHttpRequest', FakeRequest);
  localStorage.setItem('stockkart_admin_token', 'admin-secret');
});
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('putFileToStorage', () => {
  it('PUTs the file with only the headers the API returned, and no admin token', async () => {
    const done = putFileToStorage(TARGET, file);
    const request = FakeRequest.last;
    expect(request.method).toBe('PUT');
    expect(request.url).toBe(TARGET.uploadUrl);
    expect(request.headers).toEqual({ 'Content-Type': 'video/mp4' });
    expect(request.withCredentials).toBe(false);
    expect(request.body).toBe(file);
    request.status = 200;
    request.onload?.();
    await expect(done).resolves.toBeUndefined();
  });

  it('reports progress as a whole percent and ends on 100', async () => {
    const onProgress = vi.fn();
    const done = putFileToStorage(TARGET, file, onProgress);
    const request = FakeRequest.last;
    request.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 3 });
    request.upload.onprogress?.({ lengthComputable: false, loaded: 2, total: 0 });
    request.status = 204;
    request.onload?.();
    await done;
    expect(onProgress.mock.calls.map((c) => c[0])).toEqual([33, 100]);
  });

  it('fails with a plain message when the store refuses the file', async () => {
    const done = putFileToStorage(TARGET, file);
    FakeRequest.last.status = 403;
    FakeRequest.last.onload?.();
    await expect(done).rejects.toThrow('The upload did not finish.');
  });

  it('fails with a plain message when the connection drops', async () => {
    const done = putFileToStorage(TARGET, file);
    FakeRequest.last.onerror?.();
    await expect(done).rejects.toThrow('The upload did not finish.');
  });
});
