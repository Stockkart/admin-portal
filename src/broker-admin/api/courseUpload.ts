export const COURSE_VIDEO_TYPES = ['video/mp4'] as const;
export const COURSE_PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

const FAILED = 'The upload did not finish. Check your connection and try again.';

/**
 * PUTs a file straight to the file store at the address the API handed out.
 * This is a bare request on purpose: it does not go to our API, so it must not carry the admin
 * token or pass through the API client. Only the headers the API returned are sent.
 * `onProgress` gets a whole percent from 0 to 100.
 */
export function putFileToStorage(
  target: { uploadUrl: string; headers?: Record<string, string> | null },
  file: Blob,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', target.uploadUrl);
    Object.entries(target.headers ?? {}).forEach(([name, value]) =>
      request.setRequestHeader(name, value),
    );
    request.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(new Error(FAILED));
      }
    };
    request.onerror = () => reject(new Error(FAILED));
    request.onabort = () => reject(new Error(FAILED));
    request.send(file);
  });
}
