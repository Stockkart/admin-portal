import { useId, useState, type ChangeEvent } from 'react';
import {
  Alert,
  FormField,
  Inline,
  Input,
  ProgressBar,
  Select,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { COURSE_PICTURE_TYPES, COURSE_VIDEO_TYPES, putFileToStorage } from '../api/courseUpload';
import { errorText } from '../forms/brokerAdminForms';
import type { UploadTarget } from '../forms/courseForms';
import { useCourseUploadUrlMutation } from '../queries/hooks';

const TARGETS: { value: UploadTarget; label: string }[] = [
  { value: '720', label: '720p video' },
  { value: '1080', label: '1080p video' },
  { value: 'poster', label: 'Cover picture' },
];

type Status =
  | { state: 'idle' }
  | { state: 'uploading'; percent: number; fileName: string }
  | { state: 'done'; fileName: string }
  | { state: 'failed'; message: string };

export interface CourseMediaUploadProps {
  /** Called with the link to save once the file is up. */
  onUploaded: (target: UploadTarget, publicUrl: string) => void;
  disabled?: boolean;
}

/**
 * Sends a video or cover picture to the file store and hands back its link.
 * Two steps: ask the API where to send the file, then send it straight there.
 * If the store is not set up the API says so, and the admin can still paste a link.
 */
export function CourseMediaUpload({ onUploaded, disabled }: CourseMediaUploadProps) {
  const id = useId();
  const uploadUrl = useCourseUploadUrlMutation();
  const [target, setTarget] = useState<UploadTarget>('720');
  const [status, setStatus] = useState<Status>({ state: 'idle' });
  const picture = target === 'poster';
  const allowed: readonly string[] = picture ? COURSE_PICTURE_TYPES : COURSE_VIDEO_TYPES;
  const busy = status.state === 'uploading';

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    if (!allowed.includes(file.type)) {
      setStatus({
        state: 'failed',
        message: picture ? 'Choose a JPG, PNG or WebP picture.' : 'Choose an MP4 video.',
      });
      input.value = '';
      return;
    }
    setStatus({ state: 'uploading', percent: 0, fileName: file.name });
    try {
      const place = await uploadUrl.mutateAsync({ fileName: file.name, contentType: file.type });
      await putFileToStorage(place, file, (percent) =>
        setStatus({ state: 'uploading', percent, fileName: file.name }),
      );
      onUploaded(target, place.publicUrl);
      setStatus({ state: 'done', fileName: file.name });
    } catch (error) {
      setStatus({
        state: 'failed',
        message: errorText(error, 'The upload did not finish. Try again.'),
      });
    } finally {
      input.value = '';
    }
  };

  return (
    <Stack gap="sm">
      <Inline gap="md" align="end" flexWrap>
        <FormField label="Upload a file for" htmlFor={`${id}-target`}>
          <Select
            id={`${id}-target`}
            value={target}
            options={TARGETS}
            onChange={(e) => setTarget(e.target.value as UploadTarget)}
            disabled={disabled || busy}
          />
        </FormField>
        <FormField
          label={picture ? 'Upload picture' : 'Upload video'}
          htmlFor={`${id}-file`}
          hint={picture ? 'JPG, PNG or WebP.' : 'MP4 only.'}
        >
          <Input
            id={`${id}-file`}
            type="file"
            accept={allowed.join(',')}
            onChange={(e) => void upload(e)}
            disabled={disabled || busy}
          />
        </FormField>
      </Inline>
      {status.state === 'uploading' ? (
        <Stack gap="xs">
          <Text variant="caption" color="secondary">
            Uploading {status.fileName}… {status.percent}%
          </Text>
          <ProgressBar label="Upload progress" value={status.percent} />
        </Stack>
      ) : null}
      {status.state === 'done' ? (
        <Alert variant="success">
          {status.fileName} is uploaded and its link is filled in. Save the section to keep it.
        </Alert>
      ) : null}
      {status.state === 'failed' ? (
        <Alert variant="danger">
          <Stack gap="xs">
            <Text>{status.message}</Text>
            <Text variant="caption">You can still paste a link in the fields above.</Text>
          </Stack>
        </Alert>
      ) : null}
    </Stack>
  );
}
