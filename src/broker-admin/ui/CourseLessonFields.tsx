import { ArrowDown, ArrowUp } from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  FormField,
  IconButton,
  Inline,
  Input,
  Stack,
  Text,
  Textarea,
} from '@inventory-platform/ui-kit';
import { uploadedUrlPatch, type LessonDraft } from '../forms/courseForms';
import { CourseMediaUpload } from './CourseMediaUpload';

export interface CourseLessonFieldsProps {
  /** 1 for the first video. */
  number: number;
  /** How many videos the section has, to switch off the move buttons at the ends. */
  count: number;
  lesson: LessonDraft;
  disabled?: boolean;
  /** Fields to change. A patch, so an upload that ends later does not undo what was typed meanwhile. */
  onPatch: (patch: Partial<LessonDraft>) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}

/** One video of a section: its text, its links and the upload that fills a link. */
export function CourseLessonFields({
  number,
  count,
  lesson,
  disabled,
  onPatch: set,
  onMove,
  onRemove,
}: CourseLessonFieldsProps) {
  const id = `lesson-${lesson.key}`;

  return (
    <Card role="group" aria-label={`Video ${number}`}>
      <CardBody>
        <Stack gap="md">
          <Inline gap="sm" justify="between" flexWrap>
            <Text weight="semibold">Video {number}</Text>
            <Inline gap="xs">
              <IconButton
                size="sm"
                label={`Move video ${number} up`}
                disabled={disabled || number === 1}
                onClick={() => onMove(-1)}
              >
                <ArrowUp size={14} />
              </IconButton>
              <IconButton
                size="sm"
                label={`Move video ${number} down`}
                disabled={disabled || number === count}
                onClick={() => onMove(1)}
              >
                <ArrowDown size={14} />
              </IconButton>
              <Button size="sm" variant="ghost" disabled={disabled} onClick={onRemove}>
                Remove video
              </Button>
            </Inline>
          </Inline>
          <FormField label="Video title" htmlFor={`${id}-title`} required>
            <Input
              id={`${id}-title`}
              value={lesson.title}
              maxLength={120}
              onChange={(e) => set({ title: e.target.value })}
              disabled={disabled}
            />
          </FormField>
          <FormField label="Video description" htmlFor={`${id}-description`}>
            <Textarea
              id={`${id}-description`}
              rows={2}
              value={lesson.description}
              maxLength={2000}
              onChange={(e) => set({ description: e.target.value })}
              disabled={disabled}
            />
          </FormField>
          <FormField label="Length in seconds" htmlFor={`${id}-length`}>
            <Input
              id={`${id}-length`}
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={lesson.durationSec}
              onChange={(e) => set({ durationSec: e.target.value })}
              disabled={disabled}
            />
          </FormField>
          <FormField
            label="Video link (720p)"
            htmlFor={`${id}-720`}
            hint="Paste a link or upload a file below. Without a video link, brokers do not see this video."
          >
            <Input
              id={`${id}-720`}
              type="url"
              value={lesson.url720}
              onChange={(e) => set({ url720: e.target.value })}
              disabled={disabled}
            />
          </FormField>
          <FormField label="Video link (1080p)" htmlFor={`${id}-1080`}>
            <Input
              id={`${id}-1080`}
              type="url"
              value={lesson.url1080}
              onChange={(e) => set({ url1080: e.target.value })}
              disabled={disabled}
            />
          </FormField>
          <FormField
            label="Cover picture link"
            htmlFor={`${id}-poster`}
            hint="Shown before the video starts."
          >
            <Input
              id={`${id}-poster`}
              type="url"
              value={lesson.posterUrl}
              onChange={(e) => set({ posterUrl: e.target.value })}
              disabled={disabled}
            />
          </FormField>
          <CourseMediaUpload
            disabled={disabled}
            onUploaded={(target, url) => set(uploadedUrlPatch(target, url))}
          />
        </Stack>
      </CardBody>
    </Card>
  );
}
